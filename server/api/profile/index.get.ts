import { createError, defineEventHandler, setHeader } from 'h3'
import { eq } from 'drizzle-orm'

import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'
import {
  epicsRosterMembership,
  epicsRosterPerson,
  profile,
  project,
  projectSemester,
  user,
} from '../../db/schema'
import {
  toProfileResponse,
  type ProfileProject,
  type ProfileProjectSemester,
} from '../../../shared/profile'

function parseStringArray(value: string | null): string[] {
  if (!value) {
    return []
  }

  try {
    const parsed = JSON.parse(value)

    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
      return parsed
    }
  } catch {
    // Older/imported data may not be JSON.
  }

  return []
}

function termRank(term: string): number {
  switch (term.toLowerCase()) {
    case 'fall':
      return 3

    case 'summer':
      return 2

    case 'spring':
      return 1

    default:
      return 0
  }
}

function loadProjectHistory(userId: string): ProfileProject[] {
  const rows = db
    .select({
      projectId: project.id,
      projectTitle: project.projectTitle,
      organization: project.organization,
      projectCategory: project.projectCategory,

      semesterId: projectSemester.id,
      term: projectSemester.term,
      year: projectSemester.year,
      status: projectSemester.status,
      description: projectSemester.description,
      semesterGoals: projectSemester.semesterGoals,
      skills: projectSemester.skills,
    })
    .from(epicsRosterPerson)
    .innerJoin(
      epicsRosterMembership,
      eq(epicsRosterMembership.rosterPersonId, epicsRosterPerson.id)
    )
    .innerJoin(projectSemester, eq(projectSemester.id, epicsRosterMembership.projectSemesterId))
    .innerJoin(project, eq(project.id, projectSemester.projectId))
    .where(eq(epicsRosterPerson.claimedUserId, userId))
    .all()

  const grouped = new Map<string, ProfileProject>()

  for (const row of rows) {
    let groupedProject = grouped.get(row.projectId)

    if (!groupedProject) {
      groupedProject = {
        id: row.projectId,
        projectTitle: row.projectTitle,
        organization: row.organization ?? '',
        projectCategory: row.projectCategory,
        semesters: [],
      }

      grouped.set(row.projectId, groupedProject)
    }

    const semester: ProfileProjectSemester = {
      id: row.semesterId,
      term: row.term,
      year: row.year,
      status: row.status,
      description: row.description,
      semesterGoals: parseStringArray(row.semesterGoals),
      skills: parseStringArray(row.skills),
    }

    groupedProject.semesters.push(semester)
  }

  const projects = [...grouped.values()]

  for (const item of projects) {
    item.semesters.sort((a, b) => {
      if (a.year !== b.year) {
        return b.year - a.year
      }

      return termRank(b.term) - termRank(a.term)
    })
  }

  projects.sort((a, b) => {
    const aSemester = a.semesters[0]
    const bSemester = b.semesters[0]

    if (!aSemester && !bSemester) {
      return a.projectTitle.localeCompare(b.projectTitle)
    }

    if (!aSemester) {
      return 1
    }

    if (!bSemester) {
      return -1
    }

    if (aSemester.year !== bSemester.year) {
      return bSemester.year - aSemester.year
    }

    const termDifference = termRank(bSemester.term) - termRank(aSemester.term)

    if (termDifference !== 0) {
      return termDifference
    }

    return a.projectTitle.localeCompare(b.projectTitle)
  })

  return projects
}

export default defineEventHandler((event) => {
  const currentUser = requireUser(event)

  setHeader(event, 'Cache-Control', 'private, no-store')

  const record = (() => {
    try {
      return db
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,

          originalImage: profile.originalImage,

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

          directoryPublished: profile.directoryPublished,
        })
        .from(user)
        .leftJoin(profile, eq(profile.userId, user.id))
        .where(eq(user.id, currentUser.id))
        .get()
    } catch {
      throw createError({
        statusCode: 500,
        statusMessage: 'Unable to load profile',
      })
    }
  })()

  if (!record) {
    throw createError({
      statusCode: 404,
      statusMessage: 'User not found',
    })
  }

  const projects = record.isEpicsStudent === true ? loadProjectHistory(currentUser.id) : []

  return toProfileResponse({
    ...record,
    projects,
  })
})
