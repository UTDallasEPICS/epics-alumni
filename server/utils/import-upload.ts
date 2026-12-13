import { createError, getRequestURL, readMultipartFormData, type H3Event } from 'h3'

import { getSpreadsheetFormat } from '../db/import/spreadsheet'

const MAX_FILE_SIZE = 10 * 1024 * 1024

export async function readImportUpload(event: H3Event) {
  const contentType = event.headers.get('content-type') ?? ''

  if (!contentType.toLowerCase().startsWith('multipart/form-data;')) {
    throw createError({
      statusCode: 415,
      statusMessage: 'Multipart form data is required.',
    })
  }

  const origin = event.headers.get('origin')

  if (
    event.headers.get('sec-fetch-site') === 'cross-site' ||
    !origin ||
    origin !== getRequestURL(event).origin
  ) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Cross-origin upload rejected.',
    })
  }

  const contentLength = Number(event.headers.get('content-length'))

  if (!Number.isSafeInteger(contentLength) || contentLength <= 0) {
    throw createError({
      statusCode: 411,
      statusMessage: 'Content length is required.',
    })
  }

  if (contentLength > MAX_FILE_SIZE * 2 + 65536) {
    throw createError({
      statusCode: 413,
      statusMessage: 'Upload is too large.',
    })
  }

  const parts = await readMultipartFormData(event)

  if (!parts) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No upload was provided.',
    })
  }

  const projectFiles = parts.filter((part) => part.name === 'projects')

  const studentFiles = parts.filter((part) => part.name === 'students')

  if (projectFiles.length !== 1 || studentFiles.length !== 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Exactly one project file and one student file are required.',
    })
  }

  const projectFile = projectFiles[0]!
  const studentFile = studentFiles[0]!

  if (!projectFile.filename || !studentFile.filename) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Both files are required.',
    })
  }

  for (const file of [projectFile, studentFile]) {
    if (!file.data.length || file.data.length > MAX_FILE_SIZE) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Each file must be nonempty and no larger than 10 MB.',
      })
    }

    try {
      getSpreadsheetFormat(file.filename!)
    } catch {
      throw createError({
        statusCode: 400,
        statusMessage: 'Only CSV and XLSX files are supported.',
      })
    }
  }

  const acceptWarnings = parts.some(
    (part) => part.name === 'acceptWarnings' && part.data.toString('utf8') === 'true'
  )

  return {
    projectBuffer: projectFile.data,
    projectFilename: projectFile.filename,

    studentBuffer: studentFile.data,
    studentFilename: studentFile.filename,

    acceptWarnings,
  }
}
