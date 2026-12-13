import { eq } from 'drizzle-orm'
import { defineEventHandler, setHeader } from 'h3'

import { announcementSubscription } from '../../db/schema'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

export default defineEventHandler((event) => {
  const currentUser = requireUser(event)

  setHeader(event, 'Cache-Control', 'private, no-store')

  const row = db
    .select({
      subscribed: announcementSubscription.subscribed,
    })
    .from(announcementSubscription)
    .where(eq(announcementSubscription.userId, currentUser.id))
    .get()

  return {
    subscribed: row?.subscribed ?? true,
  }
})
