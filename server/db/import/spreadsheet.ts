import readExcelFile from 'read-excel-file/node'
import { parse } from 'csv-parse/sync'

import type { ImportFileFormat, SpreadsheetCell, SpreadsheetData, SpreadsheetRow } from './types'

const MAX_FILE_SIZE = 10 * 1024 * 1024
const MAX_ROWS = 20000
const MAX_COLUMNS = 100

export function getSpreadsheetFormat(filename: string): ImportFileFormat {
  const extension = filename.toLowerCase().split('.').pop()

  if (extension === 'csv' || extension === 'xlsx') {
    return extension
  }

  throw new Error('Only CSV and XLSX files are supported.')
}

function validateHeaders(headers: string[]) {
  if (headers.length === 0) {
    throw new Error('The spreadsheet has no headers.')
  }

  if (headers.length > MAX_COLUMNS) {
    throw new Error('The spreadsheet contains too many columns.')
  }

  if (headers.some((header) => !header)) {
    throw new Error('The spreadsheet contains an empty column header.')
  }

  if (new Set(headers).size !== headers.length) {
    throw new Error('The spreadsheet contains duplicate column headers.')
  }

  if (headers.some((header) => ['__proto__', 'constructor', 'prototype'].includes(header))) {
    throw new Error('The spreadsheet contains an invalid column header.')
  }
}

function normalizeHeader(value: string) {
  return value.replace(/^\uFEFF/, '').trim()
}

function isEmptyCell(value: SpreadsheetCell) {
  return value === null || (typeof value === 'string' && value.trim() === '')
}

function readCsv(buffer: Buffer): SpreadsheetData {
  const records = parse(buffer.toString('utf-8'), {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: false,
  }) as string[][]

  const firstRow = records.shift()

  if (!firstRow) {
    throw new Error('The CSV file is empty.')
  }

  const headers = firstRow.map(normalizeHeader)

  validateHeaders(headers)

  if (records.length > MAX_ROWS) {
    throw new Error('The CSV file contains too many rows.')
  }

  const rows: SpreadsheetRow[] = records
    .filter((record) => record.some((value) => value.trim() !== ''))
    .map((record) => {
      const row: SpreadsheetRow = {}

      headers.forEach((header, index) => {
        row[header] = record[index] ?? null
      })

      return row
    })

  return {
    headers,
    rows,
  }
}

async function readXlsx(buffer: Buffer): Promise<SpreadsheetData> {
  const worksheets = await readExcelFile(buffer)

  if (worksheets.length !== 1) {
    throw new Error('The Excel import file must contain exactly one worksheet.')
  }

  const worksheet = worksheets[0]

  if (!worksheet) {
    throw new Error('The Excel file contains no worksheets.')
  }

  const records = worksheet.data

  if (records.length === 0) {
    throw new Error('The Excel worksheet is empty.')
  }

  if (records.length > MAX_ROWS + 1) {
    throw new Error('The Excel file contains too many rows.')
  }

  const headerRow = records[0]

  if (!headerRow) {
    throw new Error('The Excel worksheet has no headers.')
  }

  const headers = headerRow.map((value) => normalizeHeader(String(value ?? '')))

  // Remove unused trailing columns.
  while (headers.length > 0 && headers[headers.length - 1] === '') {
    headers.pop()
  }

  validateHeaders(headers)

  const rows: SpreadsheetRow[] = []

  for (let index = 1; index < records.length; index++) {
    const record = records[index]

    if (!record) {
      continue
    }

    if (record.length > MAX_COLUMNS) {
      throw new Error(`Excel row ${index + 1} contains too many columns.`)
    }

    if (record.slice(headers.length).some((value) => !isEmptyCell(value))) {
      throw new Error(`Excel row ${index + 1} contains data outside the headers.`)
    }

    const row: SpreadsheetRow = {}

    headers.forEach((header, column) => {
      row[header] = record[column] ?? null
    })

    if (Object.values(row).every(isEmptyCell)) {
      continue
    }

    rows.push(row)
  }

  return {
    headers,
    rows,
  }
}

export async function readSpreadsheet(buffer: Buffer, filename: string): Promise<SpreadsheetData> {
  if (!buffer.length) {
    throw new Error('The uploaded file is empty.')
  }

  if (buffer.length > MAX_FILE_SIZE) {
    throw new Error('The uploaded file exceeds the 10 MB limit.')
  }

  const format = getSpreadsheetFormat(filename)

  if (format === 'csv') {
    return readCsv(buffer)
  }

  return readXlsx(buffer)
}

export function requireHeaders(spreadsheet: SpreadsheetData, requiredHeaders: readonly string[]) {
  const missing = requiredHeaders.filter((header) => !spreadsheet.headers.includes(header))

  if (missing.length > 0) {
    throw new Error(`Missing required columns: ${missing.join(', ')}`)
  }
}

export function cellToString(value: SpreadsheetCell | undefined): string {
  if (value === null || value === undefined) {
    return ''
  }

  if (value instanceof Date) {
    return value.toISOString()
  }

  return String(value).trim()
}
