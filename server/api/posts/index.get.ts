import { defineEventHandler, setHeader } from 'h3'
import { desc, eq } from 'drizzle-orm'

import { announcements, profile, user } from '../../db/schema'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

function parsePostImages(value: string | null): string[] {
  if (!value) {
    return []
  }

  try {
    const parsed = JSON.parse(value)

    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string')
    }
  } catch {
    /*
     * Older MVP posts may contain one raw data URL.
     */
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
      id: announcements.id,
      message: announcements.message,
      image: announcements.image,
      createdAt: announcements.createdAt,

      authorId: user.id,
      authorName: user.name,
      authorImage: user.image,

      directoryPublished: profile.directoryPublished,
    })
    .from(announcements)
    .innerJoin(user, eq(announcements.createdBy, user.id))
    .leftJoin(profile, eq(profile.userId, user.id))
    .orderBy(desc(announcements.createdAt))
    .all()

  return rows.map((row) => ({
    id: row.id,

    message: row.message,

    images: parsePostImages(row.image),

    createdAt: row.createdAt,

    isOwner: row.authorId === currentUser.id,

    author: {
      id: row.authorId,

      name: row.authorName,

      image: row.authorImage,

      profileId: row.directoryPublished ? row.authorId : null,
    },
  }))
})
