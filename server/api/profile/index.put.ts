import { createError, defineEventHandler, isError, readBody, setHeader } from 'h3'
import { eq } from 'drizzle-orm'

import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'
import { profile, user } from '../../db/schema'
import { deriveOnboarding, profileUpdateSchema, toProfileResponse } from '../../../shared/profile'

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
   * Validate the incoming data using the shared profile schema.
   */
  const parsed = profileUpdateSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid profile data',
    })
  }

  const data = parsed.data

  const result = (() => {
    try {
      return db.transaction(
        (tx) => {
          /*
           * Make sure the authenticated user still exists.
           */
          const existingUser = tx
            .select({
              id: user.id,
            })
            .from(user)
            .where(eq(user.id, currentUser.id))
            .get()

          if (!existingUser) {
            return null
          }

          /*
           * Load the existing profile.
           *
           * isEpicsStudent is intentionally read from the database.
           * Users should not be able to switch themselves between
           * student and non-student from Edit Profile.
           */
          const previous = tx
            .select({
              isEpicsStudent: profile.isEpicsStudent,

              major: profile.major,
              graduationYear: profile.graduationYear,

              contactEmail: profile.contactEmail,
              epicsConnection: profile.epicsConnection,

              company: profile.company,
              jobTitle: profile.jobTitle,

              phoneNumber: profile.phoneNumber,
              discord: profile.discord,
              otherContact: profile.otherContact,

              linkedinUrl: profile.linkedinUrl,
              githubUrl: profile.githubUrl,
              websiteUrl: profile.websiteUrl,

              bio: profile.bio,

              directoryPublished: profile.directoryPublished,

              createdAt: profile.createdAt,
            })
            .from(profile)
            .where(eq(profile.userId, currentUser.id))
            .get()

          /*
           * Existing older accounts might not have a profile row yet.
           *
           * New accounts created through the new signup flow always
           * have this value stored.
           */
          const isEpicsStudent = previous?.isEpicsStudent ?? false

          /*
           * Student onboarding requires graduation year.
           *
           * Non-students do not need a graduation year or major.
           */
          const onboarding = deriveOnboarding({
            name: data.name,
            isEpicsStudent,
            graduationYear: isEpicsStudent ? data.graduationYear : '',
          })

          /*
           * Automatically publish eligible profiles. Publication is not
           * a user-editable setting.
           */
          const directoryPublished =
            onboarding.completed && (!isEpicsStudent || Boolean(data.major?.trim()))

          const now = new Date()

          /*
           * Name belongs to the Better Auth user table.
           */
          const identity = tx
            .update(user)
            .set({
              name: data.name,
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
           * Student-only fields.
           *
           * Non-students should never accidentally get student data
           * saved from the profile editor.
           */
          const studentFields = isEpicsStudent
            ? {
                major: data.major === undefined || data.major === '' ? null : data.major,

                graduationYear: data.graduationYear === '' ? null : Number(data.graduationYear),
              }
            : {
                major: null,
                graduationYear: null,
              }

          /*
           * Non-student-only fields.
           *
           * Students do not use Extra Work / Contact Email or
           * Connection to EPICS.
           */
          const nonStudentFields = !isEpicsStudent
            ? {
                contactEmail:
                  data.contactEmail === undefined || data.contactEmail === ''
                    ? null
                    : data.contactEmail,

                epicsConnection:
                  data.epicsConnection === undefined || data.epicsConnection === ''
                    ? null
                    : data.epicsConnection,
              }
            : {
                contactEmail: null,
                epicsConnection: null,
              }

          /*
           * Fields shared by students and non-students.
           */
          const sharedFields = {
            company: data.company === undefined || data.company === '' ? null : data.company,

            jobTitle: data.jobTitle === undefined || data.jobTitle === '' ? null : data.jobTitle,

            phoneNumber:
              data.phoneNumber === undefined || data.phoneNumber === '' ? null : data.phoneNumber,

            discord: data.discord === undefined || data.discord === '' ? null : data.discord,

            /*
             * Preserve existing contact information if an older
             * client does not include this field in its request.
             *
             * An explicit empty string clears the field.
             */
            otherContact:
              data.otherContact === undefined
                ? (previous?.otherContact ?? null)
                : data.otherContact === ''
                  ? null
                  : data.otherContact,

            linkedinUrl:
              data.linkedinUrl === undefined || data.linkedinUrl === '' ? null : data.linkedinUrl,

            githubUrl:
              data.githubUrl === undefined || data.githubUrl === '' ? null : data.githubUrl,

            websiteUrl:
              data.websiteUrl === undefined || data.websiteUrl === '' ? null : data.websiteUrl,

            bio:
              data.biography === undefined
                ? (previous?.bio ?? null)
                : data.biography === ''
                  ? null
                  : data.biography,

            directoryPublished,

            updatedAt: now,
          }

          const fields = {
            /*
             * Never allow Edit Profile to change this.
             */
            isEpicsStudent,

            ...studentFields,
            ...nonStudentFields,
            ...sharedFields,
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

              createdAt: previous?.createdAt ?? now,
            })
            .onConflictDoUpdate({
              target: profile.userId,
              set: fields,
            })
            .returning({
              isEpicsStudent: profile.isEpicsStudent,

              graduationYear: profile.graduationYear,
              major: profile.major,

              contactEmail: profile.contactEmail,
              epicsConnection: profile.epicsConnection,

              company: profile.company,
              jobTitle: profile.jobTitle,

              biography: profile.bio,

              linkedinUrl: profile.linkedinUrl,
              phoneNumber: profile.phoneNumber,
              discord: profile.discord,
              otherContact: profile.otherContact,

              githubUrl: profile.githubUrl,
              websiteUrl: profile.websiteUrl,

              originalImage: profile.originalImage,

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
   * Profile information is private user-specific data.
   */
  setHeader(event, 'Cache-Control', 'private, no-store')

  return result
})
