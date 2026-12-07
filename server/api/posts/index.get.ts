import { desc, eq } from 'drizzle-orm'
import { db } from '~~/server/utils/db'
import { posts, user } from '~~/server/db/schema'
import { requireUser } from '~~/server/utils/session'

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)
  setHeader(event, 'Cache-Control', 'no-store')

  const rows = await db
    .select({
      id: posts.id,
      authorId: posts.authorId,
      caption: posts.caption,
      createdAt: posts.createdAt,
      authorName: user.name,
    })
    .from(posts)
    .innerJoin(user, eq(posts.authorId, user.id))
    .orderBy(desc(posts.createdAt), desc(posts.id))
    .limit(50)

  return rows.map(({ authorId, ...post }) => ({
    ...post,
    canDelete: authorId === currentUser.id,
    createdAt: post.createdAt.toISOString(),
    imageUrl: `/api/posts/${post.id}/image`,
  }))
})
