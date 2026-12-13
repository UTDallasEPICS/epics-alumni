import path from 'node:path'
import { lstat, realpath, unlink } from 'node:fs/promises'
import { createError, defineEventHandler } from 'h3'
import { eq } from 'drizzle-orm'

import { db } from '../../utils/db'
import { avatarReadRoots } from '../../utils/avatar-storage'
import { requireUser } from '../../utils/session'
import { profile, user } from '../../db/schema'
import { isAvatarStorageKey } from '../../../shared/profile'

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
      /*
       * Best-effort cleanup.
       *
       * The file may already be gone or may exist in another
       * configured read root.
       */
    }
  }
}

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)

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
        statusMessage: 'Unable to load profile images',
      })
    }
  })()

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'User not found',
    })
  }

  try {
    db.transaction((transaction) => {
      const now = new Date()

      const updatedUser = transaction
        .update(user)
        .set({
          image: null,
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

      transaction
        .update(profile)
        .set({
          originalImage: null,
          updatedAt: now,
        })
        .where(eq(profile.userId, currentUser.id))
        .run()
    })
  } catch {
    throw createError({
      statusCode: 500,
      statusMessage: 'Unable to remove profile photo',
    })
  }

  /*
   * Only delete the files after the database no longer points to them.
   */
  await Promise.all([
    deleteStoredImage(existing.image, currentUser.id),
    deleteStoredImage(existing.originalImage, currentUser.id),
  ])

  return {
    message: 'Profile photo removed.',
    imageUrl: null,
    originalImageUrl: null,
  }
})
