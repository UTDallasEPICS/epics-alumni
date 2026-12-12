import { asc } from 'drizzle-orm'

import { requireAdmin } from '../../../utils/admin'
import { db } from '../../../utils/db'
import { user } from '../../../db/schema'

export default defineEventHandler((event) => {
  const admin = requireAdmin(event)

  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  const accounts = db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
    })
    .from(user)
    .orderBy(asc(user.name))
    .all()

  return {
    currentUserId: admin.id,
    accounts,
  }
})
