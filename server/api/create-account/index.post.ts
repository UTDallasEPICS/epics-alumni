import { createHash, timingSafeEqual } from 'node:crypto'
import { and, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '../../utils/db'
import { epicsRosterPerson, pendingSignupVerification, profile, user } from '../../db/schema'

const optionalContactEmailSchema = z
  .string()
  .trim()
  .max(320)
  .refine(
    (value) => {
      if (!value) {
        return true
      }

      return z.string().email().safeParse(value).success
    },
    {
      message: 'Enter a valid work or contact email.',
    }
  )

const requestSchema = z.object({
  isEpicsStudent: z.boolean(),

  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(320),

  verificationToken: z.string().trim().min(1),

  matchedRosterPersonId: z.string().trim().nullable().optional(),

  major: z.string().trim().max(200).default(''),
  graduationYear: z.string().trim().max(4).default(''),

  contactEmail: optionalContactEmailSchema.default(''),

  company: z.string().trim().max(200).default(''),
  jobTitle: z.string().trim().max(200).default(''),
  epicsConnection: z.string().trim().max(200).default(''),

  phoneNumber: z.string().trim().max(100).default(''),
  discord: z.string().trim().max(200).default(''),

  linkedinUrl: z.string().trim().max(2048).default(''),
  githubUrl: z.string().trim().max(2048).default(''),
  websiteUrl: z.string().trim().max(2048).default(''),

  bio: z.string().trim().max(2000).default(''),
})

function hashVerificationToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function safeHashMatch(actual: string, expected: string) {
  const actualBuffer = Buffer.from(actual, 'hex')
  const expectedBuffer = Buffer.from(expected, 'hex')

  if (actualBuffer.length !== expectedBuffer.length) {
    return false
  }

  return timingSafeEqual(actualBuffer, expectedBuffer)
}

function emptyToNull(value: string) {
  const trimmed = value.trim()

  return trimmed || null
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = requestSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Check your account information.',
    })
  }

  const data = parsed.data

  const email = data.email.toLowerCase()

  let graduationYear: number | null = null

  /*
   * Graduation year is required only for EPICS students/alumni.
   */
  if (data.isEpicsStudent) {
    if (!/^\d{4}$/.test(data.graduationYear)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Enter a valid four-digit graduation year.',
      })
    }

    graduationYear = Number(data.graduationYear)

    if (graduationYear < 1900 || graduationYear > 2100) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Graduation year must be between 1900 and 2100.',
      })
    }
  }

  /*
   * Make sure another account has not already been created
   * using this email.
   */
  const existingUser = await db.query.user.findFirst({
    where: (userTable, { eq }) => eq(userTable.email, email),

    columns: {
      id: true,
    },
  })

  if (existingUser) {
    throw createError({
      statusCode: 409,
      statusMessage:
        'An Alumni Tracker account already exists with this email. Please sign in instead.',
    })
  }

  /*
   * Look up the signup verification created by send-otp.post.ts
   * and confirmed by verify-otp.post.ts.
   */
  const pendingVerification = await db.query.pendingSignupVerification.findFirst({
    where: (verification, { eq }) => eq(verification.email, email),
  })

  if (!pendingVerification) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Your email verification could not be found. Please verify your email again.',
    })
  }

  if (!pendingVerification.verifiedAt || !pendingVerification.verificationTokenHash) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Please verify your email before creating your account.',
    })
  }

  const now = new Date()

  /*
   * The final signup token should not remain usable after
   * the original verification window has expired.
   */
  if (pendingVerification.expiresAt.getTime() <= now.getTime()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Your email verification has expired. Please verify your email again.',
    })
  }

  const providedTokenHash = hashVerificationToken(data.verificationToken)

  if (!safeHashMatch(providedTokenHash, pendingVerification.verificationTokenHash)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Your email verification is invalid. Please verify your email again.',
    })
  }

  /*
   * A non-student should never claim an EPICS roster record,
   * even if a roster ID is manually inserted into the request.
   */
  const matchedRosterPersonId =
    data.isEpicsStudent && data.matchedRosterPersonId ? data.matchedRosterPersonId : null

  /*
   * If an EPICS record was selected, confirm that it still exists
   * and has not already been claimed by another account.
   */
  if (matchedRosterPersonId) {
    const rosterPerson = await db.query.epicsRosterPerson.findFirst({
      where: (roster, { eq }) => eq(roster.id, matchedRosterPersonId),

      columns: {
        id: true,
        claimedUserId: true,
      },
    })

    if (!rosterPerson) {
      throw createError({
        statusCode: 400,
        statusMessage:
          'The selected EPICS record could not be found. Please go back and select it again.',
      })
    }

    if (rosterPerson.claimedUserId) {
      throw createError({
        statusCode: 409,
        statusMessage:
          'That EPICS history has already been linked to another Alumni Tracker account.',
      })
    }
  }

  const userId = crypto.randomUUID()
  const fullName = `${data.firstName} ${data.lastName}`.trim()

  /*
   * Create everything together so we do not end up with
   * a user without a profile if something fails midway.
   */
  db.transaction((tx) => {
    tx.insert(user)
      .values({
        id: userId,

        name: fullName,

        email,

        /*
         * This signup flow already verified ownership of the email
         * using our signup OTP before account creation.
         */
        emailVerified: true,

        createdAt: now,
        updatedAt: now,
      })
      .run()

    tx.insert(profile)
      .values({
        userId,

        isEpicsStudent: data.isEpicsStudent,

        /*
         * Student-specific information.
         */
        major: data.isEpicsStudent ? emptyToNull(data.major) : null,

        graduationYear: data.isEpicsStudent ? graduationYear : null,

        /*
         * Non-student-specific information.
         */
        contactEmail: data.isEpicsStudent ? null : emptyToNull(data.contactEmail),

        epicsConnection: data.isEpicsStudent ? null : emptyToNull(data.epicsConnection),

        /*
         * Shared profile information.
         */
        company: emptyToNull(data.company),

        jobTitle: emptyToNull(data.jobTitle),

        phoneNumber: emptyToNull(data.phoneNumber),

        discord: emptyToNull(data.discord),

        linkedinUrl: emptyToNull(data.linkedinUrl),

        githubUrl: emptyToNull(data.githubUrl),

        websiteUrl: emptyToNull(data.websiteUrl),

        bio: emptyToNull(data.bio),

        directoryPublished: !data.isEpicsStudent || Boolean(data.major.trim()),

        createdAt: now,
        updatedAt: now,
      })
      .run()

    /*
     * Claim the imported EPICS roster record only when:
     *
     * 1. This person said they are/were an EPICS student.
     * 2. They selected an existing EPICS roster record.
     * 3. That record is still unclaimed.
     */
    if (matchedRosterPersonId) {
      const result = tx
        .update(epicsRosterPerson)
        .set({
          claimedUserId: userId,
          updatedAt: now,
        })
        .where(
          and(
            eq(epicsRosterPerson.id, matchedRosterPersonId),
            isNull(epicsRosterPerson.claimedUserId)
          )
        )
        .run()

      /*
       * Protect against the rare case where another request
       * claims the roster record between our earlier check
       * and this transaction.
       */
      if (result.changes !== 1) {
        throw createError({
          statusCode: 409,
          statusMessage:
            'That EPICS history was just linked to another account. Please choose a different record.',
        })
      }
    }

    /*
     * Delete the signup verification after successful account creation.
     * This prevents the final verification token from being reused.
     */
    tx.delete(pendingSignupVerification)
      .where(eq(pendingSignupVerification.id, pendingVerification.id))
      .run()
  })

  return {
    success: true,

    user: {
      id: userId,
      name: fullName,
      email,
    },
  }
})
