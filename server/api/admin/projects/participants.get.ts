import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/admin'
import { epicsRosterPerson, mentorPerson } from '../../../db/schema'

export default defineEventHandler((event) => {
  requireAdmin(event)
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const students = db.select({id: epicsRosterPerson.id, firstName: epicsRosterPerson.firstName, lastName: epicsRosterPerson.lastName, email: epicsRosterPerson.utdEmail}).from(epicsRosterPerson).all()
  const mentors = db.select({id: mentorPerson.id, firstName: mentorPerson.firstName, lastName: mentorPerson.lastName, email: mentorPerson.email}).from(mentorPerson).all()
  return { students, mentors }
})
