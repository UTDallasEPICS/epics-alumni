import { desc, eq } from 'drizzle-orm'
import { defineEventHandler, setHeader } from 'h3'

import { announcements, notification, user } from '../../db/schema'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

function parseImages(value: string | null): string[] {
  if (!value) {
    return []
  }

  try {
    const parsed = JSON.parse(value)

    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string')
    }
  } catch {
    // Older posts may contain one raw data URL.
  }

  if (value.startsWith('data:image/')) {
    return [value]
  }

  return []
}

export default defineEventHandler((event) => {
  const currentUser = requireUser(event)

  setHeader(event, 'Cache-Control', 'private, no-store')

  const rows = db
    .select({
      id: notification.id,
      postId: announcements.id,
      message: announcements.message,
      image: announcements.image,
      createdAt: notification.createdAt,
      seenAt: notification.seenAt,

      authorId: user.id,
      authorName: user.name,
      authorImage: user.image,
    })
    .from(notification)
    .innerJoin(announcements, eq(notification.announcementId, announcements.id))
    .innerJoin(user, eq(announcements.createdBy, user.id))
    .where(eq(notification.recipientUserId, currentUser.id))
    .orderBy(desc(notification.createdAt))
    .all()

  return rows.map((row) => ({
    id: row.id,
    postId: row.postId,
    message: row.message,
    createdAt: row.createdAt,
    seenAt: row.seenAt,
    images: parseImages(row.image),

    author: {
      id: row.authorId,
      name: row.authorName,
      image: row.authorImage,
    },
  }))
})
