import { desc, eq } from 'drizzle-orm'

import { epicsRosterMembership, epicsRosterPerson, project, projectSemester } from '../../db/schema'

import { db } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)

  const rawUtdId = typeof query.utdId === 'string' ? query.utdId.trim() : ''

  if (!rawUtdId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'UTD ID is required.',
    })
  }

  if (rawUtdId.length > 50) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid UTD ID.',
    })
  }

  const utdId = rawUtdId.toLowerCase()

  const [person] = await db
    .select({
      id: epicsRosterPerson.id,
      ssoId: epicsRosterPerson.ssoId,
      firstName: epicsRosterPerson.firstName,
      lastName: epicsRosterPerson.lastName,
      claimedUserId: epicsRosterPerson.claimedUserId,
    })
    .from(epicsRosterPerson)
    .where(eq(epicsRosterPerson.ssoId, utdId))
    .limit(1)

  if (!person) {
    return {
      found: false as const,
      alreadyClaimed: false,
      person: null,
      projects: [],
    }
  }

  /*
   * If this EPICS roster record already belongs to an
   * Alumni Tracker account, do not allow another signup
   * flow to claim it.
   */
  if (person.claimedUserId) {
    return {
      found: true as const,
      alreadyClaimed: true as const,

      person: {
        firstName: person.firstName,
        lastName: person.lastName,
      },

      projects: [],
    }
  }

  const memberships = await db
    .select({
      projectTitle: project.projectTitle,
      term: projectSemester.term,
      year: projectSemester.year,
    })
    .from(epicsRosterMembership)
    .innerJoin(projectSemester, eq(epicsRosterMembership.projectSemesterId, projectSemester.id))
    .innerJoin(project, eq(projectSemester.projectId, project.id))
    .where(eq(epicsRosterMembership.rosterPersonId, person.id))
    .orderBy(desc(projectSemester.year), desc(projectSemester.term))

  const termOrder: Record<string, number> = {
    Fall: 3,
    Summer: 2,
    Spring: 1,
  }

  const projects = memberships.sort((a, b) => {
    if (a.year !== b.year) {
      return b.year - a.year
    }

    return (termOrder[b.term] ?? 0) - (termOrder[a.term] ?? 0)
  })

  return {
    found: true as const,
    alreadyClaimed: false as const,

    /*
     * This ID is only remembered temporarily during signup.
     * Nothing is claimed yet.
     */
    rosterPersonId: person.id,

    person: {
      firstName: person.firstName,
      lastName: person.lastName,
    },

    projects,
  }
})
