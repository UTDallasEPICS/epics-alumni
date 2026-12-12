import { eq } from 'drizzle-orm'
import { createError, type H3Event } from 'h3'

import { db } from './db'
import { requireUser } from './session'
import { user } from '../db/schema'

export function getUserRole(userId: string): 'user' | 'admin' {
  const account = db
    .select({
      role: user.role,
    })
    .from(user)
    .where(eq(user.id, userId))
    .get()

  return account?.role === 'admin' ? 'admin' : 'user'
}

export function requireAdmin(event: H3Event) {
  const currentUser = requireUser(event)

  const role = getUserRole(currentUser.id)

  if (role !== 'admin') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Administrator access required.',
    })
  }

  return currentUser
}
