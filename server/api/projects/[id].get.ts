import { eq } from 'drizzle-orm'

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

import { db } from '../../utils/db'

type ProjectPerson = {
  id: string
  name: string
  profileId: string | null
}

export default defineEventHandler(async (event) => {
  const projectSemesterId = getRouterParam(event, 'id')

  if (!projectSemesterId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Project semester ID is required.',
    })
  }

  /*
   * --------------------------------------------------------------------------
   * Project semester
   * --------------------------------------------------------------------------
   */

  const [projectRow] = await db
    .select({
      id: projectSemester.id,

      projectId: project.id,
      projectTitle: project.projectTitle,
      organization: project.organization,
      projectCategory: project.projectCategory,

      term: projectSemester.term,
      year: projectSemester.year,
      status: projectSemester.status,
      description: projectSemester.description,
      semesterGoals: projectSemester.semesterGoals,
      skills: projectSemester.skills,
    })
    .from(projectSemester)
    .innerJoin(project, eq(projectSemester.projectId, project.id))
    .where(eq(projectSemester.id, projectSemesterId))
    .limit(1)

  if (!projectRow) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Project not found.',
    })
  }

  /*
   * --------------------------------------------------------------------------
   * Students
   *
   * Roster person without account:
   *   - show their real roster name
   *   - profileId = null
   *   - gray / not clickable
   *
   * Roster person with published account:
   *   - use account name
   *   - profileId = claimedUserId
   *   - clickable
   * --------------------------------------------------------------------------
   */

  const studentRows = await db
    .select({
      rosterPersonId: epicsRosterPerson.id,

      firstName: epicsRosterPerson.firstName,
      lastName: epicsRosterPerson.lastName,

      claimedUserId: epicsRosterPerson.claimedUserId,

      accountName: user.name,

      directoryPublished: profile.directoryPublished,
    })
    .from(epicsRosterMembership)
    .innerJoin(epicsRosterPerson, eq(epicsRosterMembership.rosterPersonId, epicsRosterPerson.id))
    .leftJoin(user, eq(epicsRosterPerson.claimedUserId, user.id))
    .leftJoin(profile, eq(user.id, profile.userId))
    .where(eq(epicsRosterMembership.projectSemesterId, projectSemesterId))

  const students: ProjectPerson[] = studentRows
    .map((row) => {
      const rosterName = `${row.firstName} ${row.lastName}`.trim()

      const name = row.accountName?.trim() || rosterName

      const profileId = row.claimedUserId && row.directoryPublished ? row.claimedUserId : null

      return {
        id: row.rosterPersonId,
        name,
        profileId,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  /*
   * --------------------------------------------------------------------------
   * Mentors
   *
   * mentorPerson exists independently from an Alumni Tracker account.
   *
   * claimedUserId = null:
   *   - show mentor's stored name
   *   - profileId = null
   *   - gray / not clickable
   *
   * claimedUserId + public profile:
   *   - use account name
   *   - clickable
   *
   * No mentor assignment:
   *   - mentors array is empty
   *   - Projects page hides the entire Mentors section
   * --------------------------------------------------------------------------
   */

  const mentorRows = await db
    .select({
      mentorPersonId: mentorPerson.id,

      firstName: mentorPerson.firstName,
      lastName: mentorPerson.lastName,

      claimedUserId: mentorPerson.claimedUserId,

      accountName: user.name,

      directoryPublished: profile.directoryPublished,
    })
    .from(projectMentorAssignment)
    .innerJoin(mentorPerson, eq(projectMentorAssignment.mentorPersonId, mentorPerson.id))
    .leftJoin(user, eq(mentorPerson.claimedUserId, user.id))
    .leftJoin(profile, eq(user.id, profile.userId))
    .where(eq(projectMentorAssignment.projectSemesterId, projectSemesterId))

  const mentors: ProjectPerson[] = mentorRows
    .map((row) => {
      const storedName = `${row.firstName} ${row.lastName}`.trim()

      const name = row.accountName?.trim() || storedName || 'Mentor'

      const profileId = row.claimedUserId && row.directoryPublished ? row.claimedUserId : null

      return {
        id: row.mentorPersonId,
        name,
        profileId,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  /*
   * --------------------------------------------------------------------------
   * JSON fields
   * --------------------------------------------------------------------------
   */

  function parseStringArray(value: string | null) {
    if (!value) {
      return []
    }

    try {
      const parsed = JSON.parse(value)

      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string')
        : []
    } catch {
      return []
    }
  }

  return {
    id: projectRow.id,

    projectId: projectRow.projectId,

    projectTitle: projectRow.projectTitle,

    organization: projectRow.organization,

    projectCategory: projectRow.projectCategory,

    semester: `${projectRow.term} ${projectRow.year}`,

    term: projectRow.term,
    year: projectRow.year,

    status: projectRow.status,

    description: projectRow.description,

    semesterGoals: parseStringArray(projectRow.semesterGoals),

    skills: parseStringArray(projectRow.skills),

    students,

    mentors,
  }
})
