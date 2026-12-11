import { z } from 'zod'

export const professionalFields = [
  'major',
  'company',
  'jobTitle',
  'linkedinUrl',
  'githubUrl',
  'websiteUrl',
] as const

export type ProfessionalField = (typeof professionalFields)[number]
export type ProfessionalFields = Record<ProfessionalField, string>

export type OnboardingField = 'name' | 'graduationYear'

export interface ProfileProjectSemester {
  id: string
  term: string
  year: number
  status: string
  description: string
  semesterGoals: string[]
  skills: string[]
}

export interface ProfileProject {
  id: string
  projectTitle: string
  organization: string
  projectCategory: string
  semesters: ProfileProjectSemester[]
}

export interface ProfileResponse extends ProfessionalFields {
  id: string
  name: string
  email: string

  isEpicsStudent: boolean

  graduationYear: string
  major: string

  contactEmail: string
  epicsConnection: string

  company: string
  jobTitle: string

  biography: string

  /*
   * Cropped avatar.
   *
   * This is the image shown on:
   * - profile
   * - directory
   * - search
   * - avatar popup
   * - anywhere else we display the user's avatar
   */
  imageUrl: string | null

  /*
   * Original un-cropped photo.
   *
   * This should only be used by the profile owner
   * when reopening the photo editor.
   */
  originalImageUrl?: string | null

  phoneNumber: string
  discord: string
  otherContact?: string

  linkedinUrl: string
  githubUrl: string
  websiteUrl: string

  directoryPublished: boolean

  /*
   * GET /api/profile supplies this.
   *
   * It stays optional so profile updates do not need to re-send
   * the user's official EPICS history.
   */
  projects?: ProfileProject[]

  onboarding: {
    completed: boolean
    missingFields: OnboardingField[]
  }
}

export function isGraduationYear(year: string): boolean {
  return (
    year.length === 4 && /^[0-9]{4}$/.test(year) && Number(year) >= 1900 && Number(year) <= 2100
  )
}

export function deriveOnboarding(values: {
  name: string
  isEpicsStudent?: boolean
  graduationYear: string
}): ProfileResponse['onboarding'] {
  const missingFields: OnboardingField[] = []

  if (!values.name.trim()) {
    missingFields.push('name')
  }

  if (values.isEpicsStudent === true && !isGraduationYear(values.graduationYear)) {
    missingFields.push('graduationYear')
  }

  return {
    completed: missingFields.length === 0,
    missingFields,
  }
}

function isPublicIPv4(host: string): boolean {
  const [a = 0, b = 0] = host.split('.').map(Number)

  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  )
}

function isPublicHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '')

  if (host.startsWith('[')) {
    const halves = host.slice(1, -1).split('::')

    const left = halves[0] ? halves[0].split(':') : []
    const right = halves[1] ? halves[1].split(':') : []

    const groups = (
      halves.length === 2
        ? [...left, ...Array<string>(8 - left.length - right.length).fill('0'), ...right]
        : left
    ).map((part) => parseInt(part, 16))

    const first = groups[0]!

    if (groups.slice(0, 5).every((part) => part === 0) && groups[5] === 0xffff) {
      return isPublicIPv4(
        `${groups[6]! >> 8}.${groups[6]! & 255}.${groups[7]! >> 8}.${groups[7]! & 255}`
      )
    }

    return (
      first !== 0 &&
      (first & 0xfe00) !== 0xfc00 &&
      (first & 0xffc0) !== 0xfe80 &&
      (first & 0xffc0) !== 0xfec0 &&
      (first & 0xff00) !== 0xff00
    )
  }

  if (/^[0-9.]+$/.test(host)) {
    return isPublicIPv4(host)
  }

  if (host === 'localhost' || host.endsWith('.localhost')) {
    return false
  }

  return (
    host.length <= 253 &&
    host.includes('.') &&
    host
      .split('.')
      .every((label) => label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))
  )
}

export function isProfessionalUrl(
  value: string,
  field: 'linkedinUrl' | 'githubUrl' | 'websiteUrl'
): boolean {
  if (!value || value.length > 2048 || !/^https:\/\//i.test(value) || /[\s\\]/.test(value)) {
    return false
  }

  const authority = value.slice('https://'.length).split(/[/?#]/)[0]

  if (!authority || authority.includes('@')) {
    return false
  }

  try {
    const url = new URL(value)

    if (url.protocol !== 'https:' || url.username || url.password) {
      return false
    }

    if (field === 'linkedinUrl') {
      return ['linkedin.com', 'www.linkedin.com'].includes(url.hostname)
    }

    if (field === 'githubUrl') {
      return ['github.com', 'www.github.com'].includes(url.hostname)
    }

    return isPublicHostname(url.hostname)
  } catch {
    return false
  }
}

const professionalUrl = (field: 'linkedinUrl' | 'githubUrl' | 'websiteUrl') =>
  z
    .string()
    .trim()
    .max(2048)
    .refine(
      (value) => value === '' || isProfessionalUrl(value, field),
      'Enter a valid public HTTPS URL for this service.'
    )
    .optional()

const optionalContactEmail = z
  .string()
  .trim()
  .max(320)
  .refine((value) => {
    if (value === '') {
      return true
    }

    return z.string().email().safeParse(value).success
  }, 'Enter a valid work or contact email.')
  .optional()

export const profileUpdateSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, 'Please enter your name.')
    .max(100, 'Name must be 100 characters or fewer.'),

  graduationYear: z
    .string()
    .refine(
      (year) => year === '' || isGraduationYear(year),
      'Graduation year must be empty or a four-digit year from 1900 to 2100.'
    ),

  major: z.string().trim().max(120).optional(),

  contactEmail: optionalContactEmail,

  epicsConnection: z
    .string()
    .trim()
    .max(160, 'Connection to EPICS must be 160 characters or fewer.')
    .optional(),

  company: z.string().trim().max(160).optional(),

  jobTitle: z.string().trim().max(160).optional(),

  biography: z.string().max(2000, 'Biography must be 2000 characters or fewer.'),

  linkedinUrl: professionalUrl('linkedinUrl'),

  githubUrl: professionalUrl('githubUrl'),

  websiteUrl: professionalUrl('websiteUrl'),

  phoneNumber: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' ||
        /^\d{10}$/.test(value) ||
        /^\d{3}-\d{3}-\d{4}$/.test(value) ||
        /^\d{3} \d{3} \d{4}$/.test(value) ||
        /^\(\d{3}\) \d{3}-\d{4}$/.test(value),
      'Enter a valid 10-digit phone number.'
    )
    .optional(),

  discord: z
    .string()
    .trim()
    .max(100, 'Discord username must be 100 characters or fewer.')
    .optional(),

  otherContact: z
    .string()
    .trim()
    .max(200, 'Other contact information must be 200 characters or fewer.')
    .optional(),

  directoryPublished: z.boolean().optional(),
})

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024

export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export function isAvatarStorageKey(value: unknown, userId: string): value is string {
  if (typeof value !== 'string' || !userId || /[^A-Za-z0-9_-]/.test(userId)) {
    return false
  }

  const parts = value.split('/')

  return (
    parts.length === 4 &&
    parts[0] === 'users' &&
    parts[1] === userId &&
    parts[2] === 'images' &&
    parts[3]?.length === 36 &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(parts[3])
  )
}

export function avatarUrl(userId: string, image: unknown): string | null {
  return isAvatarStorageKey(image, userId)
    ? `/api/users/${encodeURIComponent(userId)}/profile`
    : null
}

/*
 * URL used only for the logged-in user's original profile photo.
 */
export function originalAvatarUrl(userId: string, image: unknown): string | null {
  return isAvatarStorageKey(image, userId)
    ? `/api/users/${encodeURIComponent(userId)}/profile/original`
    : null
}

export function toProfileResponse(values: {
  id: string
  name: string
  email: string
  image: string | null

  originalImage?: string | null

  isEpicsStudent: boolean | null

  graduationYear: number | null
  major: string | null

  contactEmail: string | null
  epicsConnection: string | null

  company: string | null
  jobTitle: string | null

  biography: string | null

  phoneNumber: string | null
  discord: string | null
  otherContact?: string | null

  linkedinUrl: string | null
  githubUrl: string | null
  websiteUrl: string | null

  directoryPublished?: boolean | null

  projects?: ProfileProject[]
}): ProfileResponse {
  const isEpicsStudent = values.isEpicsStudent === true

  const graduationYear = values.graduationYear === null ? '' : String(values.graduationYear)

  const onboarding = deriveOnboarding({
    name: values.name,
    isEpicsStudent,
    graduationYear,
  })

  const response: ProfileResponse = {
    id: values.id,
    name: values.name,
    email: values.email,

    isEpicsStudent,

    graduationYear: isEpicsStudent ? graduationYear : '',

    major: isEpicsStudent ? (values.major ?? '') : '',

    contactEmail: !isEpicsStudent ? (values.contactEmail ?? '') : '',

    epicsConnection: !isEpicsStudent ? (values.epicsConnection ?? '') : '',

    company: values.company ?? '',
    jobTitle: values.jobTitle ?? '',

    biography: values.biography ?? '',

    phoneNumber: values.phoneNumber ?? '',
    discord: values.discord ?? '',
    otherContact: values.otherContact ?? '',

    linkedinUrl: values.linkedinUrl ?? '',
    githubUrl: values.githubUrl ?? '',
    websiteUrl: values.websiteUrl ?? '',

    /*
     * Cropped version shown everywhere publicly.
     */
    imageUrl: avatarUrl(values.id, values.image),

    /*
     * Original version used only when reopening
     * the owner's image editor.
     */
    originalImageUrl: originalAvatarUrl(values.id, values.originalImage),

    onboarding,

    directoryPublished:
      values.directoryPublished === true &&
      onboarding.completed &&
      (!isEpicsStudent || Boolean(values.major?.trim())),
  }

  /*
   * Only GET /api/profile provides project history.
   * PUT does not wipe the project's existing frontend data.
   */
  if (values.projects !== undefined) {
    response.projects = values.projects
  }

  return response
}
