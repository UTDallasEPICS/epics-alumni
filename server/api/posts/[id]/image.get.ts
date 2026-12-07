import { eq } from 'drizzle-orm'
import { db } from '~~/server/utils/db'
import { posts } from '~~/server/db/schema'
import { requireUser } from '~~/server/utils/session'

export default defineEventHandler(async (event) => {
  requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing post ID.' })
  }

  const [post] = await db
    .select({
      imageBase64: posts.imageBase64,
      imageMime: posts.imageMime,
    })
    .from(posts)
    .where(eq(posts.id, id))
    .limit(1)

  if (!post) {
    throw createError({ statusCode: 404, statusMessage: 'Picture not found.' })
  }

  setHeader(event, 'Content-Type', post.imageMime)
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  setHeader(event, 'Cache-Control', 'private, no-store')
  return Buffer.from(post.imageBase64, 'base64')
})
