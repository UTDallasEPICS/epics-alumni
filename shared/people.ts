import { z } from 'zod'

import { avatarUrl, isProfessionalUrl } from './profile'

const integerParameter = z
  .string()
  .regex(/^[1-9][0-9]*$/)
  .transform(Number)
  .refine(Number.isSafeInteger)

export const peopleTypeSchema = z.enum(['alumni', 'student', 'mentor', 'sponsor', 'community'])

export type PeopleType = z.infer<typeof peopleTypeSchema>

const peopleTypesParameter = z
  .string()
  .trim()
  .max(120)
  .default('')
  .refine((value) => {
    if (!value) {
      return true
    }

    const values = value.split(',')

    return (
      values.length === new Set(values).size &&
      values.every((item) => peopleTypeSchema.safeParse(item).success)
    )
  }, 'Invalid people type filter.')

export const peopleQuerySchema = z
  .strictObject({
    q: z.string().trim().max(120).default(''),

    types: peopleTypesParameter,

    page: integerParameter.default(1),

    limit: integerParameter.refine((value) => value <= 100).default(60),

    sort: z.enum(['name_asc', 'name_desc']).default('name_asc'),
  })
  .refine(
    (query) => Number.isSafeInteger((query.page - 1) * query.limit),
    'Pagination offset is too large.'
  )

export type PeopleQuery = z.output<typeof peopleQuerySchema>

const queryKeySchema = peopleQuerySchema.keyof()

export function validatePeopleQuery(parameters: URLSearchParams) {
  const query: Record<string, string | string[]> = Object.create(null)

  for (const [key, value] of parameters) {
    const knownKey = queryKeySchema.safeParse(key)

    if (!knownKey.success) {
      return knownKey
    }

    const previous = query[key]

    query[key] =
      previous === undefined ? value : [...(Array.isArray(previous) ? previous : [previous]), value]
  }

  return peopleQuerySchema.safeParse(query)
}

export const peopleIdSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/)

export interface PeopleDirectoryEntry {
  id: string
  name: string

  personType: PeopleType

  isEpicsStudent: boolean
  isMentor: boolean

  graduationYear: number | null
  major: string | null

  epicsConnection: string | null

  company: string | null
  jobTitle: string | null

  biography: string | null

  linkedinUrl: string | null
  githubUrl: string | null
  websiteUrl: string | null

  imageUrl: string | null
}

export interface PeopleProject {
  id: string

  projectTitle: string

  organization: string | null

  projectCategory: string

  term: string

  year: number

  status: string

  description: string

  participationRole: 'student' | 'mentor'
}

export interface PublicPeopleProfileEntry extends PeopleDirectoryEntry {
  contactEmail: string | null

  phoneNumber: string | null

  discord: string | null

  otherContact?: string | null

  projects: PeopleProject[]
}

export interface PeopleDirectoryResponse {
  data: PeopleDirectoryEntry[]

  pagination: {
    page: number

    limit: number

    total: number

    totalPages: number

    hasNextPage: boolean

    hasPreviousPage: boolean
  }
}

export function parsePeopleTypes(value: string): PeopleType[] {
  if (!value) {
    return []
  }

  return value
    .split(',')
    .filter((item): item is PeopleType => peopleTypeSchema.safeParse(item).success)
}

export function classifyPerson(values: {
  isEpicsStudent: boolean | null
  isMentor?: boolean
  graduationYear: number | null
  epicsConnection: string | null
  currentYear?: number
}): PeopleType {
  const currentYear = values.currentYear ?? new Date().getFullYear()

  /*
   * Mentor has the highest directory priority.
   *
   * Examples:
   *
   * Alumni + Mentor
   *   -> Mentors
   *
   * Current Student + Mentor
   *   -> Mentors
   *
   * Non-student Mentor
   *   -> Mentors
   */
  if (values.isMentor === true) {
    return 'mentor'
  }

  /*
   * Student/alumni status comes from actual
   * EPICS student history.
   */
  if (values.isEpicsStudent === true) {
    if (values.graduationYear === null || values.graduationYear >= currentYear) {
      return 'student'
    }

    return 'alumni'
  }

  /*
   * Non-student roles can still use epicsConnection.
   *
   * Mentor is intentionally NOT detected here.
   * Mentor status must come from a real
   * projectMentorAssignment record.
   */
  const connection = values.epicsConnection?.trim().toLowerCase() ?? ''

  if (connection === 'sponsor' || connection.includes('sponsor')) {
    return 'sponsor'
  }

  return 'community'
}

export function directoryPagination(
  page: number,
  limit: number,
  total: number
): PeopleDirectoryResponse['pagination'] {
  const totalPages = Math.ceil(total / limit)

  return {
    page,

    limit,

    total,

    totalPages,

    hasNextPage: page < totalPages,

    hasPreviousPage: page > 1 && totalPages > 0,
  }
}

export function toPeopleEntry(row: {
  id: string

  name: string

  image: string | null

  isEpicsStudent: boolean | null

  /*
   * Derived by the API from whether this user
   * has at least one projectMentorAssignment.
   */
  isMentor?: boolean

  graduationYear: number | null

  major: string | null

  epicsConnection: string | null

  company: string | null

  jobTitle: string | null

  biography: string | null

  linkedinUrl: string | null

  githubUrl: string | null

  websiteUrl: string | null
}): PeopleDirectoryEntry {
  const safeLink = (field: 'linkedinUrl' | 'githubUrl' | 'websiteUrl') => {
    const value = row[field]

    return value && isProfessionalUrl(value, field) ? value : null
  }

  return {
    id: row.id,

    name: row.name,

    personType: classifyPerson({
      isEpicsStudent: row.isEpicsStudent,

      isMentor: row.isMentor === true,

      graduationYear: row.graduationYear,

      epicsConnection: row.epicsConnection,
    }),

    isEpicsStudent: row.isEpicsStudent === true,

    isMentor: row.isMentor === true,

    graduationYear: row.graduationYear,

    major: row.major,

    epicsConnection: row.epicsConnection,

    company: row.company,

    jobTitle: row.jobTitle,

    biography: row.biography,

    linkedinUrl: safeLink('linkedinUrl'),

    githubUrl: safeLink('githubUrl'),

    websiteUrl: safeLink('websiteUrl'),

    imageUrl: avatarUrl(row.id, row.image),
  }
}
