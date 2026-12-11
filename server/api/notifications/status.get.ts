import { and, eq, isNull } from 'drizzle-orm'
import { defineEventHandler, setHeader } from 'h3'

import { notification } from '../../db/schema'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

export default defineEventHandler((event) => {
  const currentUser = requireUser(event)

  setHeader(event, 'Cache-Control', 'private, no-store')

  const unseen = db
    .select({
      id: notification.id,
    })
    .from(notification)
    .where(and(eq(notification.recipientUserId, currentUser.id), isNull(notification.seenAt)))
    .all()

  return {
    hasUnseen: unseen.length > 0,
    unseenCount: unseen.length,
  }
})
