import { asc } from 'drizzle-orm'
import { projectSemester } from '../../db/schema'
import { db } from '../../utils/db'

export default defineEventHandler(async () => {
  const options = await db
    .selectDistinct({
      term: projectSemester.term,
      year: projectSemester.year,
    })
    .from(projectSemester)
    .orderBy(asc(projectSemester.year), asc(projectSemester.term))

  return options.map((option) => `${option.term} ${option.year}`)
})
