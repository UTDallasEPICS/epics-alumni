import fs from 'node:fs'
import path from 'node:path'

import { parse } from 'csv-parse/sync'

import * as schema from '../schema'

import { db, dbDirectory } from './context'

import { parseSemester, type Semester } from './semester'

export async function seedDevelopmentProjects() {
  console.log('Starting development seed...')

  /*
   * Keep the original sample user.
   */
  const existingUser = await db.query.user.findFirst({
    where: (user, { eq }) => eq(user.email, 'seeded-user@email.com'),
  })

  if (!existingUser) {
    await db.insert(schema.user).values({
      id: crypto.randomUUID(),

      email: 'seeded-user@email.com',

      name: 'Sample Seeded User',
    })

    console.log('Created sample user.')
  } else {
    console.log('Sample user already exists.')
  }

  /*
   * Import project data from the
   * teammate mock CSV only when the
   * project semester table is empty.
   */
  console.log('Checking project seed data...')

  const existingProjectSemesters = await db.query.projectSemester.findMany()

  if (existingProjectSemesters.length > 0) {
    console.log(`Project semester data already seeded (${existingProjectSemesters.length} found).`)

    return
  }

  const csvPath = path.join(dbDirectory, 'utdesign_epics_mock_projects.csv')

  const fileContent = fs.readFileSync(csvPath, 'utf-8')

  const records: Array<{
    'Project Title': string
    Semester: string
    'Project Category': string
    Status: string
    Description: string
  }> = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
  })

  /*
   * One canonical project can occur
   * during several semesters.
   */
  const projectsByTitle = new Map<
    string,
    {
      id: string
      projectTitle: string
      projectCategory: string
    }
  >()

  for (const record of records) {
    const projectTitle = record['Project Title'].trim()

    if (!projectsByTitle.has(projectTitle)) {
      projectsByTitle.set(projectTitle, {
        id: crypto.randomUUID(),

        projectTitle,

        projectCategory: record['Project Category'].trim(),
      })
    }
  }

  const projectRows = [...projectsByTitle.values()]

  if (projectRows.length > 0) {
    await db.insert(schema.project).values(projectRows)
  }

  /*
   * Deduplicate identical:
   *
   * project + semester
   */
  const semesterRowsByKey = new Map<
    string,
    {
      id: string
      projectId: string
      term: Semester['term']
      year: number
      status: string
      description: string
    }
  >()

  for (const record of records) {
    const projectTitle = record['Project Title'].trim()

    const projectRecord = projectsByTitle.get(projectTitle)

    if (!projectRecord) {
      throw new Error(`Unable to create project semester for "${projectTitle}".`)
    }

    const semester = parseSemester(record.Semester)

    const key = `${projectRecord.id}:${semester.term}:${semester.year}`

    if (!semesterRowsByKey.has(key)) {
      semesterRowsByKey.set(key, {
        id: crypto.randomUUID(),

        projectId: projectRecord.id,

        term: semester.term,

        year: semester.year,

        /*
         * These legacy values are
         * imported temporarily.
         *
         * project-enrichment.ts
         * normalizes them afterward.
         */
        status: record.Status.trim(),

        description: record.Description.trim(),
      })
    }
  }

  const semesterRows = [...semesterRowsByKey.values()]

  if (semesterRows.length > 0) {
    await db.insert(schema.projectSemester).values(semesterRows)
  }

  console.log(
    `Inserted ${projectRows.length} projects and ${semesterRows.length} project semesters.`
  )
}
