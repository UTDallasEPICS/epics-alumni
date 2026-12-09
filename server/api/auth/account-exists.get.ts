import { db } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const rawEmail = typeof query.email === 'string' ? query.email : ''
  const email = rawEmail.trim().toLowerCase()

  if (!email) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Email is required.',
    })
  }

  const existingUser = await db.query.user.findFirst({
    where: (user, { eq }) => eq(user.email, email),
    columns: {
      id: true,
    },
  })

  return {
    exists: Boolean(existingUser),
  }
})
