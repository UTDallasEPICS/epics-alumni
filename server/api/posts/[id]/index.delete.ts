import { and, eq } from 'drizzle-orm'
import { db } from '~~/server/utils/db'
import { posts } from '~~/server/db/schema'
import { requireUser } from '~~/server/utils/session'

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing post ID.' })
  }

  const [deleted] = await db
    .delete(posts)
    .where(and(eq(posts.id, id), eq(posts.authorId, currentUser.id)))
    .returning({ id: posts.id })

  if (!deleted) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found or you do not own it.' })
  }

  setHeader(event, 'Cache-Control', 'no-store')
  return { id: deleted.id }
})
