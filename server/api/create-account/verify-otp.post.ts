import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../utils/db'
import { pendingSignupVerification } from '../../db/schema'

const requestSchema = z.object({
  email: z.string().trim().email(),
  otp: z.string().regex(/^\d{6}$/),
})

function verifyOtp(otp: string, storedHash: string) {
  const [salt, expectedHash] = storedHash.split(':')

  if (!salt || !expectedHash) {
    return false
  }

  const actualHash = scryptSync(otp, salt, 32)
  const expectedBuffer = Buffer.from(expectedHash, 'hex')

  if (actualHash.length !== expectedBuffer.length) {
    return false
  }

  return timingSafeEqual(actualHash, expectedBuffer)
}

function hashVerificationToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = requestSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Enter a valid six-digit verification code.',
    })
  }

  const email = parsed.data.email.toLowerCase()
  const otp = parsed.data.otp

  const existingUser = await db.query.user.findFirst({
    where: (user, { eq }) => eq(user.email, email),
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

  const pending = await db.query.pendingSignupVerification.findFirst({
    where: (verification, { eq }) => eq(verification.email, email),
  })

  if (!pending) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No verification request was found. Please request a new code.',
    })
  }

  const now = new Date()

  if (pending.expiresAt.getTime() <= now.getTime()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'This verification code has expired. Please request a new code.',
    })
  }

  if (pending.attempts >= 5) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Too many incorrect attempts. Please request a new code.',
    })
  }

  const isCorrect = verifyOtp(otp, pending.otpHash)

  if (!isCorrect) {
    const attempts = pending.attempts + 1

    await db
      .update(pendingSignupVerification)
      .set({
        attempts,
        updatedAt: now,
      })
      .where(eq(pendingSignupVerification.id, pending.id))

    if (attempts >= 5) {
      throw createError({
        statusCode: 429,
        statusMessage: 'Too many incorrect attempts. Please request a new code.',
      })
    }

    throw createError({
      statusCode: 400,
      statusMessage: 'Incorrect verification code. Please try again.',
    })
  }

  const verificationToken = randomBytes(32).toString('hex')
  const verificationTokenHash = hashVerificationToken(verificationToken)

  await db
    .update(pendingSignupVerification)
    .set({
      verifiedAt: now,
      verificationTokenHash,
      updatedAt: now,
    })
    .where(eq(pendingSignupVerification.id, pending.id))

  return {
    success: true,
    verificationToken,
  }
})
