import { and, eq } from 'drizzle-orm'

import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'

import * as schema from '../schema'

import { normalizeMatchingText, normalizePersonName } from './matching'

import { createImportPreview } from './validate'

import type { ImportedProject, ImportEntityCount, ImportResult } from './types'

type ImportDatabase = BetterSQLite3Database<typeof schema>

function createEntityCount(): ImportEntityCount {
  return {
    created: 0,
    updated: 0,
    unchanged: 0,
  }
}

function splitMentorName(fullName: string): {
  firstName: string
  lastName: string
} {
  const parts = fullName.trim().split(/\s+/)

  if (parts.length < 2) {
    throw new Error(`Cannot safely split mentor name: ${fullName}`)
  }

  return {
    firstName: parts[0]!,
    lastName: parts.slice(1).join(' '),
  }
}

function projectIdentity(organization: string | null, projectTitle: string): string {
  return JSON.stringify([
    normalizeMatchingText(organization ?? ''),
    normalizeMatchingText(projectTitle),
  ])
}

function projectImportKey(project: ImportedProject): string {
  return normalizeMatchingText(project.sourceProjectName)
}

function sameDate(first: Date | null, second: Date | null): boolean {
  if (first === null || second === null) {
    return first === second
  }

  return Math.floor(first.getTime() / 1000) === Math.floor(second.getTime() / 1000)
}

export interface ExecuteImportOptions {
  assignedByUserId?: string | null

  acceptWarnings?: boolean
}

export async function executeImport(
  database: ImportDatabase,
  projectBuffer: Buffer,
  projectFilename: string,
  studentBuffer: Buffer,
  studentFilename: string,
  options: ExecuteImportOptions = {}
): Promise<ImportResult> {
  /*
   * Rebuild the preview from the original files.
   *
   * Never trust a preview sent back by a browser
   * as the source of database writes.
   */
  const preview = await createImportPreview(
    projectBuffer,
    projectFilename,
    studentBuffer,
    studentFilename
  )

  if (!preview.validation.valid) {
    throw new Error('The import contains validation errors and cannot continue.')
  }

  if (preview.validation.warnings.length > 0 && !options.acceptWarnings) {
    throw new Error('Import warnings must be reviewed and acknowledged.')
  }

  const result: ImportResult = {
    success: false,

    projects: createEntityCount(),
    projectSemesters: createEntityCount(),

    rosterPeople: createEntityCount(),
    rosterMemberships: createEntityCount(),

    mentorPeople: createEntityCount(),
    mentorAssignments: createEntityCount(),

    skippedAssignments: preview.unmatchedAssignments.length,

    issues: [...preview.validation.warnings],
  }

  database.transaction((tx) => {
    const existingProjects = tx.select().from(schema.project).all()

    const existingSemesters = tx.select().from(schema.projectSemester).all()

    const existingRoster = tx.select().from(schema.epicsRosterPerson).all()

    const existingMentors = tx.select().from(schema.mentorPerson).all()

    const semesterIdsBySourceName = new Map<string, string>()

    const rosterIdsBySso = new Map<string, string>()

    const countedProjectIds = new Set<string>()

    const countedMentorIds = new Set<string>()

    /*
     * STEP 1:
     * Canonical projects and project semesters.
     */
    for (const imported of preview.projects) {
      const now = new Date()

      const category = imported.disciplines.join(', ')

      const sourceMatches = existingSemesters.filter(
        (semester) =>
          (imported.sourceProjectId !== null &&
            semester.sourceProjectId === imported.sourceProjectId) ||
          (semester.sourceProjectName !== null &&
            normalizeMatchingText(semester.sourceProjectName) === projectImportKey(imported))
      )

      if (sourceMatches.length > 1) {
        throw new Error(`Ambiguous source project: ${imported.sourceProjectName}`)
      }

      const sourceSemester = sourceMatches[0]

      if (sourceSemester) {
        if (sourceSemester.term !== imported.term || sourceSemester.year !== imported.year) {
          throw new Error(
            `Source ID conflicts with an existing semester: ${imported.sourceProjectName}`
          )
        }

        if (
          sourceSemester.sourceProjectId &&
          imported.sourceProjectId &&
          sourceSemester.sourceProjectId !== imported.sourceProjectId
        ) {
          throw new Error(`Conflicting EduSourced project IDs: ${imported.sourceProjectName}`)
        }
      }

      const identity = projectIdentity(imported.organization, imported.projectTitle)

      const canonicalMatches = existingProjects.filter(
        (project) => projectIdentity(project.organization, project.projectTitle) === identity
      )

      if (canonicalMatches.length > 1) {
        throw new Error(`Ambiguous canonical project: ${imported.sourceProjectName}`)
      }

      let currentProject = sourceSemester
        ? existingProjects.find((project) => project.id === sourceSemester.projectId)
        : canonicalMatches[0]

      if (sourceSemester && !currentProject) {
        throw new Error(`Existing semester has no canonical project: ${imported.sourceProjectName}`)
      }

      if (
        currentProject &&
        projectIdentity(currentProject.organization, currentProject.projectTitle) !== identity
      ) {
        throw new Error(
          `Existing project title or organization conflicts with the source: ${imported.sourceProjectName}`
        )
      }

      if (!currentProject) {
        currentProject = tx
          .insert(schema.project)
          .values({
            projectTitle: imported.projectTitle,
            organization: imported.organization,
            projectCategory: category,
          })
          .returning()
          .get()

        existingProjects.push(currentProject)

        result.projects.created++

        countedProjectIds.add(currentProject.id)
      } else if (!countedProjectIds.has(currentProject.id)) {
        /*
         * Category belongs to the canonical project.
         * Do not overwrite it with historical semester data.
         */
        result.projects.unchanged++

        countedProjectIds.add(currentProject.id)
      }

      let currentSemester =
        sourceSemester ??
        existingSemesters.find(
          (semester) =>
            semester.projectId === currentProject.id &&
            semester.term === imported.term &&
            semester.year === imported.year
        )

      if (
        currentSemester?.sourceProjectId &&
        imported.sourceProjectId &&
        currentSemester.sourceProjectId !== imported.sourceProjectId
      ) {
        throw new Error(`Project semester has another source ID: ${imported.sourceProjectName}`)
      }

      const semesterValues = {
        sourceProjectId: imported.sourceProjectId ?? currentSemester?.sourceProjectId ?? null,

        sourceProjectName: imported.sourceProjectName,

        sourceUrl: imported.sourceUrl ?? currentSemester?.sourceUrl ?? null,

        status: imported.status,

        description: imported.description,

        semesterGoals: JSON.stringify(imported.semesterGoals),

        skills: JSON.stringify(imported.skills),
      }

      if (!currentSemester) {
        currentSemester = tx
          .insert(schema.projectSemester)
          .values({
            projectId: currentProject.id,

            term: imported.term,
            year: imported.year,

            ...semesterValues,
          })
          .returning()
          .get()

        existingSemesters.push(currentSemester)

        result.projectSemesters.created++
      } else {
        const changed =
          currentSemester.sourceProjectId !== semesterValues.sourceProjectId ||
          currentSemester.sourceProjectName !== semesterValues.sourceProjectName ||
          currentSemester.sourceUrl !== semesterValues.sourceUrl ||
          currentSemester.status !== semesterValues.status ||
          currentSemester.description !== semesterValues.description ||
          currentSemester.semesterGoals !== semesterValues.semesterGoals ||
          currentSemester.skills !== semesterValues.skills

        if (changed) {
          tx.update(schema.projectSemester)
            .set({
              ...semesterValues,
              updatedAt: now,
            })
            .where(eq(schema.projectSemester.id, currentSemester.id))
            .run()

          Object.assign(currentSemester, semesterValues)

          result.projectSemesters.updated++
        } else {
          result.projectSemesters.unchanged++
        }
      }

      semesterIdsBySourceName.set(projectImportKey(imported), currentSemester.id)
    }

    /*
     * STEP 2:
     * Official student identities.
     */
    for (const student of preview.students) {
      const ssoMatches = existingRoster.filter(
        (person) => person.ssoId.toLowerCase() === student.ssoId
      )

      if (ssoMatches.length > 1) {
        throw new Error(`Ambiguous existing student: ${student.ssoId}`)
      }

      let existing = ssoMatches[0]

      const emailConflict = existingRoster.find(
        (person) => person.utdEmail.toLowerCase() === student.utdEmail && person.id !== existing?.id
      )

      if (emailConflict) {
        throw new Error(`Email belongs to another roster identity: ${student.utdEmail}`)
      }

      const values = {
        firstName: student.firstName,
        lastName: student.lastName,
        utdEmail: student.utdEmail,

        epicsAccountCreatedAt:
          student.epicsAccountCreatedAt ?? existing?.epicsAccountCreatedAt ?? null,
      }

      if (!existing) {
        existing = tx
          .insert(schema.epicsRosterPerson)
          .values({
            ssoId: student.ssoId,

            ...values,
          })
          .returning()
          .get()

        existingRoster.push(existing)

        result.rosterPeople.created++
      } else {
        const changed =
          existing.firstName !== values.firstName ||
          existing.lastName !== values.lastName ||
          existing.utdEmail !== values.utdEmail ||
          !sameDate(existing.epicsAccountCreatedAt, values.epicsAccountCreatedAt)

        if (changed) {
          tx.update(schema.epicsRosterPerson)
            .set({
              ...values,

              updatedAt: new Date(),
            })
            .where(eq(schema.epicsRosterPerson.id, existing.id))
            .run()

          Object.assign(existing, values)

          result.rosterPeople.updated++
        } else {
          result.rosterPeople.unchanged++
        }
      }

      /*
       * claimedUserId is never changed.
       */

      rosterIdsBySso.set(student.ssoId, existing.id)
    }

    /*
     * STEP 3:
     * Official student project memberships.
     */
    for (const assignment of preview.matchedAssignments) {
      const rosterPersonId = rosterIdsBySso.get(assignment.student.ssoId)

      const projectSemesterId = semesterIdsBySourceName.get(projectImportKey(assignment.project))

      if (!rosterPersonId || !projectSemesterId) {
        throw new Error('Unable to resolve a validated student assignment.')
      }

      const existing = tx
        .select()
        .from(schema.epicsRosterMembership)
        .where(
          and(
            eq(schema.epicsRosterMembership.rosterPersonId, rosterPersonId),

            eq(schema.epicsRosterMembership.projectSemesterId, projectSemesterId)
          )
        )
        .get()

      if (existing) {
        result.rosterMemberships.unchanged++

        continue
      }

      tx.insert(schema.epicsRosterMembership)
        .values({
          rosterPersonId,
          projectSemesterId,
        })
        .run()

      result.rosterMemberships.created++
    }

    /*
     * STEP 4:
     * Mentor identities and assignments.
     */
    for (const imported of preview.projects) {
      const projectSemesterId = semesterIdsBySourceName.get(projectImportKey(imported))

      if (!projectSemesterId) {
        throw new Error(`Unable to resolve semester: ${imported.sourceProjectName}`)
      }

      for (const mentorName of imported.mentors) {
        const normalizedName = normalizePersonName(mentorName)

        const candidates = existingMentors.filter(
          (mentor) =>
            normalizePersonName(`${mentor.firstName} ${mentor.lastName}`) === normalizedName
        )

        if (candidates.length > 1) {
          throw new Error(`Ambiguous mentor identity: ${mentorName}`)
        }

        let mentor = candidates[0]

        if (!mentor) {
          const name = splitMentorName(mentorName)

          mentor = tx
            .insert(schema.mentorPerson)
            .values({
              firstName: name.firstName,
              lastName: name.lastName,
            })
            .returning()
            .get()

          existingMentors.push(mentor)

          result.mentorPeople.created++

          countedMentorIds.add(mentor.id)
        } else if (!countedMentorIds.has(mentor.id)) {
          result.mentorPeople.unchanged++

          countedMentorIds.add(mentor.id)
        }

        const existingAssignment = tx
          .select()
          .from(schema.projectMentorAssignment)
          .where(
            and(
              eq(schema.projectMentorAssignment.mentorPersonId, mentor.id),

              eq(schema.projectMentorAssignment.projectSemesterId, projectSemesterId)
            )
          )
          .get()

        if (existingAssignment) {
          result.mentorAssignments.unchanged++

          continue
        }

        tx.insert(schema.projectMentorAssignment)
          .values({
            mentorPersonId: mentor.id,

            projectSemesterId,

            assignedByUserId: options.assignedByUserId ?? null,
          })
          .run()

        result.mentorAssignments.created++
      }
    }
  })

  result.success = true

  return result
}
