import { createError, defineEventHandler, getRouterParam } from 'h3'
import { eq } from 'drizzle-orm'

import { announcements } from '../../db/schema'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

export default defineEventHandler((event) => {
  const currentUser = requireUser(event)

  const postId = getRouterParam(event, 'id')

  if (!postId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Post ID is required.',
    })
  }

  const post = db
    .select({
      id: announcements.id,
      createdBy: announcements.createdBy,
    })
    .from(announcements)
    .where(eq(announcements.id, postId))
    .get()

  if (!post) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Post not found.',
    })
  }

  if (post.createdBy !== currentUser.id) {
    throw createError({
      statusCode: 403,
      statusMessage: 'You can only delete your own posts.',
    })
  }

  db.delete(announcements).where(eq(announcements.id, postId)).run()

  return {
    success: true,
  }
})
