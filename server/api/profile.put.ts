import { createError, defineEventHandler, isError, readBody, setHeader } from 'h3'
import { eq } from 'drizzle-orm'
import { db } from '../utils/db'
import { requireUser } from '../utils/session'
import { profile, user } from '../db/schema'
import {
  deriveOnboarding,
  professionalFields,
  profileUpdateSchema,
  toProfileResponse,
  type ProfessionalField,
} from '../../shared/profile'

export default defineEventHandler(async (event) => {
  /*
   * Step 1:
   * Make sure the person making this request is logged in.
   */
  const currentUser = requireUser(event)

  /*
   * Step 2:
   * Read the data sent from profile.vue.
   */
  const body = await readBody(event).catch(() => {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid profile data',
    })
  })

  /*
   * Step 3:
   * Validate the incoming data using the shared Zod schema.
   */
  const parsed = profileUpdateSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid profile data',
    })
  }

  const { name, graduationYear, biography, phoneNumber, discord } = parsed.data

  /*
   * These fields already use the existing reusable professional-field
   * system.
   */
  const professional: Partial<Record<ProfessionalField, string | null>> = {}

  for (const field of professionalFields) {
    const value = parsed.data[field]

    if (value !== undefined) {
      professional[field] = value === '' ? null : value
    }
  }

  const result = (() => {
    try {
      /*
       * The user table and profile table are updated together.
       *
       * If one operation fails, the whole transaction rolls back.
       */
      return db.transaction(
        (tx) => {
          /*
           * Make sure this authenticated user still exists.
           */
          const existing = tx
            .select({
              id: user.id,
            })
            .from(user)
            .where(eq(user.id, currentUser.id))
            .get()

          if (!existing) {
            return null
          }

          /*
           * Load existing profile information that needs to be
           * preserved when the request does not explicitly change it.
           */
          const previous = tx
            .select({
              major: profile.major,
              directoryPublished: profile.directoryPublished,
            })
            .from(profile)
            .where(eq(profile.userId, currentUser.id))
            .get()

          /*
           * Determine whether onboarding requirements are complete.
           */
          const completed = deriveOnboarding({
            name,
            graduationYear,
          }).completed

          /*
           * Do not allow an incomplete profile to be published
           * to the directory.
           */
          if (parsed.data.directoryPublished === true && !completed) {
            throw createError({
              statusCode: 400,
              statusMessage: 'Complete your name and graduation year before publishing',
            })
          }

          /*
           * Preserve the user's directory publishing choice unless
           * their profile becomes incomplete.
           */
          const directoryPublished =
            completed && (parsed.data.directoryPublished ?? previous?.directoryPublished ?? false)

          const now = new Date()

          /*
           * Name belongs to the main user/auth table.
           */
          const identity = tx
            .update(user)
            .set({
              name,
              updatedAt: now,
            })
            .where(eq(user.id, currentUser.id))
            .returning({
              id: user.id,
              name: user.name,
              email: user.email,
              image: user.image,
            })
            .get()!

          /*
           * Everything below belongs to the profile table.
           */
          const fields = {
            ...professional,

            phoneNumber: phoneNumber === undefined || phoneNumber === '' ? null : phoneNumber,

            discord: discord === undefined || discord === '' ? null : discord,

            directoryPublished,

            graduationYear: graduationYear === '' ? null : Number(graduationYear),

            bio: biography,

            updatedAt: now,
          }

          /*
           * Create the profile if it does not exist yet.
           * Otherwise update the existing profile.
           */
          const saved = tx
            .insert(profile)
            .values({
              userId: currentUser.id,
              ...fields,
              createdAt: now,
            })
            .onConflictDoUpdate({
              target: profile.userId,
              set: fields,
            })
            .returning({
              graduationYear: profile.graduationYear,
              biography: profile.bio,

              major: profile.major,
              company: profile.company,
              jobTitle: profile.jobTitle,

              linkedinUrl: profile.linkedinUrl,

              phoneNumber: profile.phoneNumber,
              discord: profile.discord,

              githubUrl: profile.githubUrl,
              websiteUrl: profile.websiteUrl,

              directoryPublished: profile.directoryPublished,
            })
            .get()!

          /*
           * Convert the database result into the standard
           * ProfileResponse used by the frontend.
           */
          return toProfileResponse({
            ...identity,
            ...saved,
          })
        },
        {
          behavior: 'immediate',
        }
      )
    } catch (error) {
      /*
       * Keep intentional validation errors as 400 errors.
       */
      if (isError(error) && error.statusCode === 400) {
        throw error
      }

      /*
       * Hide internal database details from the browser.
       */
      throw createError({
        statusCode: 500,
        statusMessage: 'Unable to save profile',
      })
    }
  })()

  if (!result) {
    throw createError({
      statusCode: 404,
      statusMessage: 'User not found',
    })
  }

  /*
   * Profile information is private user-specific data,
   * so browsers/proxies should not cache it.
   */
  setHeader(event, 'Cache-Control', 'private, no-store')

  return result
})
