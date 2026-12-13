import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/admin'
import * as schema from '../../../db/schema'

const bodySchema = z.object({
  projectTitle: z.string().trim().min(1).max(300),
  organization: z.string().trim().max(300),
  projectCategory: z.string().trim().min(1).max(300),
  status: z.enum(['New Project', 'Continuing Project', 'Cancelled']),
  description: z.string().trim().min(1).max(30000),
  semesterGoals: z.array(z.string().trim().min(1).max(4000)).max(100),
  skills: z.array(z.string().trim().min(1).max(1000)).max(100),
  studentIds: z.array(z.string().min(1).max(200)).max(1000),
  mentorIds: z.array(z.string().min(1).max(200)).max(1000),
}).strict()

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  if (getHeader(event, 'origin') !== getRequestURL(event).origin || getHeader(event, 'sec-fetch-site') === 'cross-site') {
    throw createError({ statusCode: 403, statusMessage: 'Cross-origin request rejected.' })
  }
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const id = getRouterParam(event, 'id')
  const parsed = bodySchema.safeParse(await readBody(event))
  if (!id || !parsed.success) throw createError({ statusCode: 400, statusMessage: 'Invalid project details.' })
  const admin = requireAdmin(event)
  const input = parsed.data
  return db.transaction((tx) => {
    const semester = tx.select().from(schema.projectSemester).where(eq(schema.projectSemester.id, id)).get()
    if (!semester) throw createError({ statusCode: 404, statusMessage: 'Project semester not found.' })
    const normalize = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
    const duplicate = tx.select().from(schema.project).all().some(p => p.id !== semester.projectId && normalize(p.projectTitle) === normalize(input.projectTitle) && normalize(p.organization ?? '') === normalize(input.organization))
    if (duplicate) throw createError({ statusCode: 409, statusMessage: 'Another project already has this title and organization.' })
    const students = new Set(input.studentIds)
    const mentors = new Set(input.mentorIds)
    for (const studentId of students) {
      if (!tx.select({id: schema.epicsRosterPerson.id}).from(schema.epicsRosterPerson).where(eq(schema.epicsRosterPerson.id, studentId)).get()) throw createError({statusCode: 400, statusMessage: 'Unknown student identity.'})
    }
    for (const mentorId of mentors) {
      if (!tx.select({id: schema.mentorPerson.id}).from(schema.mentorPerson).where(eq(schema.mentorPerson.id, mentorId)).get()) throw createError({statusCode: 400, statusMessage: 'Unknown mentor identity.'})
    }
    const now = new Date()
    tx.update(schema.project).set({projectTitle: input.projectTitle, organization: input.organization || null, projectCategory: input.projectCategory, updatedAt: now}).where(eq(schema.project.id, semester.projectId)).run()
    tx.update(schema.projectSemester).set({status: input.status, description: input.description, semesterGoals: JSON.stringify(input.semesterGoals), skills: JSON.stringify(input.skills), updatedAt: now}).where(eq(schema.projectSemester.id, id)).run()
    const oldStudents = tx.select().from(schema.epicsRosterMembership).where(eq(schema.epicsRosterMembership.projectSemesterId, id)).all()
    for (const row of oldStudents) if (!students.has(row.rosterPersonId)) tx.delete(schema.epicsRosterMembership).where(and(eq(schema.epicsRosterMembership.id, row.id), eq(schema.epicsRosterMembership.projectSemesterId, id))).run()
    for (const rosterPersonId of students) if (!oldStudents.some(row => row.rosterPersonId === rosterPersonId)) tx.insert(schema.epicsRosterMembership).values({rosterPersonId, projectSemesterId: id}).run()
    const oldMentors = tx.select().from(schema.projectMentorAssignment).where(eq(schema.projectMentorAssignment.projectSemesterId, id)).all()
    for (const row of oldMentors) if (!mentors.has(row.mentorPersonId)) tx.delete(schema.projectMentorAssignment).where(and(eq(schema.projectMentorAssignment.id, row.id), eq(schema.projectMentorAssignment.projectSemesterId, id))).run()
    for (const mentorPersonId of mentors) if (!oldMentors.some(row => row.mentorPersonId === mentorPersonId)) tx.insert(schema.projectMentorAssignment).values({mentorPersonId, projectSemesterId: id, assignedByUserId: admin.id}).run()
    return { success: true }
  })
})
