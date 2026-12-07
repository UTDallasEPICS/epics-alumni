import 'dotenv/config'

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import Database from 'better-sqlite3'
import { parse } from 'csv-parse/sync'
import { drizzle } from 'drizzle-orm/better-sqlite3'

import * as schema from './schema'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const databasePathEnv = process.env.DATABASE_URL?.replace(/^file:/, '')

if (!databasePathEnv) {
  throw new Error('DATABASE_URL is required to run the seed script.')
}

const databasePath: string = databasePathEnv

if (process.env.NODE_ENV !== 'development') {
  throw new Error('Database seeding is only allowed in development.')
}

const sqlite = new Database(databasePath)
const db = drizzle(sqlite, { schema })

/* -------------------------------------------------------------------------- */
/*                           Standard Development Seed                         */
/* -------------------------------------------------------------------------- */

async function seedDevelopmentData() {
  console.log('Starting development seed...')

  /* Sample User */

  const existingUser = await db.query.user.findFirst({
    where: (user, { eq }) => eq(user.email, 'seeded-user@email.com'),
  })

  if (!existingUser) {
    const userId = crypto.randomUUID()

    const [createdUser] = await db
      .insert(schema.user)
      .values({
        id: userId,
        email: 'seeded-user@email.com',
        name: 'Sample Seeded User',
      })
      .returning()

    console.log('Created sample user:', createdUser)
  } else {
    console.log('Sample user already exists.')
  }

  /* Projects */

  console.log('Checking project seed data...')

  const existingProjects = await db.query.project.findMany()

  if (existingProjects.length === 0) {
    const csvPath = path.join(__dirname, 'utdesign_epics_mock_projects.csv')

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

    const projectRows = records.map((record) => ({
      id: crypto.randomUUID(),
      projectTitle: record['Project Title'] ?? '',
      semester: record.Semester ?? '',
      projectCategory: record['Project Category'] ?? '',
      status: record.Status ?? '',
      description: record.Description ?? '',
    }))

    await db.insert(schema.project).values(projectRows)

    console.log(`Inserted ${projectRows.length} projects.`)
  } else {
    console.log(`Projects already seeded (${existingProjects.length} found).`)
  }

  console.log('Development seed complete.')
}

/* -------------------------------------------------------------------------- */
/*                             Alumni Demo Seed                               */
/* -------------------------------------------------------------------------- */

function seedDemoProfiles() {
  if (process.env.EPICS_SEED_DEMO !== '1' || path.basename(databasePath) !== 'epics-demo.sqlite') {
    throw new Error(
      'Demo profile seed requires EPICS_SEED_DEMO=1 and ' +
        'DATABASE_URL=file:<path>/epics-demo.sqlite.'
    )
  }

  db.transaction((tx) => {
    for (let index = 1; index <= 14; index++) {
      const id = `epics-demo-${String(index).padStart(2, '0')}`

      const createdUser = tx
        .insert(schema.user)
        .values({
          id,
          name: `Demo Alumnus ${String(index).padStart(2, '0')}`,
          email: `${id}@example.invalid`,
        })
        .onConflictDoNothing()
        .returning({
          id: schema.user.id,
        })
        .get()

      // Do not overwrite existing demo users or profiles.
      if (!createdUser) {
        continue
      }

      tx.insert(schema.profile)
        .values({
          userId: id,

          major: index === 14 ? null : index % 2 ? 'Computer Science' : 'Mechanical Engineering',

          graduationYear: 2024 + (index % 3),

          company: index % 2 ? 'Demo Robotics' : 'Demo Research',

          jobTitle: index % 2 ? 'Engineer' : 'Researcher',

          bio: 'Fictional local demonstration profile.',

          directoryPublished: index <= 12,
        })
        .run()
    }
  })

  console.log(
    'Demo profile seed complete: 12 published examples, ' +
      'one private example, and one incomplete example.'
  )
}

/* -------------------------------------------------------------------------- */
/*                                   Main                                     */
/* -------------------------------------------------------------------------- */

async function main() {
  try {
    if (process.env.EPICS_SEED_DEMO === '1') {
      seedDemoProfiles()
    } else {
      await seedDevelopmentData()
    }
  } finally {
    sqlite.close()
  }
}

main().catch((error) => {
  console.error('Seed failed:', error)
  process.exitCode = 1
})
