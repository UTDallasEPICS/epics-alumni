import { and, eq, or, sql } from 'drizzle-orm'

import { profile, user } from '../db/schema'

// SQLite trim defaults to ASCII spaces. Match JS String.trim for legacy rows,
// including tabs, newlines, NBSP and other Unicode whitespace.
const whitespace =
  ' \t\n\v\f\r\u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'

/*
 * Every public read (including avatars) shares this database-owned policy.
 *
 * Rules:
 *
 * 1. The user must explicitly publish their profile.
 * 2. The user must have a non-empty name.
 *
 * EPICS students:
 *   - must have a major
 *   - must have a valid graduation year
 *
 * Non-EPICS users:
 *   - do NOT need a major
 *   - do NOT need a graduation year
 *
 * This allows public:
 *   - mentors
 *   - sponsors
 *   - community members
 *
 * even when they were never EPICS students.
 */
export const publicationEligibility = and(
  eq(profile.directoryPublished, true),

  sql`
    length(
      trim(
        ${user.name},
        ${whitespace}
      )
    ) > 0
  `,

  or(
    /*
     * Non-EPICS profiles only need
     * publication consent + a valid name.
     */
    eq(profile.isEpicsStudent, false),

    /*
     * EPICS student/alumni profiles
     * require academic information.
     */
    and(
      eq(profile.isEpicsStudent, true),

      sql`
        length(
          trim(
            ${profile.major},
            ${whitespace}
          )
        ) > 0
      `,

      sql`
        typeof(
          ${profile.graduationYear}
        ) = 'integer'
      `,

      sql`
        ${profile.graduationYear}
          BETWEEN 1900 AND 2100
      `
    )
  )
)!
