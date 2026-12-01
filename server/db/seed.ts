import 'dotenv/config'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { parse } from 'csv-parse/sync'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import * as schema from './schema'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const connectionString = process.env.DATABASE_URL!.replace('file:', '')
const sqlite = new Database(connectionString)
const db = drizzle(sqlite, { schema })

// sample people for the people page (mock data)
const samplePeople: Array<{
  name: string
  profileType: 'Alumni' | 'Student'
  graduationYear: number
  description: string
}> = [
  {
    name: 'Aiden Walker',
    profileType: 'Alumni',
    graduationYear: 2019,
    description: 'Software Engineer at Texas Instruments',
  },
  {
    name: 'Priya Natarajan',
    profileType: 'Alumni',
    graduationYear: 2020,
    description: 'Product Manager at Capital One',
  },
  {
    name: 'Marcus Johnson',
    profileType: 'Alumni',
    graduationYear: 2018,
    description: 'Mechanical Engineer at Lockheed Martin',
  },
  {
    name: 'Sofia Ramirez',
    profileType: 'Alumni',
    graduationYear: 2021,
    description: 'Data Analyst at AT&T',
  },
  {
    name: 'Ethan Kim',
    profileType: 'Alumni',
    graduationYear: 2022,
    description: 'Backend Developer at Fidelity',
  },
  {
    name: 'Hannah Okafor',
    profileType: 'Alumni',
    graduationYear: 2017,
    description: 'UX Designer at Toyota Connected',
  },
  {
    name: 'Daniel Nguyen',
    profileType: 'Alumni',
    graduationYear: 2023,
    description: 'Cloud Engineer at Amazon Web Services',
  },
  {
    name: 'Layla Hassan',
    profileType: 'Alumni',
    graduationYear: 2019,
    description: 'Biomedical Engineer at Medtronic',
  },
  {
    name: 'Brandon Lee',
    profileType: 'Alumni',
    graduationYear: 2024,
    description: 'Systems Engineer at Raytheon',
  },
  {
    name: 'Emily Chen',
    profileType: 'Alumni',
    graduationYear: 2021,
    description: 'Frontend Developer at Goldman Sachs',
  },
  {
    name: 'Omar Siddiqui',
    profileType: 'Alumni',
    graduationYear: 2020,
    description: 'Electrical Engineer at Tesla',
  },
  {
    name: 'Grace Luke',
    profileType: 'Alumni',
    graduationYear: 2022,
    description: 'Technical Consultant at Deloitte',
  },
  {
    name: 'Lucas Martinez',
    profileType: 'Alumni',
    graduationYear: 2018,
    description: 'Embedded Software Engineer at Garmin',
  },
  {
    name: 'Blake Smith',
    profileType: 'Alumni',
    graduationYear: 2023,
    description: 'Machine Learning Engineer at Microsoft',
  },
  {
    name: 'Tyler Brooks',
    profileType: 'Alumni',
    graduationYear: 2025,
    description: 'Associate Engineer at Texas Instruments',
  },
  {
    name: 'Isabella Torres',
    profileType: 'Alumni',
    graduationYear: 2016,
    description: 'Engineering Manager at Dell',
  },
  {
    name: 'Kevin Tran',
    profileType: 'Alumni',
    graduationYear: 2024,
    description: 'DevOps Engineer at Verizon',
  },
  {
    name: 'Maya Gupta',
    profileType: 'Alumni',
    graduationYear: 2021,
    description: 'Hardware Engineer at Intel',
  },
  {
    name: 'Jordan Reyes',
    profileType: 'Student',
    graduationYear: 2027,
    description: 'Computer Science, EPICS team lead',
  },
  {
    name: 'Kit James',
    profileType: 'Student',
    graduationYear: 2027,
    description: 'Software Engineering, frontend developer',
  },
  {
    name: 'Noah Anderson',
    profileType: 'Student',
    graduationYear: 2028,
    description: 'Electrical Engineering, hardware team',
  },
  {
    name: 'Chloe Zhang',
    profileType: 'Student',
    graduationYear: 2027,
    description: 'Computer Science, backend developer',
  },
  {
    name: 'Mateo Garcia',
    profileType: 'Student',
    graduationYear: 2029,
    description: 'Mechanical Engineering, design team',
  },
  {
    name: 'Rita Park',
    profileType: 'Student',
    graduationYear: 2028,
    description: 'Biomedical Engineering, research lead',
  },
  {
    name: 'Caleb Foster',
    profileType: 'Student',
    graduationYear: 2027,
    description: 'Software Engineering, QA and testing',
  },
  {
    name: 'Zara Khan',
    profileType: 'Student',
    graduationYear: 2029,
    description: 'Computer Science, UI/UX designer',
  },
  {
    name: 'Liam Murphy',
    profileType: 'Student',
    graduationYear: 2028,
    description: 'Computer Engineering, embedded systems',
  },
  {
    name: 'Sophie Wang',
    profileType: 'Student',
    graduationYear: 2027,
    description: 'Data Science, project analyst',
  },
  {
    name: 'Diego Morales',
    profileType: 'Student',
    graduationYear: 2028,
    description: 'Mechanical Engineering, fabrication',
  },
  {
    name: 'Amara Obi',
    profileType: 'Student',
    graduationYear: 2029,
    description: 'Computer Science, team member',
  },
]

async function main() {
  console.log('Start seeding...')

  const existingUser = await db.query.user.findFirst({
    where: (user, { eq }) => eq(user.email, 'seeded-user@email.com'),
  })

  if (!existingUser) {
    const userId = crypto.randomUUID()

    console.log('Generated user ID:', userId)

    const [created] = await db
      .insert(schema.user)
      .values({
        id: crypto.randomUUID(),
        email: 'seeded-user@email.com',
        name: 'Sample Seeded User',
      })
      .returning()
    console.log({ user: created })
  } else {
    console.log({ user: existingUser })
  }

  console.log('Seeding projects...')

  const existingProjectCount = await db.query.project.findMany()

  if (existingProjectCount.length === 0) {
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

    const rows = records.map((r) => ({
      id: crypto.randomUUID(),
      projectTitle: r['Project Title'],
      semester: r['Semester'],
      projectCategory: r['Project Category'],
      status: r['Status'],
      description: r['Description'],
    }))

    await db.insert(schema.project).values(rows)
    console.log(`Inserted ${rows.length} projects`)
  } else {
    console.log(`Projects already seeded (${existingProjectCount.length} found)`)
  }

  console.log('Seeding people...')

  const existingPeople = await db.query.person.findMany()

  if (existingPeople.length === 0) {
    const rows = samplePeople.map((p) => ({
      id: crypto.randomUUID(),
      ...p,
    }))

    await db.insert(schema.person).values(rows)
    console.log(`Inserted ${rows.length} people`)
  } else {
    console.log(`People already seeded (${existingPeople.length} found)`)
  }

  console.log('Seeding finished.')
}

main()
  .then(() => {
    sqlite.close()
  })
  .catch((e) => {
    console.error(e)
    sqlite.close()
    process.exit(1)
  })
