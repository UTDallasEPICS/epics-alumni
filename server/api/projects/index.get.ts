// Returns one page (15) of project-semester records for the project list.
// Each result combines the long-term project with one semester's details.

import { and, asc, eq, like, or, sql } from 'drizzle-orm'
import { project, projectSemester } from '../../db/schema'
import { db } from '../../utils/db'

type ParsedSemester = {
  term: string
  year: number
}

function parseSemester(value: string): ParsedSemester | null {
  const match = value.match(/^(Fall|Spring|Summer)\s+(\d{4})$/)

  if (!match) return null

  return {
    term: match[1]!,
    year: Number(match[2]!),
  }
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const skip = Math.max(0, Number(query.skip) || 0)
  const pageSize = 15

  const search = typeof query.search === 'string' ? query.search.trim() : ''
  const semester = typeof query.semester === 'string' ? query.semester.trim() : ''
  const parsedSemester = semester ? parseSemester(semester) : null

  const semesterLabel = sql<string>`
    ${projectSemester.term} || ' ' || ${projectSemester.year}
  `

  const rows = await db
    .select({
      id: projectSemester.id,
      projectId: project.id,
      projectTitle: project.projectTitle,
      organization: project.organization,
      term: projectSemester.term,
      year: projectSemester.year,
      projectCategory: project.projectCategory,
      status: projectSemester.status,
      description: projectSemester.description,
      semesterGoals: projectSemester.semesterGoals,
      skills: projectSemester.skills,
    })
    .from(projectSemester)
    .innerJoin(project, eq(projectSemester.projectId, project.id))
    .where(
      and(
        parsedSemester
          ? and(
              eq(projectSemester.term, parsedSemester.term),
              eq(projectSemester.year, parsedSemester.year)
            )
          : undefined,

        search
          ? or(
              like(project.projectTitle, `%${search}%`),
              like(project.organization, `%${search}%`),
              like(project.projectCategory, `%${search}%`),
              like(projectSemester.description, `%${search}%`),
              like(projectSemester.status, `%${search}%`),
              like(semesterLabel, `%${search}%`)
            )
          : undefined
      )
    )
    .orderBy(
      asc(projectSemester.year),
      asc(projectSemester.term),
      asc(project.projectTitle),
      asc(projectSemester.id)
    )
    .limit(pageSize)
    .offset(skip)

  return rows.map((row) => ({
    ...row,
    semester: `${row.term} ${row.year}`,
  }))
})
