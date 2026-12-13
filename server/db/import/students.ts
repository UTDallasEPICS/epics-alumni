import { cellToString, requireHeaders } from './spreadsheet'

import type { ImportedStudent, SpreadsheetCell, SpreadsheetData } from './types'

export const STUDENT_HEADERS = [
  'FirstName',
  'LastName',
  'Email',
  'AccountCreationDate',
  'Projects',
  'SSO ID',
] as const

export function splitStudentProjects(value: string): string[] {
  if (!value.trim()) {
    return []
  }

  /*
   * A comma is only treated as a project separator
   * when followed by a recognizable project prefix.
   *
   * Examples:
   * F26 -
   * SU26 -
   * S25 -
   * SP24 W -
   * SP25 MKT 4360.502.T02 -
   * TEAM 06 -
   * 2399 -
   */
  const separator =
    /[,;\r\n]+\s*(?=(?:(?:SU|SP|FA|F|S)\d{2,4}(?:\s+[^,;\r\n]*?)?|TEAM\s+\d+|\d{3,})\s*[-–—]\s*)/gi

  const projects = value
    .split(separator)
    .map((project) => project.trim())
    .filter(Boolean)

  return [...new Set(projects)]
}

function requiredText(value: string, field: string, row: number): string {
  if (!value) {
    throw new Error(`Student row ${row}: ${field} is required.`)
  }

  return value
}

function parseAccountCreationDate(value: SpreadsheetCell | undefined, row: number): Date | null {
  if (value === undefined || value === null || value === '') {
    return null
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error(`Student row ${row}: invalid account creation date.`)
    }

    return value
  }

  /*
   * Excel may store dates as serial numbers.
   */
  if (typeof value === 'number') {
    if (value < 1 || value > 100000) {
      throw new Error(`Student row ${row}: invalid Excel date.`)
    }

    const date = new Date(Math.round((value - 25569) * 86400000))

    return date
  }

  const raw = cellToString(value)

  if (
    !/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(raw)
  ) {
    throw new Error(`Student row ${row}: unsupported account date "${raw}".`)
  }

  let normalized = raw.replace(' ', 'T')

  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    normalized += 'T00:00:00Z'
  } else if (!/(?:Z|[+-]\d{2}:\d{2})$/.test(normalized)) {
    normalized += 'Z'
  }

  const date = new Date(normalized)

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Student row ${row}: invalid account creation date.`)
  }

  return date
}

export function parseStudentSpreadsheet(spreadsheet: SpreadsheetData): ImportedStudent[] {
  requireHeaders(spreadsheet, STUDENT_HEADERS)

  return spreadsheet.rows.map((row, index) => {
    const sourceRow = index + 2

    const get = (field: string) => cellToString(row[field])

    return {
      sourceRow,

      ssoId: requiredText(get('SSO ID'), 'SSO ID', sourceRow).toLowerCase(),

      firstName: requiredText(get('FirstName'), 'FirstName', sourceRow),

      lastName: requiredText(get('LastName'), 'LastName', sourceRow),

      utdEmail: requiredText(get('Email'), 'Email', sourceRow).toLowerCase(),

      epicsAccountCreatedAt: parseAccountCreationDate(row.AccountCreationDate, sourceRow),

      projectNames: splitStudentProjects(get('Projects')),
    }
  })
}
