import { createHash } from 'node:crypto'

import { requireAdmin } from '../../../utils/admin'
import { readImportUpload } from '../../../utils/import-upload'

import { createImportPreview } from '../../../db/import/validate'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  const upload = await readImportUpload(event)

  try {
    const preview = await createImportPreview(
      upload.projectBuffer,
      upload.projectFilename,
      upload.studentBuffer,
      upload.studentFilename
    )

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

    return {
      fingerprint,
      summary: preview.summary,
      validation: preview.validation,

      projects: preview.projects.map((project) => ({
        projectTitle: project.projectTitle,
        organization: project.organization,
        term: project.term,
        year: project.year,
        status: project.status,
        mentorCount: project.mentors.length,
        studentCount: project.students.length,
      })),
    }
  } catch {
    throw createError({
      statusCode: 400,
      statusMessage: 'Unable to parse the spreadsheets. Verify their format and required columns.',
    })
  }
})
