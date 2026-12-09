import path from 'node:path'
import { constants } from 'node:fs'
import { lstat, mkdir, open, realpath, unlink } from 'node:fs/promises'
import { createError, defineEventHandler, readMultipartFormData, setResponseStatus } from 'h3'
import { fileTypeFromBuffer } from 'file-type'
import { and, eq } from 'drizzle-orm'

import { avatarReadRoots, avatarStorageRoot } from '../../utils/avatar-storage'
import { db } from '../../utils/db'
import { profile, user } from '../../db/schema'
import { requireUser } from '../../utils/session'
import {
  AVATAR_MIME_TYPES,
  MAX_AVATAR_BYTES,
  avatarUrl,
  isAvatarStorageKey,
  originalAvatarUrl,
} from '../../../shared/profile'

type CreatedFile = {
  filePath: string
  dev: number
  ino: number
}

async function validateImage(data: Buffer): Promise<void> {
  if (!data.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Image file cannot be empty',
    })
  }

  if (data.length > MAX_AVATAR_BYTES) {
    throw createError({
      statusCode: 413,
      statusMessage: 'Image must be 5 MB or smaller',
    })
  }

  const detected = await fileTypeFromBuffer(data).catch(() => undefined)

  if (!detected || !AVATAR_MIME_TYPES.some((mime) => mime === detected.mime)) {
    throw createError({
      statusCode: 415,
      statusMessage: 'Upload a JPEG, PNG, or WebP image',
    })
  }
}

function createStorageKey(userId: string): string {
  const key = `users/${userId}/images/${crypto.randomUUID()}`

  if (!isAvatarStorageKey(key, userId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid upload destination',
    })
  }

  return key
}

async function writeStoredImage(
  storageKey: string,
  userId: string,
  data: Buffer
): Promise<CreatedFile> {
  if (!isAvatarStorageKey(storageKey, userId)) {
    throw new Error('Invalid storage key')
  }

  const configuredRoot = avatarStorageRoot()

  await mkdir(configuredRoot, {
    recursive: true,
  })

  const root = await realpath(configuredRoot)

  let directory = root

  const parts = storageKey.split('/')

  for (const part of parts.slice(0, -1)) {
    directory = path.resolve(directory, part)

    if (!directory.startsWith(root + path.sep)) {
      throw new Error('Invalid path')
    }

    await mkdir(directory).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') {
        throw error
      }
    })

    const info = await lstat(directory)

    if (!info.isDirectory() || info.isSymbolicLink() || (await realpath(directory)) !== directory) {
      throw new Error('Invalid directory')
    }
  }

  const filename = parts.at(-1)

  if (!filename) {
    throw new Error('Invalid filename')
  }

  const filePath = path.join(directory, filename)

  const handle = await open(
    filePath,
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
    0o600
  )

  try {
    const info = await handle.stat()

    await handle.writeFile(data)

    return {
      filePath,
      dev: info.dev,
      ino: info.ino,
    }
  } finally {
    await handle.close()
  }
}

async function removeCreatedFile(created: CreatedFile | undefined): Promise<void> {
  if (!created) {
    return
  }

  try {
    const directory = path.dirname(created.filePath)

    if ((await realpath(directory)) !== directory) {
      return
    }

    const info = await lstat(created.filePath)

    if (
      info.isFile() &&
      !info.isSymbolicLink() &&
      info.dev === created.dev &&
      info.ino === created.ino
    ) {
      await unlink(created.filePath)
    }
  } catch {
    // Best-effort cleanup.
  }
}

async function deleteStoredImage(storageKey: unknown, userId: string): Promise<void> {
  if (!isAvatarStorageKey(storageKey, userId)) {
    return
  }

  const roots = avatarReadRoots()

  for (const candidateRoot of roots) {
    try {
      const root = await realpath(candidateRoot)

      let candidate = root

      const parts = storageKey.split('/')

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
          throw new Error('Invalid stored image')
        }

        if ((await realpath(candidate)) !== candidate) {
          throw new Error('Invalid path')
        }
      }

      await unlink(candidate)
    } catch {
      // The file may live in another read root, may already be gone,
      // or cleanup may fail. None of those should undo a successful save.
    }
  }
}

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)

  const form = await readMultipartFormData(event).catch(() => undefined)

  if (!form?.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Upload an image',
    })
  }

  /*
   * Temporary backwards compatibility:
   *
   * file     = old cropped-avatar field
   * avatar   = new cropped-avatar field
   * original = untouched source image
   */
  const legacyParts = form.filter((part) => part.name === 'file')

  const avatarParts = form.filter((part) => part.name === 'avatar')

  const originalParts = form.filter((part) => part.name === 'original')

  const unexpectedParts = form.filter(
    (part) => part.name !== 'file' && part.name !== 'avatar' && part.name !== 'original'
  )

  if (unexpectedParts.length > 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Unexpected upload field',
    })
  }

  if (legacyParts.length > 1 || avatarParts.length > 1 || originalParts.length > 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Upload each image only once',
    })
  }

  if (legacyParts.length && avatarParts.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Use either file or avatar, not both',
    })
  }

  const avatarPart = avatarParts[0] ?? legacyParts[0]
  const originalPart = originalParts[0]

  if (!avatarPart?.data.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'A cropped avatar is required',
    })
  }

  await validateImage(avatarPart.data)

  if (originalPart) {
    await validateImage(originalPart.data)
  }

  const existing = (() => {
    try {
      return db
        .select({
          image: user.image,
          originalImage: profile.originalImage,
        })
        .from(user)
        .leftJoin(profile, eq(profile.userId, user.id))
        .where(eq(user.id, currentUser.id))
        .get()
    } catch {
      throw createError({
        statusCode: 500,
        statusMessage: 'Unable to load existing profile images',
      })
    }
  })()

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'User not found',
    })
  }

  const newAvatarKey = createStorageKey(currentUser.id)

  const newOriginalKey = originalPart ? createStorageKey(currentUser.id) : undefined

  let createdAvatar: CreatedFile | undefined
  let createdOriginal: CreatedFile | undefined

  try {
    createdAvatar = await writeStoredImage(newAvatarKey, currentUser.id, avatarPart.data)

    if (originalPart && newOriginalKey) {
      createdOriginal = await writeStoredImage(newOriginalKey, currentUser.id, originalPart.data)
    }

    db.transaction((transaction) => {
      const now = new Date()

      const updatedUser = transaction
        .update(user)
        .set({
          image: newAvatarKey,
          updatedAt: now,
        })
        .where(eq(user.id, currentUser.id))
        .returning({
          id: user.id,
        })
        .get()

      if (!updatedUser) {
        throw new Error('User no longer exists')
      }

      /*
       * Only replace the stored original when the frontend actually
       * sends a brand-new original photo.
       *
       * Re-cropping an existing image sends only "avatar", so the
       * original remains untouched.
       */
      if (newOriginalKey) {
        const updatedProfile = transaction
          .update(profile)
          .set({
            originalImage: newOriginalKey,
            updatedAt: now,
          })
          .where(and(eq(profile.userId, currentUser.id)))
          .returning({
            userId: profile.userId,
          })
          .get()

        if (!updatedProfile) {
          throw new Error('Profile no longer exists')
        }
      }
    })
  } catch {
    await Promise.all([removeCreatedFile(createdAvatar), removeCreatedFile(createdOriginal)])

    throw createError({
      statusCode: 500,
      statusMessage: 'Unable to save profile images',
    })
  }

  /*
   * Database now points at the new files.
   * Only after that succeeds do we remove old files.
   */
  const oldAvatarKey = existing.image
  const oldOriginalKey = existing.originalImage

  const cleanup: Promise<void>[] = []

  if (oldAvatarKey && oldAvatarKey !== newAvatarKey && oldAvatarKey !== newOriginalKey) {
    cleanup.push(deleteStoredImage(oldAvatarKey, currentUser.id))
  }

  /*
   * Delete the old original only when a NEW original was supplied.
   *
   * If this is just a re-crop, the old original is deliberately kept.
   */
  if (
    newOriginalKey &&
    oldOriginalKey &&
    oldOriginalKey !== newOriginalKey &&
    oldOriginalKey !== newAvatarKey
  ) {
    cleanup.push(deleteStoredImage(oldOriginalKey, currentUser.id))
  }

  await Promise.all(cleanup)

  const activeOriginalKey = newOriginalKey ?? existing.originalImage

  setResponseStatus(event, 201)

  return {
    message: originalPart
      ? 'Added original profile picture and cropped avatar.'
      : 'Updated cropped profile picture.',

    imageUrl: avatarUrl(currentUser.id, newAvatarKey),

    originalImageUrl: originalAvatarUrl(currentUser.id, activeOriginalKey),
  }
})
