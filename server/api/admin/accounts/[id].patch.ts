import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/admin'
import { user } from '../../../db/schema'

const roleSchema = z
  .object({
    role: z.enum(['user', 'admin']),
  })
  .strict()

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event)

  const origin = getHeader(event, 'origin')

  if (
    !origin ||
    origin !== getRequestURL(event).origin ||
    getHeader(event, 'sec-fetch-site') === 'cross-site'
  ) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Cross-origin request rejected.',
    })
  }

  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  const targetId = getRouterParam(event, 'id')

  if (!targetId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Account ID is required.',
    })
  }

  const parsed = roleSchema.safeParse(await readBody(event))

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid account role.',
    })
  }

  const newRole = parsed.data.role

  return db.transaction((tx) => {
    const actor = tx.select().from(user).where(eq(user.id, admin.id)).get()

    if (actor?.role !== 'admin') {
      throw createError({
        statusCode: 403,
        statusMessage: 'Administrator access required.',
      })
    }

    const target = tx.select().from(user).where(eq(user.id, targetId)).get()

    if (!target) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Account not found.',
      })
    }

    if (target.id === admin.id || target.id.startsWith('local-demo-')) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Your own role and built-in demo roles cannot be changed here.',
      })
    }

    if (newRole === 'admin' && !target.emailVerified) {
      throw createError({
        statusCode: 400,
        statusMessage: 'The account must have a verified email.',
      })
    }

    if (target.role === 'admin' && newRole === 'user') {
      const administrators = tx.select().from(user).where(eq(user.role, 'admin')).all()

      if (administrators.length <= 1) {
        throw createError({
          statusCode: 400,
          statusMessage: 'The last administrator cannot be removed.',
        })
      }
    }

    if (target.role === newRole) {
      return {
        success: true,
        role: newRole,
      }
    }

    tx.update(user)
      .set({
        role: newRole,
        updatedAt: new Date(),
      })
      .where(eq(user.id, target.id))
      .run()

    console.info('[ADMIN_ROLE_CHANGE]', {
      actorId: admin.id,
      targetId: target.id,
      previousRole: target.role,
      newRole,
      changedAt: new Date().toISOString(),
    })

    return {
      success: true,
      role: newRole,
    }
  })
})
