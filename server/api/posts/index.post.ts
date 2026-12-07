import { fileTypeFromBuffer } from 'file-type'
import { db } from '~~/server/utils/db'
import { posts } from '~~/server/db/schema'
import { requireUser } from '~~/server/utils/session'

const MAX_IMAGE_SIZE = 2 * 1024 * 1024
const MAX_REQUEST_SIZE = MAX_IMAGE_SIZE + 64 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)
  const length = Number(getHeader(event, 'content-length'))

  if (!Number.isSafeInteger(length) || length <= 0) {
    throw createError({ statusCode: 411, statusMessage: 'A request length is required.' })
  }

  if (length > MAX_REQUEST_SIZE) {
    throw createError({ statusCode: 413, statusMessage: 'Choose a picture smaller than 2 MB.' })
  }

  const form = await readMultipartFormData(event)
  const caption = form
    ?.find((field) => field.name === 'caption')
    ?.data.toString('utf8')
    .trim()
  const image = form?.find((field) => field.name === 'image')

  if (!caption || caption.length > 500) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Enter a caption between 1 and 500 characters.',
    })
  }

  if (!image?.data.length) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a picture.' })
  }

  if (image.data.length > MAX_IMAGE_SIZE) {
    throw createError({ statusCode: 413, statusMessage: 'Choose a picture smaller than 2 MB.' })
  }

  const detected = await fileTypeFromBuffer(image.data)

  if (!detected || !ALLOWED_TYPES.includes(detected.mime)) {
    throw createError({ statusCode: 415, statusMessage: 'Use a JPG, PNG, or WebP picture.' })
  }

  const [created] = await db
    .insert(posts)
    .values({
      authorId: currentUser.id,
      caption,
      imageBase64: image.data.toString('base64'),
      imageMime: detected.mime,
    })
    .returning({ id: posts.id })

  setHeader(event, 'Cache-Control', 'no-store')
  setResponseStatus(event, 201)
  return created
})
