// Create API to get and display notifications for the user

import { db } from '../../utils/db'
import { announcements } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const announcementList = await db
    .select({
      id: announcements.id,
      createdBy: announcements.createdBy,
      message: announcements.message,
      createdAt: announcements.createdAt,
      updatedAt: announcements.updatedAt,
      image: announcements.image,
    })
    .from(announcements)

  console.log(event)

  return announcementList
})
