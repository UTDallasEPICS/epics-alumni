import {
  getProjectSemester,
  matchStudentAssignments,
  normalizeMatchingText,
  normalizePersonName,
} from './matching'

import { parseProjectSpreadsheet } from './projects'

import { parseStudentSpreadsheet } from './students'

import { readSpreadsheet } from './spreadsheet'

import type {
  ImportedProject,
  ImportedStudent,
  ImportIssue,
  ImportPreview,
  MatchedStudentAssignment,
  UnmatchedStudentAssignment,
} from './types'

function validateProjects(projects: ImportedProject[]): ImportIssue[] {
  const issues: ImportIssue[] = []

  const names = new Set<string>()
  const sourceIds = new Set<string>()
  const semesterIdentities = new Set<string>()

  if (projects.length === 0) {
    issues.push({
      severity: 'error',
      source: 'projects',
      code: 'NO_PROJECTS',
      message: 'The project spreadsheet contains no records.',
    })
  }

  for (const project of projects) {
    const nameKey = normalizeMatchingText(project.sourceProjectName)

    if (names.has(nameKey)) {
      issues.push({
        severity: 'error',
        source: 'projects',
        code: 'DUPLICATE_PROJECT_NAME',
        message: `Duplicate project: ${project.sourceProjectName}`,
        row: project.sourceRow,
      })
    }

    names.add(nameKey)

    if (project.sourceProjectId) {
      if (sourceIds.has(project.sourceProjectId)) {
        issues.push({
          severity: 'error',
          source: 'projects',
          code: 'DUPLICATE_SOURCE_ID',
          message: `Duplicate source ID: ${project.sourceProjectId}`,
          row: project.sourceRow,
        })
      }

      sourceIds.add(project.sourceProjectId)
    } else {
      issues.push({
        severity: 'warning',
        source: 'projects',
        code: 'MISSING_SOURCE_ID',
        message: `No source ID for ${project.sourceProjectName}`,
        row: project.sourceRow,
      })
    }

    const semesterIdentity = JSON.stringify([
      normalizeMatchingText(project.organization),
      normalizeMatchingText(project.projectTitle),
      project.term,
      project.year,
    ])

    if (semesterIdentities.has(semesterIdentity)) {
      issues.push({
        severity: 'error',
        source: 'projects',
        code: 'DUPLICATE_CANONICAL_SEMESTER',
        message: `Duplicate project semester: ${project.sourceProjectName}`,
        row: project.sourceRow,
      })
    }

    semesterIdentities.add(semesterIdentity)

    const sourceSemester = getProjectSemester(project.sourceProjectName)

    if (
      !sourceSemester ||
      sourceSemester.term !== project.term ||
      sourceSemester.year !== project.year
    ) {
      issues.push({
        severity: 'error',
        source: 'projects',
        code: 'SEMESTER_MISMATCH',
        message: `Project heading and semester disagree: ${project.sourceProjectName}`,
        row: project.sourceRow,
      })
    }

    if (project.sourceUrl) {
      try {
        const url = new URL(project.sourceUrl)

        if (url.protocol !== 'https:' || url.hostname !== 'utdepics.edusourcedapp.com') {
          throw new Error('Unexpected source URL.')
        }

        if (
          project.sourceProjectId &&
          url.pathname.replace(/\/$/, '').split('/').pop() !== project.sourceProjectId
        ) {
          throw new Error('Source URL and ID disagree.')
        }
      } catch {
        issues.push({
          severity: 'error',
          source: 'projects',
          code: 'INVALID_SOURCE_URL',
          message: `Invalid source URL: ${project.sourceProjectName}`,
          row: project.sourceRow,
        })
      }
    }

    if (project.disciplines.length === 0) {
      issues.push({
        severity: 'error',
        source: 'projects',
        code: 'MISSING_DISCIPLINES',
        message: `Missing disciplines: ${project.sourceProjectName}`,
        row: project.sourceRow,
      })
    }

    if (project.semesterGoals.length === 0) {
      issues.push({
        severity: 'warning',
        source: 'projects',
        code: 'NO_SEMESTER_GOALS',
        message: `No semester goals listed: ${project.sourceProjectName}`,
        row: project.sourceRow,
      })
    }

    if (project.skills.length === 0) {
      issues.push({
        severity: 'warning',
        source: 'projects',
        code: 'NO_SKILLS',
        message: `No skills listed: ${project.sourceProjectName}`,
        row: project.sourceRow,
      })
    }

    for (const mentor of project.mentors) {
      if (mentor.trim().split(/\s+/).length < 2) {
        issues.push({
          severity: 'error',
          source: 'projects',
          code: 'INCOMPLETE_MENTOR_NAME',
          message: `Mentor name requires review: ${mentor}`,
          row: project.sourceRow,
        })
      }
    }

    for (const [field, values] of [
      ['mentors', project.mentors],
      ['students', project.students],
    ] as const) {
      const normalized = values.map(normalizePersonName)

      if (new Set(normalized).size !== normalized.length) {
        issues.push({
          severity: 'error',
          source: 'projects',
          code: 'DUPLICATE_PARTICIPANT_NAME',
          message: `Duplicate ${field} names: ${project.sourceProjectName}`,
          row: project.sourceRow,
          field,
        })
      }
    }
  }

  return issues
}

function validateStudents(students: ImportedStudent[]): ImportIssue[] {
  const issues: ImportIssue[] = []

  const ssoIds = new Set<string>()
  const emails = new Set<string>()

  if (students.length === 0) {
    issues.push({
      severity: 'error',
      source: 'students',
      code: 'NO_STUDENTS',
      message: 'The student spreadsheet contains no records.',
    })
  }

  for (const student of students) {
    if (ssoIds.has(student.ssoId)) {
      issues.push({
        severity: 'error',
        source: 'students',
        code: 'DUPLICATE_SSO_ID',
        message: `Duplicate SSO ID: ${student.ssoId}`,
        row: student.sourceRow,
      })
    }

    ssoIds.add(student.ssoId)

    if (emails.has(student.utdEmail)) {
      issues.push({
        severity: 'error',
        source: 'students',
        code: 'DUPLICATE_EMAIL',
        message: `Duplicate email: ${student.utdEmail}`,
        row: student.sourceRow,
      })
    }

    emails.add(student.utdEmail)

    if (!/^[^@\s]+@utdallas\.edu$/i.test(student.utdEmail)) {
      issues.push({
        severity: 'error',
        source: 'students',
        code: 'INVALID_UTD_EMAIL',
        message: `Invalid UTD email: ${student.utdEmail}`,
        row: student.sourceRow,
      })
    }

    if (student.projectNames.length === 0) {
      issues.push({
        severity: 'warning',
        source: 'students',
        code: 'NO_PROJECT_ASSIGNMENTS',
        message: `No projects listed for ${student.ssoId}`,
        row: student.sourceRow,
      })
    }
  }

  return issues
}

function validateAssignments(
  projects: ImportedProject[],
  matched: MatchedStudentAssignment[],
  unmatched: UnmatchedStudentAssignment[]
): ImportIssue[] {
  const issues: ImportIssue[] = []

  for (const assignment of unmatched) {
    const historical = assignment.reason === 'outside-import-scope'

    const knownSemester = getProjectSemester(assignment.sourceProjectName)

    const unclassified = assignment.reason === 'project-not-found' && knownSemester === null

    issues.push({
      severity: historical || unclassified ? 'warning' : 'error',

      source: 'matching',

      code: historical
        ? 'OUTSIDE_IMPORT_SCOPE'
        : unclassified
          ? 'UNCLASSIFIED_PROJECT'
          : assignment.reason === 'ambiguous-project'
            ? 'AMBIGUOUS_PROJECT'
            : 'PROJECT_NOT_FOUND',

      message: `${assignment.student.ssoId}: ` + assignment.sourceProjectName,

      row: assignment.student.sourceRow,
    })
  }

  if (matched.length === 0) {
    issues.push({
      severity: 'error',
      source: 'matching',
      code: 'NO_MATCHED_ASSIGNMENTS',
      message: 'No student project assignments could be matched.',
    })
  }

  const studentsByProject = new Map<string, Set<string>>()

  for (const assignment of matched) {
    const key = normalizeMatchingText(assignment.project.sourceProjectName)

    const names = studentsByProject.get(key) ?? new Set<string>()

    names.add(normalizePersonName(`${assignment.student.firstName} ${assignment.student.lastName}`))

    studentsByProject.set(key, names)
  }

  for (const project of projects) {
    const key = normalizeMatchingText(project.sourceProjectName)

    const reportStudents = studentsByProject.get(key) ?? new Set<string>()

    const pdfStudents = new Set(project.students.map(normalizePersonName))

    const onlyInPdf = [...pdfStudents].filter((name) => !reportStudents.has(name))

    const onlyInReport = [...reportStudents].filter((name) => !pdfStudents.has(name))

    if (onlyInPdf.length > 0 || onlyInReport.length > 0) {
      issues.push({
        severity: 'warning',
        source: 'matching',
        code: 'STUDENT_NAME_DISCREPANCY',
        message:
          `${project.sourceProjectName}: ` +
          `${onlyInPdf.length} PDF-only names, ` +
          `${onlyInReport.length} Student Report-only names.`,
        row: project.sourceRow,
      })
    }
  }

  return issues
}

export async function createImportPreview(
  projectBuffer: Buffer,
  projectFilename: string,
  studentBuffer: Buffer,
  studentFilename: string
): Promise<ImportPreview> {
  const [projectSpreadsheet, studentSpreadsheet] = await Promise.all([
    readSpreadsheet(projectBuffer, projectFilename),

    readSpreadsheet(studentBuffer, studentFilename),
  ])

  const projects = parseProjectSpreadsheet(projectSpreadsheet)

  const students = parseStudentSpreadsheet(studentSpreadsheet)

  const { matchedAssignments, unmatchedAssignments } = matchStudentAssignments(projects, students)

  const issues = [
    ...validateProjects(projects),
    ...validateStudents(students),

    ...validateAssignments(projects, matchedAssignments, unmatchedAssignments),
  ]

  const errors = issues.filter((issue) => issue.severity === 'error')

  const warnings = issues.filter((issue) => issue.severity === 'warning')

  return {
    projects,
    students,

    matchedAssignments,
    unmatchedAssignments,

    validation: {
      valid: errors.length === 0,
      errors,
      warnings,
    },

    summary: {
      projects: projects.length,
      students: students.length,

      mentorAssignments: projects.reduce((total, project) => total + project.mentors.length, 0),

      matchedStudentAssignments: matchedAssignments.length,

      unmatchedStudentAssignments: unmatchedAssignments.length,

      errors: errors.length,
      warnings: warnings.length,
    },
  }
}
