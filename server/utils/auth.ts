import { randomInt } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from './db'
import { env } from './env'
import { emailOTP } from 'better-auth/plugins/email-otp'
import nodemailer from 'nodemailer'
import { and, eq, sql } from 'drizzle-orm'
import { verification } from '../db/schema'

import { DEMO_ACCOUNTS, demoAccountsEnabled, getDemoLoginCode } from './demo-auth'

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

// Keep one reference when Better Auth copies or merges endpoint contexts.
class OtpDelivery {
  failed = false
  verificationId?: string
  verificationIdentifier?: string
}

type DeliveryContext = {
  epicsOtpDelivery?: OtpDelivery
}

export const auth = betterAuth({
  databaseHooks: {
    verification: {
      create: {
        before: async (record, ctx) => {
          const delivery = (ctx?.context as DeliveryContext | undefined)?.epicsOtpDelivery

          if (delivery) {
            delivery.verificationId = crypto.randomUUID()
            delivery.verificationIdentifier = record.identifier

            return {
              data: {
                ...record,
                id: delivery.verificationId,
              },
            }
          }
        },
      },
    },

    session: {
      create: {
        before: async (record) => {
          const isDemo = DEMO_ACCOUNTS.some((account) => account.id === record.userId)

          if (isDemo && !demoAccountsEnabled()) {
            return false
          }
        },
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const email = String(ctx.body?.email ?? '')
        .trim()
        .toLowerCase()

      const isDemoEmail = DEMO_ACCOUNTS.some((account) => account.email === email)

      if (isDemoEmail && !demoAccountsEnabled()) {
        throw new APIError('FORBIDDEN', {
          message: 'Demo authentication is disabled.',
        })
      }

      if (ctx.path !== '/email-otp/send-verification-otp' || ctx.body?.type !== 'sign-in') {
        return
      }

      const context = ctx.context as DeliveryContext

      context.epicsOtpDelivery = new OtpDelivery()
    }),

    after: createAuthMiddleware(async (ctx) => {
      if (
        ctx.path === '/email-otp/send-verification-otp' &&
        ctx.body?.type === 'sign-in' &&
        (ctx.context as DeliveryContext).epicsOtpDelivery?.failed
      ) {
        throw new APIError('SERVICE_UNAVAILABLE', {
          code: 'OTP_DELIVERY_UNAVAILABLE',
          message: 'Unable to send sign-in email. Please try again.',
        })
      }
    }),
  },

  database: drizzleAdapter(db, {
    provider: 'sqlite',
  }),

  plugins: [
    emailOTP({
      disableSignUp: false,

      generateOTP({ email, type }) {
        return getDemoLoginCode(email, type) ?? String(randomInt(0, 1000000)).padStart(6, '0')
      },

      async sendVerificationOTP({ email, otp, type }, ctx) {
        const delivery = (ctx?.context as DeliveryContext | undefined)?.epicsOtpDelivery

        try {
          const demoCode = getDemoLoginCode(email, type)

          const isDemo = demoCode !== undefined && demoCode === otp

          // Only local demo accounts skip email delivery.
          if (!isDemo) {
            const result = await transporter.sendMail({
              from: env.EMAIL_FROM,
              to: email,
              subject: 'Your EPICS Alumni Tracker sign-in code',
              html: `Your OTP is: ${otp}`,
            })

            if (!result.accepted.length) {
              throw new Error('Recipient not accepted')
            }
          }

          // Remove older verification records after successful delivery.
          // This also allows demo OTP resends to work consistently.
          if (delivery?.verificationId && delivery.verificationIdentifier) {
            db.delete(verification)
              .where(
                and(
                  eq(verification.identifier, delivery.verificationIdentifier),
                  sql`rowid < (
                    SELECT rowid FROM ${verification}
                    WHERE ${verification.id} = ${delivery.verificationId}
                  )`
                )
              )
              .run()
          }
        } catch {
          if (delivery) {
            delivery.failed = true

            if (delivery.verificationId) {
              db.delete(verification).where(eq(verification.id, delivery.verificationId)).run()
            }
          } else {
            throw new Error('Unable to send sign-in email')
          }
        }
      },
    }),
  ],
})
