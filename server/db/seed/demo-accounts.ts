import 'dotenv/config'

import path from 'node:path'
import { eq } from 'drizzle-orm'

import { db } from '../../utils/db'

import { DEMO_ACCOUNTS, demoAccountsEnabled } from '../../utils/demo-auth'

import { user, profile, projectSemester, epicsRosterPerson, epicsRosterMembership } from '../schema'

export function seedDemoAccounts() {
  if (!demoAccountsEnabled()) {
    throw new Error('Demo accounts require development mode and ENABLE_DEMO_ACCOUNTS=true.')
  }

  const databasePath = process.env.DATABASE_URL?.replace(/^file:/, '')

  if (!databasePath || path.basename(databasePath) !== 'dev.db') {
    throw new Error('Demo accounts can only be created in a dev.db database.')
  }

  db.transaction((tx) => {
    for (const demo of DEMO_ACCOUNTS) {
      const existing = tx.select().from(user).where(eq(user.email, demo.email)).get()

      if (existing && existing.id !== demo.id) {
        throw new Error(`Demo email already belongs to another account: ${demo.email}`)
      }

      if (!existing) {
        tx.insert(user)
          .values({
            id: demo.id,
            name: demo.name,
            email: demo.email,
            emailVerified: true,
            role: demo.role,
          })
          .run()
      }

      const existingProfile = tx.select().from(profile).where(eq(profile.userId, demo.id)).get()

      if (!existingProfile) {
        const isStudent = demo.id === 'local-demo-student'

        const isSponsor = demo.id === 'local-demo-sponsor'

        tx.insert(profile)
          .values({
            userId: demo.id,

            isEpicsStudent: isStudent,

            major: isStudent ? 'Software Engineering' : null,

            graduationYear: isStudent ? new Date().getFullYear() + 1 : null,

            epicsConnection: isStudent ? 'Student' : isSponsor ? 'Sponsor' : 'Community Member',

            company: isSponsor ? 'Demo Organization' : null,

            jobTitle: isSponsor ? 'Community Sponsor' : null,

            bio: isStudent
              ? 'Development demo student account.'
              : isSponsor
                ? 'Development demo sponsor account.'
                : 'Development demo administrator account.',

            directoryPublished: true,
          })
          .run()
      }

      if (demo.id === 'local-demo-student') {
        let rosterPerson = tx
          .select()
          .from(epicsRosterPerson)
          .where(eq(epicsRosterPerson.ssoId, 'localdemostudent'))
          .get()

        if (rosterPerson && rosterPerson.claimedUserId !== demo.id) {
          throw new Error('Demo student roster identity conflict.')
        }

        if (!rosterPerson) {
          rosterPerson = tx
            .insert(epicsRosterPerson)
            .values({
              id: 'local-demo-roster-student',

              ssoId: 'localdemostudent',

              firstName: 'Demo',
              lastName: 'Student',

              utdEmail: 'student@utdallas.example',

              claimedUserId: demo.id,

              epicsAccountCreatedAt: new Date(),
            })
            .returning()
            .get()
        }

        const semesters = tx
          .select()
          .from(projectSemester)
          .all()
          .sort((a, b) => b.year - a.year)

        for (const semester of semesters.slice(0, 2)) {
          tx.insert(epicsRosterMembership)
            .values({
              rosterPersonId: rosterPerson.id,
              projectSemesterId: semester.id,
            })
            .onConflictDoNothing()
            .run()
        }
      }
    }
  })

  console.log('\nDemo accounts are ready.')

  console.table(
    DEMO_ACCOUNTS.map((account) => ({
      email: account.email,
      role: account.role,
      code: account.code,
    }))
  )
}
