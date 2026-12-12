import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import Database from 'better-sqlite3'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import * as schema from '../schema'
import { executeImport } from './import'

async function main() {
  const projectPath = process.argv[2]
  const studentPath = process.argv[3]
  const alternateProjectPath = process.argv[4]

  if (!projectPath || !studentPath) {
    throw new Error(
      'Usage: test-import.ts <projects-file> <students-file> [alternate-projects-file]'
    )
  }

  /*
   * Completely isolated database.
   *
   * This does not use .env or connect to our
   * existing application database.
   */
  const sqlite = new Database(':memory:')

  sqlite.pragma('foreign_keys = ON')

  const database = drizzle(sqlite, {
    schema,
  })

  try {
    migrate(database, {
      migrationsFolder: 'drizzle',
    })

    const projectBuffer = fs.readFileSync(projectPath)
    const studentBuffer = fs.readFileSync(studentPath)

    const options = {
      acceptWarnings: true,
    }

    function getCounts() {
      return {
        projects: database.select().from(schema.project).all().length,

        projectSemesters: database.select().from(schema.projectSemester).all().length,

        rosterPeople: database.select().from(schema.epicsRosterPerson).all().length,

        rosterMemberships: database.select().from(schema.epicsRosterMembership).all().length,

        mentorPeople: database.select().from(schema.mentorPerson).all().length,

        mentorAssignments: database.select().from(schema.projectMentorAssignment).all().length,
      }
    }

    /*
     * TEST 1:
     * First import into an empty database.
     */
    console.log('\n========== FIRST IMPORT ==========\n')

    const firstImport = await executeImport(
      database,
      projectBuffer,
      path.basename(projectPath),
      studentBuffer,
      path.basename(studentPath),
      options
    )

    assert.equal(firstImport.success, true)

    console.table({
      projects: firstImport.projects,
      projectSemesters: firstImport.projectSemesters,
      rosterPeople: firstImport.rosterPeople,
      rosterMemberships: firstImport.rosterMemberships,
      mentorPeople: firstImport.mentorPeople,
      mentorAssignments: firstImport.mentorAssignments,
    })

    const firstCounts = getCounts()

    console.log('\nDatabase record counts:')
    console.table(firstCounts)

    assert.equal(firstCounts.projects, 30)
    assert.equal(firstCounts.projectSemesters, 30)
    assert.equal(firstCounts.rosterPeople, 155)
    assert.equal(firstCounts.rosterMemberships, 155)
    assert.equal(firstCounts.mentorAssignments, 41)
    assert.equal(firstImport.skippedAssignments, 142)

    console.log('PASS: First import')

    /*
     * TEST 2:
     * Import the exact same files again.
     */
    console.log('\n========== REPEATED IMPORT ==========\n')

    const secondImport = await executeImport(
      database,
      projectBuffer,
      path.basename(projectPath),
      studentBuffer,
      path.basename(studentPath),
      options
    )

    console.table({
      projects: secondImport.projects,
      projectSemesters: secondImport.projectSemesters,
      rosterPeople: secondImport.rosterPeople,
      rosterMemberships: secondImport.rosterMemberships,
      mentorPeople: secondImport.mentorPeople,
      mentorAssignments: secondImport.mentorAssignments,
    })

    assert.deepEqual(getCounts(), firstCounts)

    for (const counts of [
      secondImport.projects,
      secondImport.projectSemesters,
      secondImport.rosterPeople,
      secondImport.rosterMemberships,
      secondImport.mentorPeople,
      secondImport.mentorAssignments,
    ]) {
      assert.equal(counts.created, 0)
      assert.equal(counts.updated, 0)
    }

    console.log('PASS: No duplicate records')

    /*
     * TEST 3:
     * Import using the alternate project file format.
     */
    if (alternateProjectPath) {
      console.log('\n========== ALTERNATE FORMAT ==========\n')

      const alternateImport = await executeImport(
        database,
        fs.readFileSync(alternateProjectPath),
        path.basename(alternateProjectPath),
        studentBuffer,
        path.basename(studentPath),
        options
      )

      assert.equal(alternateImport.success, true)
      assert.deepEqual(getCounts(), firstCounts)

      for (const counts of [
        alternateImport.projects,
        alternateImport.projectSemesters,
        alternateImport.rosterPeople,
        alternateImport.rosterMemberships,
        alternateImport.mentorPeople,
        alternateImport.mentorAssignments,
      ]) {
        assert.equal(counts.created, 0)
        assert.equal(counts.updated, 0)
      }

      console.log('PASS: Excel and CSV are interchangeable')
    }

    /*
     * TEST 4:
     * Verify claimed student accounts are preserved.
     */
    console.log('\n========== ACCOUNT PRESERVATION ==========\n')

    const rosterPerson = database.select().from(schema.epicsRosterPerson).get()

    assert.ok(rosterPerson)

    const testUser = database
      .insert(schema.user)
      .values({
        name: 'Import Test User',
        email: rosterPerson.utdEmail,
        emailVerified: true,
      })
      .returning()
      .get()

    database
      .update(schema.epicsRosterPerson)
      .set({
        claimedUserId: testUser.id,
      })
      .where(eq(schema.epicsRosterPerson.id, rosterPerson.id))
      .run()

    await executeImport(
      database,
      projectBuffer,
      path.basename(projectPath),
      studentBuffer,
      path.basename(studentPath),
      options
    )

    const preservedPerson = database
      .select()
      .from(schema.epicsRosterPerson)
      .where(eq(schema.epicsRosterPerson.id, rosterPerson.id))
      .get()

    assert.equal(preservedPerson?.claimedUserId, testUser.id)

    assert.deepEqual(getCounts(), firstCounts)

    console.log('PASS: Existing claimed account preserved')

    /*
     * TEST 5:
     * Verify a failed import rolls back database writes.
     */
    console.log('\n========== TRANSACTION ROLLBACK ==========\n')

    const semester = database.select().from(schema.projectSemester).get()

    assert.ok(semester)

    const originalEmail = rosterPerson.utdEmail

    database
      .update(schema.projectSemester)
      .set({
        description: 'Rollback verification placeholder',
      })
      .where(eq(schema.projectSemester.id, semester.id))
      .run()

    database
      .update(schema.epicsRosterPerson)
      .set({
        utdEmail: 'rollback-test@utdallas.edu',
      })
      .where(eq(schema.epicsRosterPerson.id, rosterPerson.id))
      .run()

    database
      .insert(schema.epicsRosterPerson)
      .values({
        ssoId: 'rollback-conflict-test',
        firstName: 'Rollback',
        lastName: 'Test',
        utdEmail: originalEmail,
      })
      .run()

    const countsBeforeFailure = getCounts()

    await assert.rejects(
      () =>
        executeImport(
          database,
          projectBuffer,
          path.basename(projectPath),
          studentBuffer,
          path.basename(studentPath),
          options
        ),
      /Email belongs to another roster identity/
    )

    const rolledBackSemester = database
      .select()
      .from(schema.projectSemester)
      .where(eq(schema.projectSemester.id, semester.id))
      .get()

    assert.equal(rolledBackSemester?.description, 'Rollback verification placeholder')

    assert.deepEqual(getCounts(), countsBeforeFailure)

    console.log('PASS: Failed import rolled back')

    /*
     * TEST 6:
     * Verify database relationships.
     */
    console.log('\n========== FOREIGN KEY CHECK ==========\n')

    const foreignKeyErrors = sqlite.pragma('foreign_key_check')

    assert.deepEqual(foreignKeyErrors, [])

    console.log('PASS: No broken database relationships')

    console.log('\n========================================')
    console.log('ALL EXECUTED IMPORT TESTS PASSED')
    console.log('No application database was modified.')
    console.log('========================================\n')
  } finally {
    sqlite.close()
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
