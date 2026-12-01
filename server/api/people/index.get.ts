// Returns 15 people per request for infinite-scroll list.
// supports search and profile type filtering.
// sorts by grad year, name, and ID for pagination.

import { db } from '../../utils/db'
import { person } from '../../db/schema'
import { asc, desc, eq, or, like, and } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)

  const skipValue = Number(query.skip)
  const skip = Number.isFinite(skipValue) ? Math.max(0, Math.floor(skipValue)) : 0

  const pageSize = 15

  const search = typeof query.search === 'string' ? query.search.trim() : ''

  const profileType =
    query.profileType === 'Alumni' || query.profileType === 'Student' ? query.profileType : ''

  return await db
    .select({
      id: person.id,
      name: person.name,
      profileType: person.profileType,
      graduationYear: person.graduationYear,
      description: person.description,
      photoUrl: person.photoUrl,
    })
    .from(person)
    .where(
      and(
        profileType ? eq(person.profileType, profileType) : undefined,
        search
          ? or(
              like(person.name, `%${search}%`),
              like(person.description, `%${search}%`),
              like(person.profileType, `%${search}%`)
            )
          : undefined
      )
    )
    .orderBy(desc(person.graduationYear), asc(person.name), asc(person.id))
    .limit(pageSize)
    .offset(skip)
})
