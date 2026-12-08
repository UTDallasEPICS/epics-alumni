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
/*                              Semester Helpers                              */
/* -------------------------------------------------------------------------- */

type Semester = {
  term: 'Spring' | 'Summer' | 'Fall'
  year: number
}

function parseSemester(value: string): Semester {
  const cleaned = value.trim()

  const longFormat = cleaned.match(/^(Spring|Summer|Fall)\s+(\d{4})$/i)

  if (longFormat) {
    const rawTerm = longFormat[1]!.toLowerCase()

    const term: Semester['term'] =
      rawTerm === 'spring' ? 'Spring' : rawTerm === 'summer' ? 'Summer' : 'Fall'

    return {
      term,
      year: Number(longFormat[2]!),
    }
  }

  const shortFormat = cleaned.match(/^(SU|S|F)(\d{2})$/i)

  if (shortFormat) {
    const code = shortFormat[1]!.toUpperCase()

    const term: Semester['term'] = code === 'S' ? 'Spring' : code === 'SU' ? 'Summer' : 'Fall'

    return {
      term,
      year: 2000 + Number(shortFormat[2]!),
    }
  }

  throw new Error(`Unsupported semester format: "${value}"`)
}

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

  const existingProjectSemesters = await db.query.projectSemester.findMany()

  if (existingProjectSemesters.length === 0) {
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

    /*
     * One permanent project may appear in several semesters.
     * Create the project once, then create semester records separately.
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
     * The old mock CSV may contain duplicate rows for the same
     * project + semester.
     *
     * The new schema intentionally allows only one semester record
     * per project, so deduplicate before inserting.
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
  } else {
    console.log(`Project semester data already seeded (${existingProjectSemesters.length} found).`)
  }

  console.log('Development seed complete.')
}

/* -------------------------------------------------------------------------- */
/*                              Demo Project Data                             */
/* -------------------------------------------------------------------------- */

const demoProjects = [
  {
    id: 'demo-project-alumni-tracker',
    projectTitle: 'EPICS Alumni Tracker',
    organization: 'UTDesign EPICS',
    projectCategory: 'Software',
  },
  {
    id: 'demo-project-reading-huddle',
    projectTitle: 'Reading Huddle App',
    organization: 'Reading Huddle',
    projectCategory: 'Software',
  },
  {
    id: 'demo-project-call-volume',
    projectTitle: 'Call Volume Trend Analysis Tool',
    organization: 'Vets4Warriors',
    projectCategory: 'Software',
  },
  {
    id: 'demo-project-class-scheduling',
    projectTitle: 'Class Scheduling App',
    organization: 'Samaritan Inn',
    projectCategory: 'Software',
  },
]

const demoProjectSemesters = [
  {
    id: 'demo-semester-alumni-f26',
    projectId: 'demo-project-alumni-tracker',
    term: 'Fall',
    year: 2026,
    status: 'New Project',
    description:
      'Develop a web-based platform that helps current and former EPICS students stay connected through profiles, project history, and searchable alumni information.',
    semesterGoals: JSON.stringify([
      'Develop the MVP alumni tracking application',
      'Create alumni profile pages',
      'Build a searchable and filterable alumni directory',
    ]),
    skills: JSON.stringify(['Full-stack development', 'Database design', 'UI/UX design']),
  },
  {
    id: 'demo-semester-reading-s26',
    projectId: 'demo-project-reading-huddle',
    term: 'Spring',
    year: 2026,
    status: 'Continuing Project',
    description:
      'Continue developing a web application that supports family literacy activities and improves the experience for readers and administrators.',
    semesterGoals: JSON.stringify([
      'Improve the reader experience',
      'Connect administrative features to application data',
      'Improve backend functionality',
    ]),
    skills: JSON.stringify(['Full-stack development', 'Nuxt', 'SQL databases']),
  },
  {
    id: 'demo-semester-reading-f26',
    projectId: 'demo-project-reading-huddle',
    term: 'Fall',
    year: 2026,
    status: 'Continuing Project',
    description:
      'Continue improving the Reading Huddle platform with updated reader experiences, administrative tools, and persistent application data.',
    semesterGoals: JSON.stringify([
      'Improve gamification',
      'Connect the admin dashboard',
      'Make database filters functional',
    ]),
    skills: JSON.stringify(['Full-stack development', 'Nuxt', 'SQL databases']),
  },
  {
    id: 'demo-semester-call-volume-f26',
    projectId: 'demo-project-call-volume',
    term: 'Fall',
    year: 2026,
    status: 'New Project',
    description:
      'Create a tool that analyzes historical call data and forecasts expected call volume to help programs make staffing and resource decisions.',
    semesterGoals: JSON.stringify([
      'Research partner requirements',
      'Build core MVP functionality',
      'Create a trend dashboard',
    ]),
    skills: JSON.stringify(['Full-stack development', 'Data visualization', 'Statistics', 'AI/ML']),
  },
  {
    id: 'demo-semester-class-scheduling-s26',
    projectId: 'demo-project-class-scheduling',
    term: 'Spring',
    year: 2026,
    status: 'Continuing Project',
    description:
      'Improve a scheduling platform that helps shelter residents and staff manage classes, appointments, and communication.',
    semesterGoals: JSON.stringify([
      'Improve appointment scheduling',
      'Continue API integration',
      'Test and deploy the system',
    ]),
    skills: JSON.stringify([
      'Web development',
      'Backend development',
      'API integration',
      'UI design',
    ]),
  },
]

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
    /* Demo Projects */

    tx.insert(schema.project).values(demoProjects).onConflictDoNothing().run()

    tx.insert(schema.projectSemester).values(demoProjectSemesters).onConflictDoNothing().run()

    /* Demo Users + Profiles */

    for (let index = 1; index <= 14; index++) {
      const paddedIndex = String(index).padStart(2, '0')
      const userId = `epics-demo-${paddedIndex}`

      tx.insert(schema.user)
        .values({
          id: userId,
          name: `Demo Student ${paddedIndex}`,
          email: `${userId}@example.invalid`,
        })
        .onConflictDoNothing()
        .run()

      tx.insert(schema.profile)
        .values({
          userId,

          major: index === 14 ? null : index % 2 ? 'Computer Science' : 'Mechanical Engineering',

          graduationYear: 2027 + (index % 3),

          company: index <= 6 ? null : index % 2 ? 'Demo Robotics' : 'Demo Research',

          jobTitle: index <= 6 ? null : index % 2 ? 'Engineer' : 'Researcher',

          bio: `Fictional demonstration profile for Demo Student ${paddedIndex}.`,

          linkedinUrl: null,
          phoneNumber: null,
          discord: null,
          githubUrl: null,
          websiteUrl: null,

          directoryPublished: index <= 12,
        })
        .onConflictDoNothing()
        .run()

      /* Claimed EPICS roster person */

      const rosterPersonId = `demo-roster-${paddedIndex}`
      const ssoId = `demo${String(index).padStart(6, '0')}`

      const epicsAccountCreatedAt =
        index <= 8 ? new Date('2025-08-25T00:00:00Z') : new Date('2026-08-24T00:00:00Z')

      tx.insert(schema.epicsRosterPerson)
        .values({
          id: rosterPersonId,
          ssoId,
          firstName: 'Demo',
          lastName: `Student ${paddedIndex}`,
          utdEmail: `${ssoId}@utdallas.edu`,
          epicsAccountCreatedAt,
          claimedUserId: userId,
        })
        .onConflictDoNothing()
        .run()

      /* Current / primary project */

      const primarySemesterId =
        index % 4 === 0
          ? 'demo-semester-call-volume-f26'
          : index % 3 === 0
            ? 'demo-semester-reading-f26'
            : 'demo-semester-alumni-f26'

      tx.insert(schema.epicsRosterMembership)
        .values({
          id: `demo-membership-${paddedIndex}-primary`,
          rosterPersonId,
          projectSemesterId: primarySemesterId,
        })
        .onConflictDoNothing()
        .run()

      /*
       * Give several demo users previous-semester history too.
       * This simulates students returning for another EPICS semester.
       */
      if (index <= 6) {
        tx.insert(schema.epicsRosterMembership)
          .values({
            id: `demo-membership-${paddedIndex}-previous`,
            rosterPersonId,
            projectSemesterId:
              index % 2 === 0 ? 'demo-semester-reading-s26' : 'demo-semester-class-scheduling-s26',
          })
          .onConflictDoNothing()
          .run()
      }
    }

    /* Unclaimed imported EPICS students */

    for (let index = 15; index <= 16; index++) {
      const paddedIndex = String(index).padStart(2, '0')
      const rosterPersonId = `demo-roster-${paddedIndex}`
      const ssoId = `demo${String(index).padStart(6, '0')}`

      tx.insert(schema.epicsRosterPerson)
        .values({
          id: rosterPersonId,
          ssoId,
          firstName: 'Unclaimed',
          lastName: `Student ${paddedIndex}`,
          utdEmail: `${ssoId}@utdallas.edu`,
          epicsAccountCreatedAt: new Date('2026-08-24T00:00:00Z'),
          claimedUserId: null,
        })
        .onConflictDoNothing()
        .run()

      tx.insert(schema.epicsRosterMembership)
        .values({
          id: `demo-membership-${paddedIndex}-primary`,
          rosterPersonId,
          projectSemesterId:
            index === 15 ? 'demo-semester-alumni-f26' : 'demo-semester-call-volume-f26',
        })
        .onConflictDoNothing()
        .run()
    }
  })

  console.log(
    'Demo seed complete: 14 user profiles, 16 EPICS roster people, ' +
      'claimed and unclaimed identities, and multi-semester project history.'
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
