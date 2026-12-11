import { and, eq, isNull } from 'drizzle-orm'
import { defineEventHandler } from 'h3'

import { notification } from '../../db/schema'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

export default defineEventHandler((event) => {
  const currentUser = requireUser(event)

  db.update(notification)
    .set({
      seenAt: new Date(),
    })
    .where(and(eq(notification.recipientUserId, currentUser.id), isNull(notification.seenAt)))
    .run()

  return {
    success: true,
  }
})
