import { and, asc, eq, like, or } from 'drizzle-orm'

import { project, projectSemester } from '../../db/schema'

import { db } from '../../utils/db'

const PAGE_SIZE = 15

type Semester = {
  term: 'Spring' | 'Summer' | 'Fall'
  year: number
}

function parseSemester(value: string): Semester | null {
  const match = value.trim().match(/^(Spring|Summer|Fall)\s+(\d{4})$/i)

  if (!match) {
    return null
  }

  const rawTerm = match[1]!.toLowerCase()

  const term: Semester['term'] =
    rawTerm === 'spring' ? 'Spring' : rawTerm === 'summer' ? 'Summer' : 'Fall'

  return {
    term,
    year: Number(match[2]),
  }
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)

  const rawSkip = typeof query.skip === 'string' ? Number(query.skip) : 0

  const skip = Number.isInteger(rawSkip) && rawSkip >= 0 ? rawSkip : 0

  const search = typeof query.search === 'string' ? query.search.trim() : ''

  const semesterValue = typeof query.semester === 'string' ? query.semester.trim() : ''

  const semester = semesterValue ? parseSemester(semesterValue) : null

  /*
   * If a semester was supplied but
   * it isn't in a supported format,
   * return no results instead of
   * accidentally showing everything.
   */
  if (semesterValue && !semester) {
    return []
  }

  const conditions = []

  /*
   * Semester filtering
   */
  if (semester) {
    conditions.push(
      eq(projectSemester.term, semester.term),
      eq(projectSemester.year, semester.year)
    )
  }

  /*
   * Search
   *
   * Searches:
   * - project title
   * - organization / sponsor
   * - project category
   * - semester description
   * - imported status
   *
   * Later, once our normalized
   * project classification fields
   * are added, we'll search those
   * directly too.
   */
  if (search) {
    const pattern = `%${search}%`

    conditions.push(
      or(
        like(project.projectTitle, pattern),

        like(project.projectCategory, pattern),

        like(project.organization, pattern),

        like(projectSemester.description, pattern),

        like(projectSemester.status, pattern)
      )!
    )
  }

  const rows = await db
    .select({
      /*
       * IMPORTANT:
       *
       * This ID must represent the
       * semester offering, NOT the
       * canonical project.
       *
       * The popup, student roster,
       * mentor assignments, and
       * profile history all work
       * against projectSemester.id.
       */
      id: projectSemester.id,

      projectId: project.id,

      projectTitle: project.projectTitle,

      organization: project.organization,

      projectCategory: project.projectCategory,

      term: projectSemester.term,

      year: projectSemester.year,

      status: projectSemester.status,

      description: projectSemester.description,
    })
    .from(projectSemester)
    .innerJoin(project, eq(projectSemester.projectId, project.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(project.projectTitle), asc(projectSemester.id))
    .limit(PAGE_SIZE)
    .offset(skip)

  return rows.map((row) => ({
    id: row.id,

    projectId: row.projectId,

    projectTitle: row.projectTitle,

    organization: row.organization,

    projectCategory: row.projectCategory,

    semester: `${row.term} ${row.year}`,

    status: row.status,

    description: row.description,
  }))
})
