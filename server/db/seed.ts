import 'dotenv/config'

import { sqlite } from './seed/context'

import { seedDevelopmentProjects } from './seed/projects'
import { seedPeopleData } from './seed/people'
import { enrichMockProjects } from './seed/project-enrichment'
import { seedCommunityData } from './seed/community'

async function main() {
  try {
    /*
     * 1. Ensure the original teammate
     *    project dataset exists.
     */
    await seedDevelopmentProjects()

    /*
     * 2. Recreate our 60 People profiles,
     *    claimed roster records, initial
     *    project history, mentors,
     *    sponsors, etc.
     */
    await seedPeopleData()

    /*
     * 3. Add demo community posts /
     *    announcements attached to
     *    existing seeded users.
     */
    await seedCommunityData()

    /*
     * 4. Normalize/enrich the same
     *    existing mock project dataset:
     *
     *    - New / Continuing only
     *    - organizations
     *    - semester goals
     *    - skills
     *    - 4+ students
     *    - claimed + unclaimed
     *    - mentors
     *    - validation
     */
    await enrichMockProjects()

    console.log('')
    console.log('Development database seed complete.')

    console.log('')
    console.log('Expected People page order:')

    console.log('  1. Alumni')
    console.log('  2. Current Students')
    console.log('  3. Mentors')
    console.log('  4. Sponsors')
    console.log('  5. Other Community')

    console.log('')
    console.log('Create Account test UTD IDs:')

    console.log('  testepics001 -> unclaimed, two project semesters')
    console.log('  testepics002 -> already claimed')
    console.log('  doesnotexist -> not found')
  } finally {
    sqlite.close()
  }
}

main().catch((error) => {
  console.error('Seed failed:', error)

  process.exitCode = 1
})
