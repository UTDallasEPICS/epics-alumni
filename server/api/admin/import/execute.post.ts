import { createHash } from 'node:crypto'

import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/admin'
import { readImportUpload } from '../../../utils/import-upload'

import { executeImport } from '../../../db/import/import'

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event)

  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  const upload = await readImportUpload(event)

  const fingerprint = createHash('sha256')
    .update(
      JSON.stringify([
        upload.projectFilename,
        upload.studentFilename,
        createHash('sha256').update(upload.projectBuffer).digest('hex'),
        createHash('sha256').update(upload.studentBuffer).digest('hex'),
      ])
    )
    .digest('hex')

  const expectedFingerprint = getHeader(event, 'x-import-fingerprint')

  if (!expectedFingerprint || expectedFingerprint !== fingerprint) {
    throw createError({
      statusCode: 409,
      statusMessage: 'The selected files have changed. Generate a new preview.',
    })
  }

  // Recheck access after processing the upload.
  requireAdmin(event)

  try {
    return await executeImport(
      db,
      upload.projectBuffer,
      upload.projectFilename,
      upload.studentBuffer,
      upload.studentFilename,
      {
        assignedByUserId: admin.id,
        acceptWarnings: upload.acceptWarnings,
      }
    )
  } catch {
    throw createError({
      statusCode: 400,
      statusMessage:
        'Import could not be completed. No partial import was saved. Review validation warnings or existing database conflicts.',
    })
  }
})
