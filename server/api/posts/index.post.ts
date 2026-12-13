import { createError, defineEventHandler, readBody } from 'h3'

import { announcements, announcementSubscription, notification, user } from '../../db/schema'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/session'

interface CreatePostBody {
  message?: string
  images?: string[]
  notifyCommunity?: boolean
}

const MAX_MESSAGE_LENGTH = 5000

const MAX_IMAGES = 4

const MAX_SINGLE_IMAGE_DATA_URL_LENGTH = 4_500_000

function isSupportedImageDataUrl(value: string) {
  return /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(value)
}

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)

  const body = await readBody<CreatePostBody>(event)

  const message = typeof body?.message === 'string' ? body.message.trim() : ''

  const images = Array.isArray(body?.images)
    ? body.images.filter((image): image is string => typeof image === 'string' && image.length > 0)
    : []

  const notifyCommunity = body?.notifyCommunity === true

  if (!message && images.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'A post must contain a caption or at least one image.',
    })
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    throw createError({
      statusCode: 400,
      statusMessage: `Post captions cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
    })
  }

  if (images.length > MAX_IMAGES) {
    throw createError({
      statusCode: 400,
      statusMessage: `A post can contain at most ${MAX_IMAGES} images.`,
    })
  }

  for (const image of images) {
    if (!isSupportedImageDataUrl(image)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'One of the selected images has an unsupported format.',
      })
    }

    if (image.length > MAX_SINGLE_IMAGE_DATA_URL_LENGTH) {
      throw createError({
        statusCode: 400,
        statusMessage: 'One of the selected images is too large.',
      })
    }
  }

  const now = new Date()

  const created = db
    .insert(announcements)
    .values({
      createdBy: currentUser.id,
      message,
      image: images.length > 0 ? JSON.stringify(images) : null,
      createdAt: now,
      updatedAt: now,
    })
    .returning({
      id: announcements.id,
    })
    .get()

  let notifiedUsers = 0

  if (notifyCommunity) {
    const users = db
      .select({
        id: user.id,
      })
      .from(user)
      .all()

    const subscriptionRows = db
      .select({
        userId: announcementSubscription.userId,
        subscribed: announcementSubscription.subscribed,
      })
      .from(announcementSubscription)
      .all()

    const subscriptionByUser = new Map(subscriptionRows.map((row) => [row.userId, row.subscribed]))

    /*
     * No subscription row means subscribed by default.
     *
     * For the MVP we also notify the sender. That makes the full
     * announcement flow easy to demonstrate with one signed-in account.
     * Future versions can exclude the sender if desired.
     */
    const recipients = users
      .filter((candidate) => subscriptionByUser.get(candidate.id) !== false)
      .map((candidate) => ({
        recipientUserId: candidate.id,
        announcementId: created.id,
        seenAt: null,
        createdAt: now,
      }))

    if (recipients.length > 0) {
      db.insert(notification).values(recipients).run()

      notifiedUsers = recipients.length
    }
  }

  return {
    id: created.id,
    notificationSent: notifyCommunity,
    notifiedUsers,
  }
})
