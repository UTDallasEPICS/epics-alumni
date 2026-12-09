import { eq } from 'drizzle-orm'

import * as schema from '../schema'

import { db } from './context'

import { semesterRank } from './semester'

/* -------------------------------------------------------------------------- */
/*                                Mock pools                                  */
/* -------------------------------------------------------------------------- */

const firstNames = [
  'Ethan',
  'Sophia',
  'Daniel',
  'Maya',
  'Noah',
  'Isabella',
  'Lucas',
  'Ava',
  'Nathan',
  'Emma',
  'Ryan',
  'Chloe',
  'Jason',
  'Natalie',
  'Kevin',
  'Grace',
  'Andrew',
  'Emily',
  'Brandon',
  'Lily',
  'Marcus',
  'Hannah',
  'Justin',
  'Samantha',
  'Eric',
  'Vanessa',
  'Adrian',
  'Claire',
  'Jordan',
  'Lauren',
  'Dylan',
  'Rachel',
  'Aaron',
  'Michelle',
  'Tyler',
  'Jessica',
]

const lastNames = [
  'Nguyen',
  'Patel',
  'Tran',
  'Kim',
  'Garcia',
  'Chen',
  'Williams',
  'Lee',
  'Martinez',
  'Johnson',
  'Wilson',
  'Brown',
  'Anderson',
  'Thomas',
  'Robinson',
  'Clark',
  'Lewis',
  'Walker',
  'Hall',
  'Young',
  'Allen',
  'King',
  'Scott',
  'Wright',
  'Lopez',
  'Rivera',
  'Bennett',
  'Carter',
  'Moore',
  'Collins',
  'Brooks',
  'Turner',
  'Reed',
  'Flores',
  'Howard',
  'Powell',
]

const organizations = [
  'North Texas Community Foundation',
  'MetroWorks',
  'BrightPath Technologies',
  'Dallas Innovation Collaborative',
  'Community Impact Network',
  'FutureWorks',
  'Texas Engineering Collaborative',
  'Regional Technology Alliance',
  'North Texas Outreach Center',
  'Community Solutions Group',
]

/* -------------------------------------------------------------------------- */
/*                                 Helpers                                    */
/* -------------------------------------------------------------------------- */

function hashString(value: string) {
  let hash = 0

  for (let index = 0; index < value.length; index++) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0
  }

  return hash
}

function pick<T>(values: T[], key: string, offset = 0): T {
  return values[(hashString(key) + offset) % values.length]!
}

function hasStringArray(value: string | null) {
  if (!value) {
    return false
  }

  try {
    const parsed = JSON.parse(value)

    return (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every((item) => typeof item === 'string' && item.trim().length > 0)
    )
  } catch {
    return false
  }
}

function inferOrganization(title: string, projectId: string) {
  const match = title.match(/\sfor\s+(.+)$/i)

  if (match?.[1]?.trim()) {
    return match[1].trim()
  }

  return pick(organizations, projectId)
}

function generateDescription(
  projectTitle: string,
  category: string,
  organization: string,
  continuing: boolean
) {
  if (continuing) {
    return (
      `Continue development of ${projectTitle} for ${organization}. ` +
      `The team will review the previous semester's work, improve the existing ` +
      `${category.toLowerCase()} solution, implement priority partner requests, ` +
      `test the updated system, and document progress for future EPICS teams.`
    )
  }

  return (
    `Design and develop ${projectTitle} for ${organization}. ` +
    `The team will work with the partner to understand requirements, build an ` +
    `initial ${category.toLowerCase()} solution, test the prototype, and document ` +
    `the system for future development and deployment.`
  )
}

function generateGoals(projectTitle: string, category: string, continuing: boolean) {
  if (continuing) {
    return [
      `Review the existing ${projectTitle} system and identify the highest-priority improvements`,

      `Implement and test the planned ${category.toLowerCase()} improvements for this semester`,

      'Validate the updated solution with the partner and document recommendations for the next semester',
    ]
  }

  return [
    `Work with the partner to define requirements for ${projectTitle}`,

    `Design and implement the initial ${category.toLowerCase()} solution`,

    'Test the prototype with representative users or stakeholders and document the results',
  ]
}

function generateSkills(category: string) {
  const value = category.toLowerCase()

  if (value.includes('machine') || value.includes('data') || value.includes('ai')) {
    return ['Python', 'Data analysis', 'Machine learning', 'Data visualization']
  }

  if (value.includes('mobile')) {
    return ['Mobile development', 'UI/UX design', 'API integration', 'Database design']
  }

  if (value.includes('cloud') || value.includes('platform')) {
    return ['Cloud computing', 'Backend development', 'Database design', 'API integration']
  }

  if (value.includes('iot') || value.includes('sensor')) {
    return ['Microcontrollers', 'Sensors', 'Embedded systems', 'Hardware integration']
  }

  if (value.includes('power') || value.includes('electronic') || value.includes('electrical')) {
    return ['Circuit design', 'Electronics', 'Embedded systems', 'Testing']
  }

  if (value.includes('mechan') || value.includes('manufactur') || value.includes('automation')) {
    return ['Mechanical design', 'CAD', 'Prototyping', 'Systems integration']
  }

  return ['Full-stack development', 'Database design', 'UI/UX design', 'API integration']
}

/* -------------------------------------------------------------------------- */
/*                         Previous enrichment cleanup                        */
/* -------------------------------------------------------------------------- */

async function cleanProjectEnrichment() {
  console.log('Cleaning previous mock project enrichment...')

  const memberships = await db.select().from(schema.epicsRosterMembership)

  for (const membership of memberships) {
    if (membership.id.startsWith('mock-enrich-membership-')) {
      await db
        .delete(schema.epicsRosterMembership)
        .where(eq(schema.epicsRosterMembership.id, membership.id))
    }
  }

  const assignments = await db.select().from(schema.projectMentorAssignment)

  for (const assignment of assignments) {
    if (assignment.id.startsWith('mock-enrich-mentor-')) {
      await db
        .delete(schema.projectMentorAssignment)
        .where(eq(schema.projectMentorAssignment.id, assignment.id))
    }
  }

  /*
   * Remove only the mentor identities created by this enrichment.
   *
   * Public/demo mentor identities are preserved.
   */
  const mentorPeople = await db.select().from(schema.mentorPerson)

  for (const mentor of mentorPeople) {
    if (mentor.id.startsWith('mock-mentor-person-')) {
      await db.delete(schema.mentorPerson).where(eq(schema.mentorPerson.id, mentor.id))
    }
  }

  const rosterPeople = await db.select().from(schema.epicsRosterPerson)

  for (const person of rosterPeople) {
    if (person.id.startsWith('mock-unclaimed-')) {
      await db.delete(schema.epicsRosterPerson).where(eq(schema.epicsRosterPerson.id, person.id))
    }
  }

  console.log('Previous mock project enrichment cleaned.')
}

/* -------------------------------------------------------------------------- */
/*                         Normalize project data                             */
/* -------------------------------------------------------------------------- */

async function normalizeProjects() {
  console.log('Normalizing project history...')

  const projects = await db.select().from(schema.project)

  const semesters = await db.select().from(schema.projectSemester)

  const semestersByProject = new Map<string, typeof semesters>()

  for (const semester of semesters) {
    const list = semestersByProject.get(semester.projectId) ?? []

    list.push(semester)

    semestersByProject.set(semester.projectId, list)
  }

  let updatedSemesters = 0
  let filledOrganizations = 0

  for (const project of projects) {
    let organization = project.organization?.trim() ?? ''

    if (!organization) {
      organization = inferOrganization(project.projectTitle, project.id)

      await db
        .update(schema.project)
        .set({
          organization,
          updatedAt: new Date(),
        })
        .where(eq(schema.project.id, project.id))

      filledOrganizations++
    }

    const projectSemesters = [...(semestersByProject.get(project.id) ?? [])].sort(
      (left, right) => semesterRank(left.term, left.year) - semesterRank(right.term, right.year)
    )

    for (let index = 0; index < projectSemesters.length; index++) {
      const semester = projectSemesters[index]!

      const status = index === 0 ? 'New Project' : 'Continuing Project'

      const continuing = status === 'Continuing Project'

      const description =
        semester.description.trim() ||
        generateDescription(project.projectTitle, project.projectCategory, organization, continuing)

      const semesterGoals = hasStringArray(semester.semesterGoals)
        ? semester.semesterGoals
        : JSON.stringify(generateGoals(project.projectTitle, project.projectCategory, continuing))

      const skills = hasStringArray(semester.skills)
        ? semester.skills
        : JSON.stringify(generateSkills(project.projectCategory))

      await db
        .update(schema.projectSemester)
        .set({
          status,
          description,
          semesterGoals,
          skills,
          updatedAt: new Date(),
        })
        .where(eq(schema.projectSemester.id, semester.id))

      updatedSemesters++
    }
  }

  console.log(`Projects preserved: ${projects.length}`)

  console.log(`Project semesters normalized: ${updatedSemesters}`)

  console.log(`Organizations filled: ${filledOrganizations}`)
}

/* -------------------------------------------------------------------------- */
/*                         Unclaimed roster pool                              */
/* -------------------------------------------------------------------------- */

async function createUnclaimedRosterPool() {
  console.log('Creating mock unclaimed EPICS roster people...')

  const count = 180

  for (let index = 1; index <= count; index++) {
    const padded = String(index).padStart(6, '0')

    const id = `mock-unclaimed-${padded}`

    const ssoId = `mck${padded}`

    const firstName = firstNames[(index - 1) % firstNames.length]!

    const lastName = lastNames[Math.floor((index - 1) / firstNames.length) % lastNames.length]!

    await db
      .insert(schema.epicsRosterPerson)
      .values({
        id,

        ssoId,

        firstName,

        lastName,

        utdEmail: `${ssoId}@utdallas.edu`,

        epicsAccountCreatedAt: new Date('2026-08-24T00:00:00Z'),

        claimedUserId: null,
      })
      .onConflictDoNothing()
  }

  const people = await db.select().from(schema.epicsRosterPerson)

  const unclaimed = people.filter((person) => person.id.startsWith('mock-unclaimed-'))

  console.log(`Unclaimed enrichment roster pool: ${unclaimed.length}`)

  return unclaimed
}

/* -------------------------------------------------------------------------- */
/*                         Unclaimed mentor pool                              */
/* -------------------------------------------------------------------------- */

async function createUnclaimedMentorPool() {
  console.log('Creating mock unclaimed mentors...')

  const count = 48

  for (let index = 1; index <= count; index++) {
    const padded = String(index).padStart(3, '0')

    const id = `mock-mentor-person-${padded}`

    /*
     * Offset the name selection so the
     * mentor pool does not look identical
     * to the student pool.
     */
    const firstName = firstNames[(index * 7 + 4) % firstNames.length]!

    const lastName = lastNames[(index * 11 + 3) % lastNames.length]!

    await db
      .insert(schema.mentorPerson)
      .values({
        id,

        firstName,

        lastName,

        email: `mock-mentor-${padded}@example.test`,

        claimedUserId: null,
      })
      .onConflictDoNothing()
  }

  const people = await db.select().from(schema.mentorPerson)

  const unclaimed = people.filter((person) => person.id.startsWith('mock-mentor-person-'))

  console.log(`Unclaimed mentor pool: ${unclaimed.length}`)

  return unclaimed
}

/* -------------------------------------------------------------------------- */
/*                           Claimed students                                 */
/* -------------------------------------------------------------------------- */

async function getClaimedPublicStudents() {
  const rows = await db
    .select({
      rosterPerson: schema.epicsRosterPerson,
    })
    .from(schema.epicsRosterPerson)
    .innerJoin(schema.profile, eq(schema.epicsRosterPerson.claimedUserId, schema.profile.userId))
    .where(eq(schema.profile.directoryPublished, true))

  return rows.map((row) => row.rosterPerson)
}

/* -------------------------------------------------------------------------- */
/*                          Student distribution                              */
/* -------------------------------------------------------------------------- */

async function distributeStudents() {
  console.log('Distributing students across project semesters...')

  const semesters = await db.select().from(schema.projectSemester)

  const claimed = await getClaimedPublicStudents()

  const unclaimed = await createUnclaimedRosterPool()

  let membershipsAdded = 0
  let claimedAdded = 0
  let unclaimedAdded = 0

  for (let semesterIndex = 0; semesterIndex < semesters.length; semesterIndex++) {
    const semester = semesters[semesterIndex]!

    const existing = await db
      .select()
      .from(schema.epicsRosterMembership)
      .where(eq(schema.epicsRosterMembership.projectSemesterId, semester.id))

    const existingIds = new Set(existing.map((membership) => membership.rosterPersonId))

    let count = existing.length

    /*
     * Spread a smaller number of
     * clickable/public students around
     * the archive.
     */
    if (count < 4 && claimed.length > 0 && semesterIndex % 3 === 0) {
      for (let offset = 0; offset < claimed.length; offset++) {
        const student = claimed[(Math.floor(semesterIndex / 3) + offset) % claimed.length]!

        if (existingIds.has(student.id)) {
          continue
        }

        await db
          .insert(schema.epicsRosterMembership)
          .values({
            id: `mock-enrich-membership-${semester.id}-${student.id}`,

            rosterPersonId: student.id,

            projectSemesterId: semester.id,
          })
          .onConflictDoNothing()

        existingIds.add(student.id)

        count++
        membershipsAdded++
        claimedAdded++

        break
      }
    }

    let offset = 0

    while (count < 4) {
      const student = unclaimed[(semesterIndex * 5 + offset) % unclaimed.length]!

      offset++

      if (existingIds.has(student.id)) {
        continue
      }

      await db
        .insert(schema.epicsRosterMembership)
        .values({
          id: `mock-enrich-membership-${semester.id}-${student.id}`,

          rosterPersonId: student.id,

          projectSemesterId: semester.id,
        })
        .onConflictDoNothing()

      existingIds.add(student.id)

      count++
      membershipsAdded++
      unclaimedAdded++
    }
  }

  console.log(`Student memberships added: ${membershipsAdded}`)

  console.log(`  Claimed/public memberships: ${claimedAdded}`)

  console.log(`  Unclaimed memberships: ${unclaimedAdded}`)
}

/* -------------------------------------------------------------------------- */
/*                            Mentor distribution                             */
/* -------------------------------------------------------------------------- */

async function distributeMentors() {
  console.log('Distributing mock mentors...')

  const semesters = await db.select().from(schema.projectSemester)

  const unclaimedMentors = await createUnclaimedMentorPool()

  let claimedExisting = 0
  let unclaimedAdded = 0
  let noMentor = 0

  for (let index = 0; index < semesters.length; index++) {
    const semester = semesters[index]!

    const existing = await db
      .select()
      .from(schema.projectMentorAssignment)
      .where(eq(schema.projectMentorAssignment.projectSemesterId, semester.id))

    /*
     * A claimed/public mentor may already
     * have been deliberately assigned by
     * people.ts.
     *
     * Keep those assignments.
     */
    if (existing.length > 0) {
      claimedExisting += existing.length

      continue
    }

    /*
     * IMPORTANT:
     *
     * Do NOT assign a mentor to every project.
     *
     * Only about 40% of otherwise-empty
     * semesters receive an unclaimed mentor.
     *
     * The rest correctly have no mentor at all.
     */
    const shouldHaveUnclaimedMentor = index % 5 === 1 || index % 5 === 3

    if (!shouldHaveUnclaimedMentor) {
      noMentor++

      continue
    }

    const mentor = unclaimedMentors[(index * 7) % unclaimedMentors.length]!

    await db
      .insert(schema.projectMentorAssignment)
      .values({
        id: `mock-enrich-mentor-${semester.id}`,

        mentorPersonId: mentor.id,

        projectSemesterId: semester.id,

        assignedByUserId: null,
      })
      .onConflictDoNothing()

    unclaimedAdded++
  }

  console.log(`Existing claimed mentor assignments: ${claimedExisting}`)

  console.log(`Unclaimed mentor assignments added: ${unclaimedAdded}`)

  console.log(`Project semesters left without a mentor: ${noMentor}`)
}

/* -------------------------------------------------------------------------- */
/*                                Validation                                  */
/* -------------------------------------------------------------------------- */

async function validateProjectData() {
  console.log('')
  console.log('Validating project seed data...')

  const semesters = await db.select().from(schema.projectSemester)

  let invalidStatus = 0
  let missingGoals = 0
  let missingSkills = 0
  let underFourStudents = 0

  for (const semester of semesters) {
    if (semester.status !== 'New Project' && semester.status !== 'Continuing Project') {
      invalidStatus++
    }

    if (!hasStringArray(semester.semesterGoals)) {
      missingGoals++
    }

    if (!hasStringArray(semester.skills)) {
      missingSkills++
    }

    const memberships = await db
      .select()
      .from(schema.epicsRosterMembership)
      .where(eq(schema.epicsRosterMembership.projectSemesterId, semester.id))

    if (memberships.length < 4) {
      underFourStudents++
    }
  }

  console.log(`Project semesters: ${semesters.length}`)

  console.log(`Invalid project classifications: ${invalidStatus}`)

  console.log(`Missing Semester Goals: ${missingGoals}`)

  console.log(`Missing Skills: ${missingSkills}`)

  console.log(`Project semesters with fewer than 4 students: ${underFourStudents}`)

  if (invalidStatus || missingGoals || missingSkills || underFourStudents) {
    throw new Error('Project seed validation failed.')
  }
}

/* -------------------------------------------------------------------------- */
/*                                  Export                                    */
/* -------------------------------------------------------------------------- */

export async function enrichMockProjects() {
  console.log('')
  console.log('Starting mock project enrichment...')
  console.log('')

  await cleanProjectEnrichment()

  console.log('')

  await normalizeProjects()

  console.log('')

  await distributeStudents()

  console.log('')

  await distributeMentors()

  await validateProjectData()

  console.log('')
  console.log('Mock project enrichment complete.')
}
