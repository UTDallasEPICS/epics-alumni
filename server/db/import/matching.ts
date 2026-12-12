import type {
  ImportedProject,
  ImportedStudent,
  MatchedStudentAssignment,
  SemesterTerm,
  UnmatchedStudentAssignment,
} from './types'

export function normalizeMatchingText(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[–—−]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s*:\s*/g, ': ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function normalizePersonName(value: string): string {
  return value.normalize('NFKC').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase()
}

export function getProjectSemester(sourceProjectName: string): {
  term: SemesterTerm
  year: number
} | null {
  const match = sourceProjectName.trim().match(/^(SU|SP|FA|F|S)(\d{2}|\d{4})(?=\s|[-–—])/i)

  if (!match) {
    return null
  }

  const code = match[1]!.toUpperCase()
  const yearText = match[2]!

  const year = yearText.length === 2 ? 2000 + Number(yearText) : Number(yearText)

  const term: SemesterTerm =
    code === 'SU' ? 'Summer' : code === 'F' || code === 'FA' ? 'Fall' : 'Spring'

  return {
    term,
    year,
  }
}

export function semesterKey(term: SemesterTerm, year: number): string {
  return `${term}:${year}`
}

export function matchStudentAssignments(
  projects: ImportedProject[],
  students: ImportedStudent[]
): {
  matchedAssignments: MatchedStudentAssignment[]
  unmatchedAssignments: UnmatchedStudentAssignment[]
} {
  const projectIndex = new Map<string, ImportedProject[]>()

  const semesterScope = new Set<string>()

  for (const project of projects) {
    const key = normalizeMatchingText(project.sourceProjectName)

    const existing = projectIndex.get(key) ?? []

    existing.push(project)

    projectIndex.set(key, existing)

    semesterScope.add(semesterKey(project.term, project.year))
  }

  const matchedAssignments: MatchedStudentAssignment[] = []

  const unmatchedAssignments: UnmatchedStudentAssignment[] = []

  const seenAssignments = new Set<string>()

  for (const student of students) {
    for (const sourceProjectName of student.projectNames) {
      const key = normalizeMatchingText(sourceProjectName)

      const assignmentKey = JSON.stringify([student.ssoId, key])

      if (seenAssignments.has(assignmentKey)) {
        continue
      }

      seenAssignments.add(assignmentKey)

      const candidates = projectIndex.get(key) ?? []

      if (candidates.length === 1) {
        matchedAssignments.push({
          student,
          project: candidates[0]!,
        })

        continue
      }

      if (candidates.length > 1) {
        unmatchedAssignments.push({
          student,
          sourceProjectName,
          reason: 'ambiguous-project',
        })

        continue
      }

      const semester = getProjectSemester(sourceProjectName)

      const outsideScope =
        semester !== null && !semesterScope.has(semesterKey(semester.term, semester.year))

      unmatchedAssignments.push({
        student,
        sourceProjectName,
        reason: outsideScope ? 'outside-import-scope' : 'project-not-found',
      })
    }
  }

  return {
    matchedAssignments,
    unmatchedAssignments,
  }
}
