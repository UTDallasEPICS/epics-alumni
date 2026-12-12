import { cellToString, requireHeaders } from './spreadsheet'

import type { ImportedProject, ProjectStatus, SemesterTerm, SpreadsheetData } from './types'

export const PROJECT_HEADERS = [
  'source_project_name',
  'source_project_id',
  'source_url',
  'project_title',
  'organization',
  'term',
  'year',
  'project_type',
  'disciplines',
  'description',
  'semester_goals',
  'skills',
  'mentors',
  'students',
  'source_pages',
] as const

function requiredText(value: string, field: string, row: number): string {
  if (!value) {
    throw new Error(`Project row ${row}: ${field} is required.`)
  }

  return value
}

function parseStringArray(value: string, field: string, row: number): string[] {
  if (!value) {
    throw new Error(`Project row ${row}: ${field} must contain a JSON array.`)
  }

  let parsed: unknown

  try {
    parsed = JSON.parse(value)
  } catch {
    throw new Error(`Project row ${row}: ${field} contains invalid JSON.`)
  }

  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string' && item.trim())) {
    throw new Error(`Project row ${row}: ${field} must be an array of nonempty strings.`)
  }

  return parsed.map((item: string) => item.trim())
}

function parseTerm(value: string, row: number): SemesterTerm {
  if (value === 'Spring' || value === 'Summer' || value === 'Fall') {
    return value
  }

  throw new Error(`Project row ${row}: unsupported semester "${value}".`)
}

function parseYear(value: string, row: number): number {
  if (!/^\d{4}$/.test(value)) {
    throw new Error(`Project row ${row}: invalid year "${value}".`)
  }

  const year = Number(value)

  if (year < 2000 || year > 2100) {
    throw new Error(`Project row ${row}: year is outside the supported range.`)
  }

  return year
}

function parseStatus(value: string, row: number): ProjectStatus {
  if (value === 'New Project' || value === 'Continuing Project') {
    return value
  }

  throw new Error(`Project row ${row}: unsupported project status "${value}".`)
}

export function parseProjectSpreadsheet(spreadsheet: SpreadsheetData): ImportedProject[] {
  requireHeaders(spreadsheet, PROJECT_HEADERS)

  const exactHeaders =
    spreadsheet.headers.length === PROJECT_HEADERS.length &&
    PROJECT_HEADERS.every((header, index) => spreadsheet.headers[index] === header)

  if (!exactHeaders) {
    throw new Error(
      'The project spreadsheet must use the exact standardized column names and order.'
    )
  }

  return spreadsheet.rows.map((row, index) => {
    const sourceRow = index + 2

    const get = (field: string) => cellToString(row[field])

    return {
      sourceRow,

      sourceProjectName: requiredText(get('source_project_name'), 'source_project_name', sourceRow),

      sourceProjectId: get('source_project_id') || null,

      sourceUrl: get('source_url') || null,

      projectTitle: requiredText(get('project_title'), 'project_title', sourceRow),

      organization: requiredText(get('organization'), 'organization', sourceRow),

      term: parseTerm(get('term'), sourceRow),

      year: parseYear(get('year'), sourceRow),

      status: parseStatus(get('project_type'), sourceRow),

      disciplines: parseStringArray(get('disciplines'), 'disciplines', sourceRow),

      description: requiredText(get('description'), 'description', sourceRow),

      semesterGoals: parseStringArray(get('semester_goals'), 'semester_goals', sourceRow),

      skills: parseStringArray(get('skills'), 'skills', sourceRow),

      mentors: parseStringArray(get('mentors'), 'mentors', sourceRow),

      students: parseStringArray(get('students'), 'students', sourceRow),

      sourcePages: get('source_pages') || null,
    }
  })
}
