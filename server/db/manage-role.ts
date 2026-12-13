import 'dotenv/config'

import { eq } from 'drizzle-orm'

import { db } from '../utils/db'
import { user } from './schema'

function main() {
  const email = process.argv[2]?.trim().toLowerCase()

  const role = process.argv[3]

  if (!email || (role !== 'user' && role !== 'admin')) {
    throw new Error('Usage: pnpm exec tsx server/db/manage-role.ts <email> <user|admin>')
  }

  const account = db.select().from(user).where(eq(user.email, email)).get()

  if (!account) {
    throw new Error('No existing account was found with that email.')
  }

  if (role === 'admin' && !account.emailVerified) {
    throw new Error('The account must have a verified email before becoming an administrator.')
  }

  if (account.role === role) {
    console.log(`${account.email} already has the ${role} role.`)

    return
  }

  db.update(user)
    .set({
      role,
      updatedAt: new Date(),
    })
    .where(eq(user.id, account.id))
    .run()

  console.log('\nRole updated successfully.')

  console.table({
    name: account.name,
    email: account.email,
    previousRole: account.role,
    newRole: role,
  })
}

try {
  main()
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : 'Unable to update account role.')

  process.exitCode = 1
}
