import { createError, defineEventHandler, getRequestURL, setHeader } from 'h3'

import { and, asc, count, desc, eq, or, sql, type SQL, type SQLWrapper } from 'drizzle-orm'

import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'

import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

import { mentorPerson, profile, projectMentorAssignment, user } from '../../db/schema'

import { publicationEligibility } from '../../utils/publication'

import {
  directoryPagination,
  parsePeopleTypes,
  toPeopleEntry,
  validatePeopleQuery,
  type PeopleDirectoryResponse,
  type PeopleQuery,
  type PeopleType,
} from '../../../shared/people'

type DirectoryDatabase = BetterSQLite3Database<typeof import('../../db/schema')>

/* -------------------------------------------------------------------------- */
/*                             Mentor Detection                               */
/* -------------------------------------------------------------------------- */

/*
 * Mentor status comes from the real admin-managed
 * mentor identity + project assignment tables.
 *
 * It does NOT come from profile.epicsConnection.
 *
 * Only claimed mentors appear in the People directory because
 * unclaimed mentor records do not have an app user/profile yet.
 *
 * This allows:
 *
 * Alumni + Mentor
 *   -> directory category = Mentor
 *
 * Current Student + Mentor
 *   -> directory category = Mentor
 *
 * Non-student Mentor
 *   -> directory category = Mentor
 */
const mentorExists = sql<number>`
  EXISTS (
    SELECT 1
    FROM ${projectMentorAssignment}

    INNER JOIN ${mentorPerson}
      ON ${mentorPerson.id}
        = ${projectMentorAssignment.mentorPersonId}

    WHERE
      ${mentorPerson.claimedUserId}
        = ${user.id}
  )
`

/* -------------------------------------------------------------------------- */
/*                              Public Columns                                */
/* -------------------------------------------------------------------------- */

const publicColumns = {
  id: user.id,

  name: user.name,

  image: user.image,

  isEpicsStudent: profile.isEpicsStudent,

  /*
   * SQLite returns EXISTS as 0 or 1.
   */
  isMentor: mentorExists,

  graduationYear: profile.graduationYear,

  major: profile.major,

  epicsConnection: profile.epicsConnection,

  company: profile.company,

  jobTitle: profile.jobTitle,

  biography: profile.bio,

  linkedinUrl: profile.linkedinUrl,

  githubUrl: profile.githubUrl,

  websiteUrl: profile.websiteUrl,
}

/* -------------------------------------------------------------------------- */
/*                                Search Helpers                              */
/* -------------------------------------------------------------------------- */

function contains(column: SQLWrapper, value: string) {
  const escaped = value.replace(/[!%_]/g, '!$&')

  return sql`
    lower(${column})
    LIKE lower(${`%${escaped}%`})
    ESCAPE '!'
  `
}

function graduationYearContains(value: string) {
  const escaped = value.replace(/[!%_]/g, '!$&')

  return sql`
    cast(
      ${profile.graduationYear}
      as text
    )
    LIKE ${`%${escaped}%`}
    ESCAPE '!'
  `
}

/*
 * The search input says users can search by role.
 *
 * Because Mentor is not determined from epicsConnection,
 * searching "mentor" checks the real mentor relationship.
 */
function roleSearchCondition(value: string, currentYear: number): SQL | undefined {
  const normalized = value.trim().toLowerCase()

  if (!normalized) {
    return undefined
  }

  const conditions: SQL[] = []

  if ('mentor'.includes(normalized) || 'mentors'.includes(normalized)) {
    conditions.push(mentorExists)
  }

  if ('alumni'.includes(normalized)) {
    conditions.push(personTypeCondition('alumni', currentYear))
  }

  if ('student'.includes(normalized) || 'current student'.includes(normalized)) {
    conditions.push(personTypeCondition('student', currentYear))
  }

  if ('sponsor'.includes(normalized)) {
    conditions.push(personTypeCondition('sponsor', currentYear))
  }

  if ('community'.includes(normalized)) {
    conditions.push(personTypeCondition('community', currentYear))
  }

  if (conditions.length === 0) {
    return undefined
  }

  return or(...conditions)
}

/* -------------------------------------------------------------------------- */
/*                           Directory Type Logic                             */
/* -------------------------------------------------------------------------- */

/*
 * Directory categories are intentionally exclusive.
 *
 * Priority:
 *
 * Mentor
 *   > Alumni / Student
 *   > Sponsor
 *   > Community
 */
function personTypeCondition(type: PeopleType, currentYear: number): SQL {
  const connection = sql`
    lower(
      coalesce(
        ${profile.epicsConnection},
        ''
      )
    )
  `

  switch (type) {
    case 'mentor':
      return mentorExists

    case 'alumni':
      return sql`
        ${mentorExists} = 0

        AND

        ${profile.isEpicsStudent} = 1

        AND

        ${profile.graduationYear}
          IS NOT NULL

        AND

        ${profile.graduationYear}
          < ${currentYear}
      `

    case 'student':
      return sql`
        ${mentorExists} = 0

        AND

        ${profile.isEpicsStudent} = 1

        AND (
          ${profile.graduationYear}
            IS NULL

          OR

          ${profile.graduationYear}
            >= ${currentYear}
        )
      `

    case 'sponsor':
      return sql`
        ${mentorExists} = 0

        AND

        ${profile.isEpicsStudent} = 0

        AND

        ${connection}
          LIKE '%sponsor%'
      `

    case 'community':
      return sql`
        ${mentorExists} = 0

        AND

        ${profile.isEpicsStudent} = 0

        AND

        ${connection}
          NOT LIKE '%sponsor%'
      `
  }
}

/* -------------------------------------------------------------------------- */
/*                             Directory Query                                */
/* -------------------------------------------------------------------------- */

export function queryPeople(
  database: DirectoryDatabase,
  query: PeopleQuery,
  eligibility: SQL
): PeopleDirectoryResponse {
  const currentYear = new Date().getFullYear()

  const selectedTypes = parsePeopleTypes(query.types)

  const typeFilter =
    selectedTypes.length > 0
      ? or(...selectedTypes.map((type) => personTypeCondition(type, currentYear)))
      : undefined

  const roleSearch = query.q ? roleSearchCondition(query.q, currentYear) : undefined

  const searchFilter = query.q
    ? or(
        contains(user.name, query.q),

        contains(profile.major, query.q),

        contains(profile.company, query.q),

        contains(profile.jobTitle, query.q),

        contains(profile.epicsConnection, query.q),

        graduationYearContains(query.q),

        roleSearch
      )
    : undefined

  const where = and(eligibility, typeFilter, searchFilter)

  const normalizedName = sql`
    lower(
      ${user.name}
    )
  `

  const sort = query.sort === 'name_desc' ? desc(normalizedName) : asc(normalizedName)

  return database.transaction((tx) => {
    /* -------------------------------------------------------------------- */
    /* Count                                                                */
    /* -------------------------------------------------------------------- */

    const total = tx
      .select({
        total: count(),
      })
      .from(user)
      .leftJoin(profile, eq(profile.userId, user.id))
      .where(where)
      .get()!.total

    /* -------------------------------------------------------------------- */
    /* Results                                                              */
    /* -------------------------------------------------------------------- */

    const rows = tx
      .select(publicColumns)
      .from(user)
      .leftJoin(profile, eq(profile.userId, user.id))
      .where(where)
      .orderBy(sort, asc(user.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit)
      .all()

    return {
      data: rows.map((row) =>
        toPeopleEntry({
          ...row,

          /*
           * SQLite EXISTS returns:
           *
           * 0 = false
           * 1 = true
           */
          isMentor: row.isMentor === 1,
        })
      ),

      pagination: directoryPagination(query.page, query.limit, total),
    }
  })
}

/* -------------------------------------------------------------------------- */
/*                              API Handler                                   */
/* -------------------------------------------------------------------------- */

export default defineEventHandler((event) => {
  requireUser(event)

  setHeader(event, 'Cache-Control', 'private, no-store')

  const parsed = validatePeopleQuery(getRequestURL(event).searchParams)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,

      statusMessage: 'Invalid people directory query',
    })
  }

  try {
    return queryPeople(db, parsed.data, publicationEligibility)
  } catch {
    throw createError({
      statusCode: 500,

      statusMessage: 'Unable to load people directory',
    })
  }
})
