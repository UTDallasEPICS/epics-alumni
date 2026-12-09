import { randomBytes, randomInt, scryptSync } from 'node:crypto'
import nodemailer from 'nodemailer'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../utils/db'
import { env } from '../../utils/env'
import { pendingSignupVerification } from '../../db/schema'

const requestSchema = z.object({
  email: z.string().trim().email(),
})

const transporter = nodemailer.createTransport({
  host: env.EMAIL_HOST,
  port: 587,
  secure: false,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  auth: {
    user: env.EMAIL_USER,
    pass: env.EMAIL_PASS,
  },
})

function hashOtp(otp: string) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(otp, salt, 32).toString('hex')

  return `${salt}:${hash}`
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = requestSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Enter a valid email address.',
    })
  }

  const email = parsed.data.email.toLowerCase()

  const existingUser = await db.query.user.findFirst({
    where: (user, { eq }) => eq(user.email, email),
    columns: {
      id: true,
    },
  })

  if (existingUser) {
    throw createError({
      statusCode: 409,
      statusMessage: 'An account with this email already exists. Please sign in instead.',
    })
  }

  const otp = randomInt(0, 1_000_000).toString().padStart(6, '0')

  const requestId = crypto.randomUUID()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000)

  const otpHash = hashOtp(otp)

  await db
    .insert(pendingSignupVerification)
    .values({
      id: requestId,
      email,
      otpHash,
      attempts: 0,
      expiresAt,
      verifiedAt: null,
      verificationTokenHash: null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: pendingSignupVerification.email,
      set: {
        id: requestId,
        otpHash,
        attempts: 0,
        expiresAt,
        verifiedAt: null,
        verificationTokenHash: null,
        createdAt: now,
        updatedAt: now,
      },
    })

  try {
    const result = await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: email,
      subject: 'Your EPICS Alumni Tracker verification code',
      text: `Your EPICS Alumni Tracker verification code is ${otp}. This code expires in 5 minutes.`,
      html: `
        <p>Your EPICS Alumni Tracker verification code is:</p>
        <p style="font-size: 24px; font-weight: 700; letter-spacing: 4px;">
          ${otp}
        </p>
        <p>This code expires in 5 minutes.</p>
      `,
    })

    if (!result.accepted.length) {
      throw new Error('Recipient not accepted')
    }
  } catch {
    db.delete(pendingSignupVerification).where(eq(pendingSignupVerification.id, requestId)).run()

    throw createError({
      statusCode: 503,
      statusMessage: 'Unable to send verification email. Please try again.',
    })
  }

  return {
    success: true,
    expiresInSeconds: 300,
  }
})
