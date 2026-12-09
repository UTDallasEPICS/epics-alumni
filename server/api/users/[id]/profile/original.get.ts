import { constants } from 'node:fs'
import { lstat, open, realpath } from 'node:fs/promises'
import path from 'node:path'
import { createError, defineEventHandler, getRouterParam, isError, sendStream, setHeader } from 'h3'
import { fileTypeFromBuffer } from 'file-type'
import { eq } from 'drizzle-orm'

import { db } from '../../../../utils/db'
import { profile } from '../../../../db/schema'
import { avatarReadRoots } from '../../../../utils/avatar-storage'
import { requireUser } from '../../../../utils/session'
import { AVATAR_MIME_TYPES, isAvatarStorageKey } from '../../../../../shared/profile'

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)
  const userId = getRouterParam(event, 'id')

  if (!userId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing userId',
    })
  }

  /*
   * The original photo is private.
   * Only the owner may retrieve it for editing.
   */
  if (currentUser.id !== userId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Original profile image is private',
    })
  }

  let image: string | null | undefined

  try {
    image = db
      .select({
        originalImage: profile.originalImage,
      })
      .from(profile)
      .where(eq(profile.userId, userId))
      .get()?.originalImage
  } catch {
    throw createError({
      statusCode: 500,
      statusMessage: 'Unable to load original profile image',
    })
  }

  if (!isAvatarStorageKey(image, userId)) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Original profile image not found',
    })
  }

  const handle = await (async () => {
    try {
      const roots = avatarReadRoots()

      const selectedRoot = await (async () => {
        for (const candidateRoot of roots) {
          const exists = await lstat(path.join(candidateRoot, image)).then(
            () => true,
            () => false
          )

          if (exists) {
            return candidateRoot
          }
        }

        throw new Error('Missing original profile image')
      })()

      const root = await realpath(selectedRoot)

      let candidate = root
      const parts = image.split('/')

      for (const [index, part] of parts.entries()) {
        candidate = path.resolve(candidate, part)

        if (!candidate.startsWith(root + path.sep)) {
          throw new Error('Invalid path')
        }

        const info = await lstat(candidate)

        if (
          info.isSymbolicLink() ||
          (index < parts.length - 1 ? !info.isDirectory() : !info.isFile())
        ) {
          throw new Error('Invalid file')
        }

        if ((await realpath(candidate)) !== candidate) {
          throw new Error('Invalid path')
        }
      }

      return await open(candidate, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    } catch {
      throw createError({
        statusCode: 404,
        statusMessage: 'Original profile image not found',
      })
    }
  })()

  let streaming = false

  try {
    const info = await handle.stat()

    if (!info.isFile()) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Original profile image not found',
      })
    }

    const header = Buffer.alloc(Math.min(info.size, 4100))

    await handle.read(header, 0, header.length, 0)

    const detected = await fileTypeFromBuffer(header).catch(() => undefined)

    if (!detected || !AVATAR_MIME_TYPES.some((mime) => mime === detected.mime)) {
      throw createError({
        statusCode: 415,
        statusMessage: 'Unsupported profile image',
      })
    }

    setHeader(event, 'Content-Type', detected.mime)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    setHeader(event, 'Cache-Control', 'private, no-store')

    const stream = handle.createReadStream({
      start: 0,
      autoClose: true,
    })

    streaming = true

    const onResponseClose = () => {
      if (!stream.readableEnded && !stream.destroyed) {
        stream.destroy(new Error('Response closed'))
      }
    }

    if (event.node.res.socket) {
      event.node.res.once('close', onResponseClose)

      stream.once('close', () => {
        event.node.res.off('close', onResponseClose)
      })
    }

    try {
      return await sendStream(event, stream)
    } catch {
      stream.destroy()

      throw createError({
        statusCode: 500,
        statusMessage: 'Unable to read original profile image',
      })
    }
  } catch (error) {
    if (isError(error)) {
      throw error
    }

    throw createError({
      statusCode: 404,
      statusMessage: 'Original profile image not found',
    })
  } finally {
    if (!streaming) {
      await handle.close().catch(() => {})
    }
  }
})
