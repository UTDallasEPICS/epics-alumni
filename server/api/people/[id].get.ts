import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'

import { and, desc, eq, sql, type SQL } from 'drizzle-orm'

import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'

import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

import {
  epicsRosterMembership,
  epicsRosterPerson,
  mentorPerson,
  profile,
  project,
  projectMentorAssignment,
  projectSemester,
  user,
} from '../../db/schema'

import { publicationEligibility } from '../../utils/publication'

import {
  peopleIdSchema,
  toPeopleEntry,
  type PublicPeopleProfileEntry,
} from '../../../shared/people'

type DirectoryDatabase = BetterSQLite3Database<typeof import('../../db/schema')>

/* -------------------------------------------------------------------------- */
/*                             Mentor Detection                               */
/* -------------------------------------------------------------------------- */

/*
 * A user counts as a mentor when:
 *
 * user.id
 *   -> mentorPerson.claimedUserId
 *   -> projectMentorAssignment.mentorPersonId
 *
 * Unclaimed mentors do NOT appear in the People directory
 * because they do not have an Alumni Tracker user account yet.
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
   * SQLite EXISTS returns:
   *
   * 0 = false
   * 1 = true
   */
  isMentor: mentorExists,

  graduationYear: profile.graduationYear,

  major: profile.major,

  epicsConnection: profile.epicsConnection,

  company: profile.company,

  jobTitle: profile.jobTitle,

  biography: profile.bio,

  contactEmail: profile.contactEmail,

  phoneNumber: profile.phoneNumber,

  discord: profile.discord,

  otherContact: profile.otherContact,

  linkedinUrl: profile.linkedinUrl,

  githubUrl: profile.githubUrl,

  websiteUrl: profile.websiteUrl,
}

/* -------------------------------------------------------------------------- */
/*                          Student Project History                           */
/* -------------------------------------------------------------------------- */

function queryStudentProjects(database: DirectoryDatabase, userId: string) {
  return database
    .select({
      id: projectSemester.id,

      projectTitle: project.projectTitle,

      organization: project.organization,

      projectCategory: project.projectCategory,

      term: projectSemester.term,

      year: projectSemester.year,

      status: projectSemester.status,

      description: projectSemester.description,
    })
    .from(epicsRosterPerson)
    .innerJoin(
      epicsRosterMembership,
      eq(epicsRosterMembership.rosterPersonId, epicsRosterPerson.id)
    )
    .innerJoin(projectSemester, eq(projectSemester.id, epicsRosterMembership.projectSemesterId))
    .innerJoin(project, eq(project.id, projectSemester.projectId))
    .where(eq(epicsRosterPerson.claimedUserId, userId))
    .orderBy(
      desc(projectSemester.year),

      desc(projectSemester.id)
    )
    .all()
    .map((row) => ({
      ...row,

      participationRole: 'student' as const,
    }))
}

/* -------------------------------------------------------------------------- */
/*                          Mentor Project History                            */
/* -------------------------------------------------------------------------- */

function queryMentorProjects(database: DirectoryDatabase, userId: string) {
  return database
    .select({
      id: projectSemester.id,

      projectTitle: project.projectTitle,

      organization: project.organization,

      projectCategory: project.projectCategory,

      term: projectSemester.term,

      year: projectSemester.year,

      status: projectSemester.status,

      description: projectSemester.description,
    })
    .from(projectMentorAssignment)
    .innerJoin(mentorPerson, eq(mentorPerson.id, projectMentorAssignment.mentorPersonId))
    .innerJoin(projectSemester, eq(projectSemester.id, projectMentorAssignment.projectSemesterId))
    .innerJoin(project, eq(project.id, projectSemester.projectId))
    .where(eq(mentorPerson.claimedUserId, userId))
    .orderBy(
      desc(projectSemester.year),

      desc(projectSemester.id)
    )
    .all()
    .map((row) => ({
      ...row,

      participationRole: 'mentor' as const,
    }))
}

/* -------------------------------------------------------------------------- */
/*                          Combined Project History                          */
/* -------------------------------------------------------------------------- */

function queryProjects(
  database: DirectoryDatabase,
  userId: string,
  isEpicsStudent: boolean,
  isMentor: boolean
) {
  const studentProjects = isEpicsStudent ? queryStudentProjects(database, userId) : []

  const mentorProjects = isMentor ? queryMentorProjects(database, userId) : []

  /*
   * A person may theoretically have both
   * a student and mentor relationship with
   * the same project semester.
   *
   * Keep both records because they represent
   * different roles.
   */
  return [...studentProjects, ...mentorProjects].sort((left, right) => {
    if (left.year !== right.year) {
      return right.year - left.year
    }

    const termOrder: Record<string, number> = {
      Spring: 1,
      Summer: 2,
      Fall: 3,
    }

    const leftTerm = termOrder[left.term] ?? 0

    const rightTerm = termOrder[right.term] ?? 0

    if (leftTerm !== rightTerm) {
      return rightTerm - leftTerm
    }

    return left.projectTitle.localeCompare(right.projectTitle)
  })
}

/* -------------------------------------------------------------------------- */
/*                              Person Query                                  */
/* -------------------------------------------------------------------------- */

export function queryPerson(
  database: DirectoryDatabase,
  id: string,
  eligibility: SQL
): PublicPeopleProfileEntry | null {
  const row = database
    .select(publicColumns)
    .from(user)
    .leftJoin(profile, eq(profile.userId, user.id))
    .where(and(eligibility, eq(user.id, id)))
    .limit(1)
    .get()

  if (!row) {
    return null
  }

  const isMentor = row.isMentor === 1

  const base = toPeopleEntry({
    ...row,

    isMentor,
  })

  return {
    ...base,

    contactEmail: row.contactEmail ?? null,

    phoneNumber: row.phoneNumber ?? null,

    discord: row.discord ?? null,

    otherContact: row.otherContact ?? null,

    projects: queryProjects(database, id, base.isEpicsStudent, isMentor),
  }
}

/* -------------------------------------------------------------------------- */
/*                               API Handler                                  */
/* -------------------------------------------------------------------------- */

export default defineEventHandler((event) => {
  requireUser(event)

  setHeader(event, 'Cache-Control', 'private, no-store')

  const parsed = peopleIdSchema.safeParse(getRouterParam(event, 'id'))

  if (!parsed.success) {
    throw createError({
      statusCode: 400,

      statusMessage: 'Invalid person ID',
    })
  }

  const entry = (() => {
    try {
      return queryPerson(db, parsed.data, publicationEligibility)
    } catch {
      throw createError({
        statusCode: 500,

        statusMessage: 'Unable to load profile',
      })
    }
  })()

  if (!entry) {
    throw createError({
      statusCode: 404,

      statusMessage: 'Profile not found',
    })
  }

  return entry
})
