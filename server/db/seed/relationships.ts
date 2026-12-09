import * as schema from '../schema'

import { db } from './context'

export async function addMembership(id: string, rosterPersonId: string, projectSemesterId: string) {
  const existing = await db.query.epicsRosterMembership.findFirst({
    where: (membership, { and, eq }) =>
      and(
        eq(membership.rosterPersonId, rosterPersonId),
        eq(membership.projectSemesterId, projectSemesterId)
      ),
  })

  if (existing) {
    return
  }

  await db.insert(schema.epicsRosterMembership).values({
    id,
    rosterPersonId,
    projectSemesterId,
  })
}

export async function addMentorAssignment(
  id: string,
  mentorPersonId: string,
  projectSemesterId: string
) {
  const existing = await db.query.projectMentorAssignment.findFirst({
    where: (assignment, { and, eq }) =>
      and(
        eq(assignment.mentorPersonId, mentorPersonId),
        eq(assignment.projectSemesterId, projectSemesterId)
      ),
  })

  if (existing) {
    return
  }

  await db.insert(schema.projectMentorAssignment).values({
    id,
    mentorPersonId,
    projectSemesterId,

    /*
     * Later the Admin page can store
     * the real admin's user ID here.
     */
    assignedByUserId: null,
  })
}
