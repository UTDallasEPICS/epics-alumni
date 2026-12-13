import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/admin'
import * as schema from '../../../db/schema'

const bodySchema = z.object({
  projectId: z.string().min(1).max(200).nullable(),
  term: z.enum(['Spring', 'Summer', 'Fall']),
  year: z.number().int().min(2000).max(2100),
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
  const parsed = bodySchema.safeParse(await readBody(event))
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: 'Invalid project details.' })
  const admin = requireAdmin(event)
  const input = parsed.data
  const normalize = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
  return db.transaction(tx => {
    let projectId: string
    if (input.projectId) {
      const existing = tx.select().from(schema.project).where(eq(schema.project.id, input.projectId)).get()
      if (!existing) throw createError({ statusCode: 404, statusMessage: 'Project not found.' })
      projectId = existing.id
    } else {
      const duplicate = tx.select().from(schema.project).all().some(p => normalize(p.projectTitle) === normalize(input.projectTitle) && normalize(p.organization ?? '') === normalize(input.organization))
      if (duplicate) throw createError({ statusCode: 409, statusMessage: 'Project already exists. Use Add Semester instead.' })
      projectId = tx.insert(schema.project).values({projectTitle: input.projectTitle, organization: input.organization || null, projectCategory: input.projectCategory}).returning({id: schema.project.id}).get().id
    }
    const duplicateSemester = tx.select().from(schema.projectSemester).where(and(eq(schema.projectSemester.projectId, projectId), eq(schema.projectSemester.term, input.term), eq(schema.projectSemester.year, input.year))).get()
    if (duplicateSemester) throw createError({ statusCode: 409, statusMessage: 'This project already has that semester.' })
    const semester = tx.insert(schema.projectSemester).values({projectId, term: input.term, year: input.year, status: input.status, description: input.description, semesterGoals: JSON.stringify(input.semesterGoals), skills: JSON.stringify(input.skills)}).returning({id: schema.projectSemester.id}).get()
    for (const rosterPersonId of new Set(input.studentIds)) {
      if (!tx.select({id: schema.epicsRosterPerson.id}).from(schema.epicsRosterPerson).where(eq(schema.epicsRosterPerson.id, rosterPersonId)).get()) throw createError({statusCode: 400, statusMessage: 'Unknown student identity.'})
      tx.insert(schema.epicsRosterMembership).values({rosterPersonId, projectSemesterId: semester.id}).run()
    }
    for (const mentorPersonId of new Set(input.mentorIds)) {
      if (!tx.select({id: schema.mentorPerson.id}).from(schema.mentorPerson).where(eq(schema.mentorPerson.id, mentorPersonId)).get()) throw createError({statusCode: 400, statusMessage: 'Unknown mentor identity.'})
      tx.insert(schema.projectMentorAssignment).values({mentorPersonId, projectSemesterId: semester.id, assignedByUserId: admin.id}).run()
    }
    return {id: semester.id, semester: `${input.term} ${input.year}`}
  })
})
