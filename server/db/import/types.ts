export type ImportFileFormat = 'csv' | 'xlsx'

export type SemesterTerm = 'Spring' | 'Summer' | 'Fall'

export type ProjectStatus = 'New Project' | 'Continuing Project'

export type SpreadsheetCell = string | number | boolean | Date | null

export type SpreadsheetRow = Record<string, SpreadsheetCell>

export interface SpreadsheetData {
  headers: string[]
  rows: SpreadsheetRow[]
}

/* -------------------------------------------------------------------------- */
/*                              Project Import                                */
/* -------------------------------------------------------------------------- */

export interface ImportedProject {
  sourceRow: number

  sourceProjectName: string
  sourceProjectId: string | null
  sourceUrl: string | null

  projectTitle: string
  organization: string

  term: SemesterTerm
  year: number
  status: ProjectStatus

  disciplines: string[]
  description: string
  semesterGoals: string[]
  skills: string[]

  mentors: string[]
  students: string[]

  sourcePages: string | null
}

/* -------------------------------------------------------------------------- */
/*                              Student Import                                */
/* -------------------------------------------------------------------------- */

export interface ImportedStudent {
  sourceRow: number

  ssoId: string
  firstName: string
  lastName: string
  utdEmail: string

  epicsAccountCreatedAt: Date | null

  projectNames: string[]
}

/* -------------------------------------------------------------------------- */
/*                             Project Matching                               */
/* -------------------------------------------------------------------------- */

export interface MatchedStudentAssignment {
  student: ImportedStudent
  project: ImportedProject
}

export interface UnmatchedStudentAssignment {
  student: ImportedStudent
  sourceProjectName: string

  reason: 'outside-import-scope' | 'project-not-found' | 'ambiguous-project'
}

/* -------------------------------------------------------------------------- */
/*                             Import Validation                              */
/* -------------------------------------------------------------------------- */

export type ImportIssueSeverity = 'error' | 'warning'

export type ImportIssueSource = 'projects' | 'students' | 'matching' | 'database'

export interface ImportIssue {
  severity: ImportIssueSeverity
  source: ImportIssueSource

  code: string
  message: string

  row?: number
  field?: string
}

export interface ImportValidationResult {
  valid: boolean
  errors: ImportIssue[]
  warnings: ImportIssue[]
}

/* -------------------------------------------------------------------------- */
/*                              Import Preview                                */
/* -------------------------------------------------------------------------- */

export interface ImportPreviewSummary {
  projects: number
  students: number
  mentorAssignments: number

  matchedStudentAssignments: number
  unmatchedStudentAssignments: number

  errors: number
  warnings: number
}

export interface ImportPreview {
  projects: ImportedProject[]
  students: ImportedStudent[]

  matchedAssignments: MatchedStudentAssignment[]
  unmatchedAssignments: UnmatchedStudentAssignment[]

  validation: ImportValidationResult
  summary: ImportPreviewSummary
}

/* -------------------------------------------------------------------------- */
/*                              Import Results                                */
/* -------------------------------------------------------------------------- */

export interface ImportEntityCount {
  created: number
  updated: number
  unchanged: number
}

export interface ImportResult {
  success: boolean

  projects: ImportEntityCount
  projectSemesters: ImportEntityCount

  rosterPeople: ImportEntityCount
  rosterMemberships: ImportEntityCount

  mentorPeople: ImportEntityCount
  mentorAssignments: ImportEntityCount

  skippedAssignments: number

  issues: ImportIssue[]
}
