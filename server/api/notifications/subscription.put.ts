import { createError, defineEventHandler, readBody } from 'h3'

import { announcementSubscription } from '../../db/schema'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

interface SubscriptionBody {
  subscribed?: boolean
}

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)

  const body = await readBody<SubscriptionBody>(event)

  if (typeof body?.subscribed !== 'boolean') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Subscription preference must be true or false.',
    })
  }

  const now = new Date()

  db.insert(announcementSubscription)
    .values({
      userId: currentUser.id,
      subscribed: body.subscribed,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: announcementSubscription.userId,
      set: {
        subscribed: body.subscribed,
        updatedAt: now,
      },
    })
    .run()

  return {
    subscribed: body.subscribed,
  }
})
