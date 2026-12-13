import { sql } from 'drizzle-orm'

import * as schema from '../schema'

import { db } from './context'

import { addMembership, addMentorAssignment } from './relationships'

import { termRank } from './semester'

import {
  demoPeople,
  getBiography,
  getCompany,
  getConnection,
  getContactFields,
  getGraduationYear,
  getJobTitle,
  getMajor,
} from './people-data'

const unclaimedStudentNames = [
  'Alex Nguyen',
  'Bella Martinez',
  'Christopher Park',
  'Diana Tran',
  'Evan Patel',
  'Fiona Chen',
  'Gavin Lee',
  'Hailey Kim',
  'Ian Garcia',
  'Julia Nguyen',
  'Kyle Tran',
  'Megan Patel',
]

/* -------------------------------------------------------------------------- */
/*                                  Cleanup                                   */
/* -------------------------------------------------------------------------- */

async function cleanGeneratedData() {
  console.log('Cleaning previous generated demo data...')

  /*
   * Children before parents.
   */

  await db.delete(schema.projectMentorAssignment).where(
    sql`
      ${schema.projectMentorAssignment.id}
        LIKE 'demo-%'
    `
  )

  /*
   * Remove mentor identities created by:
   *
   * 1. the current seed
   * 2. the mentor migration that converted the old mentorUserId model
   *
   * The migration created IDs such as:
   *
   * migrated-mentor-demo-user-41
   *
   * Those rows contain the same email as the demo account, so they must
   * be removed before the demo mentor identity is recreated.
   *
   * Deleting a mentor person also cascades any remaining project mentor
   * assignments that still reference that generated mentor identity.
   */
  await db.delete(schema.mentorPerson).where(
    sql`
      ${schema.mentorPerson.id}
        LIKE 'demo-mentor-person-%'

      OR

      ${schema.mentorPerson.id}
        LIKE 'migrated-mentor-demo-user-%'

      OR

      ${schema.mentorPerson.id}
        LIKE 'migrated-mentor-epics-demo-%'

      OR

      ${schema.mentorPerson.claimedUserId}
        LIKE 'demo-user-%'

      OR

      ${schema.mentorPerson.claimedUserId}
        LIKE 'epics-demo-%'
    `
  )

  await db.delete(schema.epicsRosterMembership).where(
    sql`
      ${schema.epicsRosterMembership.id}
        LIKE 'demo-%'

      OR

      ${schema.epicsRosterMembership.id}
        LIKE 'create-account-membership-%'
    `
  )

  await db.delete(schema.epicsRosterPerson).where(
    sql`
      ${schema.epicsRosterPerson.id}
        LIKE 'demo-%'

      OR

      ${schema.epicsRosterPerson.id}
        LIKE 'create-account-roster-%'
    `
  )

  await db.delete(schema.profile).where(
    sql`
      ${schema.profile.userId}
        LIKE 'demo-user-%'

      OR

      ${schema.profile.userId}
        LIKE 'epics-demo-%'
    `
  )

  await db.delete(schema.user).where(
    sql`
      ${schema.user.id}
        LIKE 'demo-user-%'

      OR

      ${schema.user.id}
        LIKE 'epics-demo-%'

      OR

      ${schema.user.id}
        = 'create-account-claimed-user'
    `
  )

  console.log('Previous generated demo data cleaned.')
}

/* -------------------------------------------------------------------------- */
/*                               People seed                                  */
/* -------------------------------------------------------------------------- */

export async function seedPeopleData() {
  console.log('Starting generated development data seed...')

  await cleanGeneratedData()

  const projectSemesterPool = await db.query.projectSemester.findMany()

  if (projectSemesterPool.length === 0) {
    throw new Error('No project semester data exists. Project CSV seed must run first.')
  }

  projectSemesterPool.sort((left, right) => {
    if (left.year !== right.year) {
      return left.year - right.year
    }

    const difference = termRank(left.term) - termRank(right.term)

    if (difference !== 0) {
      return difference
    }

    return left.id.localeCompare(right.id)
  })

  const recentProjectSemesters = projectSemesterPool.filter((semester) => semester.year >= 2026)

  const olderProjectSemesters = projectSemesterPool.filter((semester) => semester.year <= 2025)

  const currentPool =
    recentProjectSemesters.length > 0 ? recentProjectSemesters : projectSemesterPool

  const alumniPool = olderProjectSemesters.length > 0 ? olderProjectSemesters : projectSemesterPool

  function pickSemester(pool: typeof projectSemesterPool, index: number) {
    return pool[index % pool.length]!
  }

  let studentCount = 0
  let alumniCount = 0
  let alumniMentorCount = 0
  let mentorCount = 0
  let sponsorCount = 0
  let communityCount = 0

  let studentHistoryCounter = 0
  let mentorAssignmentCounter = 0

  /* ------------------------------------------------------------------------ */
  /* 60 public profiles                                                       */
  /* ------------------------------------------------------------------------ */

  for (let globalIndex = 0; globalIndex < demoPeople.length; globalIndex++) {
    const person = demoPeople[globalIndex]!

    const paddedIndex = String(globalIndex + 1).padStart(2, '0')

    const userId = `demo-user-${paddedIndex}`

    const userEmail = `demo-${paddedIndex}@example.test`

    const categoryIndex =
      person.category === 'student'
        ? studentCount
        : person.category === 'alumni'
          ? alumniCount
          : person.category === 'alumniMentor'
            ? alumniMentorCount
            : person.category === 'mentor'
              ? mentorCount
              : person.category === 'sponsor'
                ? sponsorCount
                : communityCount

    const isEpicsStudent =
      person.category === 'student' ||
      person.category === 'alumni' ||
      person.category === 'alumniMentor'

    const isMentor = person.category === 'alumniMentor' || person.category === 'mentor'

    const contact = getContactFields(person.name, globalIndex)

    await db.insert(schema.user).values({
      id: userId,
      name: person.name,
      email: userEmail,
      emailVerified: true,
    })

    await db.insert(schema.profile).values({
      userId,

      isEpicsStudent,

      major: getMajor(person.category, categoryIndex),

      graduationYear: getGraduationYear(person.category, categoryIndex),

      contactEmail: contact.contactEmail,

      company: getCompany(person.category, categoryIndex),

      jobTitle: getJobTitle(person.category, categoryIndex),

      epicsConnection: getConnection(person.category),

      bio: getBiography(person, categoryIndex),

      linkedinUrl: contact.linkedinUrl,

      phoneNumber: contact.phoneNumber,

      discord: contact.discord,

      githubUrl: contact.githubUrl,

      websiteUrl: contact.websiteUrl,

      originalImage: null,

      directoryPublished: true,
    })

    /* ---------------------------------------------------------------------- */
    /* Student / alumni roster history                                        */
    /* ---------------------------------------------------------------------- */

    if (isEpicsStudent) {
      studentHistoryCounter++

      const rosterPersonId = `demo-roster-${paddedIndex}`

      const ssoId = `demo${String(globalIndex + 1).padStart(7, '0')}`

      const [firstName, ...lastParts] = person.name.split(' ')

      const lastName = lastParts.join(' ')

      await db.insert(schema.epicsRosterPerson).values({
        id: rosterPersonId,

        ssoId,

        firstName: firstName ?? person.name,

        lastName: lastName || 'Student',

        utdEmail: `${ssoId}@utdallas.edu`,

        epicsAccountCreatedAt:
          person.category === 'student'
            ? new Date('2026-08-24T00:00:00Z')
            : new Date('2024-08-26T00:00:00Z'),

        claimedUserId: userId,
      })

      const studentPool = person.category === 'student' ? currentPool : alumniPool

      const membershipCount = person.category === 'alumniMentor' ? 2 : globalIndex % 4 === 0 ? 2 : 1

      const usedSemesterIds = new Set<string>()

      for (let membershipIndex = 0; membershipIndex < membershipCount; membershipIndex++) {
        let semester = pickSemester(studentPool, studentHistoryCounter * 3 + membershipIndex * 7)

        let retryOffset = 0

        while (usedSemesterIds.has(semester.id) && retryOffset < studentPool.length) {
          retryOffset++

          semester = pickSemester(
            studentPool,
            studentHistoryCounter * 3 + membershipIndex * 7 + retryOffset
          )
        }

        if (usedSemesterIds.has(semester.id)) {
          continue
        }

        usedSemesterIds.add(semester.id)

        await addMembership(
          `demo-membership-${paddedIndex}-${membershipIndex + 1}`,
          rosterPersonId,
          semester.id
        )
      }
    }

    /* ---------------------------------------------------------------------- */
    /* Mentor identity + mentor history                                       */
    /* ---------------------------------------------------------------------- */

    if (isMentor) {
      mentorAssignmentCounter++

      const mentorPersonId = `demo-mentor-person-${paddedIndex}`

      const [firstName, ...lastParts] = person.name.split(' ')

      const lastName = lastParts.join(' ')

      /*
       * These demo mentor identities ARE linked to public accounts,
       * so their names are clickable.
       */
      await db.insert(schema.mentorPerson).values({
        id: mentorPersonId,

        firstName: firstName ?? person.name,

        lastName: lastName || 'Mentor',

        email: userEmail,

        claimedUserId: userId,
      })

      /*
       * Keep mentor histories intentionally small.
       *
       * Alumni mentors:
       *   2 mentor assignments
       *
       * Mentor-only profiles:
       *   1 mentor assignment
       *
       * This prevents one person such as Nina from appearing as the
       * mentor of a huge number of unrelated projects.
       */
      const assignmentCount = person.category === 'alumniMentor' ? 2 : 1

      const usedSemesterIds = new Set<string>()

      for (let assignmentIndex = 0; assignmentIndex < assignmentCount; assignmentIndex++) {
        let semester = pickSemester(
          currentPool,
          mentorAssignmentCounter * 11 + assignmentIndex * 17 + 7
        )

        let retryOffset = 0

        while (usedSemesterIds.has(semester.id) && retryOffset < currentPool.length) {
          retryOffset++

          semester = pickSemester(
            currentPool,
            mentorAssignmentCounter * 11 + assignmentIndex * 17 + 7 + retryOffset
          )
        }

        if (usedSemesterIds.has(semester.id)) {
          continue
        }

        usedSemesterIds.add(semester.id)

        await addMentorAssignment(
          `demo-mentor-assignment-${paddedIndex}-${assignmentIndex + 1}`,
          mentorPersonId,
          semester.id
        )
      }
    }

    if (person.category === 'student') {
      studentCount++
    } else if (person.category === 'alumni') {
      alumniCount++
    } else if (person.category === 'alumniMentor') {
      alumniMentorCount++
    } else if (person.category === 'mentor') {
      mentorCount++
    } else if (person.category === 'sponsor') {
      sponsorCount++
    } else {
      communityCount++
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Initial 12 unclaimed students                                            */
  /* ------------------------------------------------------------------------ */

  for (let index = 1; index <= unclaimedStudentNames.length; index++) {
    const paddedIndex = String(index).padStart(2, '0')

    const rosterPersonId = `demo-unclaimed-roster-${paddedIndex}`

    const ssoId = `unclaimed${String(index).padStart(4, '0')}`

    const name = unclaimedStudentNames[index - 1]!

    const [firstName, ...lastParts] = name.split(' ')

    const lastName = lastParts.join(' ')

    await db.insert(schema.epicsRosterPerson).values({
      id: rosterPersonId,

      ssoId,

      firstName: firstName ?? name,

      lastName: lastName || 'Student',

      utdEmail: `${ssoId}@utdallas.edu`,

      epicsAccountCreatedAt: new Date('2026-08-24T00:00:00Z'),

      claimedUserId: null,
    })

    const semester = pickSemester(currentPool, index * 5)

    await addMembership(`demo-unclaimed-membership-${paddedIndex}`, rosterPersonId, semester.id)
  }

  /* ------------------------------------------------------------------------ */
  /* Create Account test: unclaimed                                           */
  /* ------------------------------------------------------------------------ */

  const createAccountCurrentSemester = pickSemester(currentPool, 2)

  let createAccountPreviousSemester = pickSemester(projectSemesterPool, 7)

  if (
    createAccountPreviousSemester.id === createAccountCurrentSemester.id &&
    projectSemesterPool.length > 1
  ) {
    createAccountPreviousSemester = pickSemester(projectSemesterPool, 8)
  }

  await db.insert(schema.epicsRosterPerson).values({
    id: 'create-account-roster-unclaimed',

    ssoId: 'testepics001',

    firstName: 'Create',

    lastName: 'Account Test',

    utdEmail: 'create-epics-unclaimed@example.test',

    epicsAccountCreatedAt: new Date('2026-01-15T00:00:00Z'),

    claimedUserId: null,
  })

  await addMembership(
    'create-account-membership-current',
    'create-account-roster-unclaimed',
    createAccountCurrentSemester.id
  )

  if (createAccountPreviousSemester.id !== createAccountCurrentSemester.id) {
    await addMembership(
      'create-account-membership-previous',
      'create-account-roster-unclaimed',
      createAccountPreviousSemester.id
    )
  }

  /* ------------------------------------------------------------------------ */
  /* Create Account test: claimed                                             */
  /* ------------------------------------------------------------------------ */

  await db.insert(schema.user).values({
    id: 'create-account-claimed-user',

    name: 'Already Claimed Test',

    email: 'create-epics-claimed@example.test',

    emailVerified: true,
  })

  await db.insert(schema.epicsRosterPerson).values({
    id: 'create-account-roster-claimed',

    ssoId: 'testepics002',

    firstName: 'Already',

    lastName: 'Claimed',

    utdEmail: 'create-epics-claimed@utdallas.edu',

    epicsAccountCreatedAt: new Date('2026-01-15T00:00:00Z'),

    claimedUserId: 'create-account-claimed-user',
  })

  await addMembership(
    'create-account-membership-claimed',
    'create-account-roster-claimed',
    createAccountCurrentSemester.id
  )

  console.log('')
  console.log('Generated development data complete.')

  console.log(`  Public profiles: ${demoPeople.length}`)

  console.log(`  Current students: ${studentCount}`)

  console.log(`  Alumni: ${alumniCount}`)

  console.log(`  Alumni who are also mentors: ${alumniMentorCount}`)

  console.log(`  Non-student mentors: ${mentorCount}`)

  console.log(`  Total mentor profiles: ${alumniMentorCount + mentorCount}`)

  console.log(`  Sponsors: ${sponsorCount}`)

  console.log(`  Community members: ${communityCount}`)

  console.log(`  Unclaimed EPICS roster people: ${unclaimedStudentNames.length}`)

  console.log(`  Existing project semesters available: ${projectSemesterPool.length}`)
}
