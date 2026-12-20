// @vitest-environment nuxt

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'

import ProfilePage from '../../app/pages/profile.vue'
import ProfilePhotoEditorModal from '../../app/components/profile/ProfilePhotoEditorModal.vue'
import { deriveOnboarding, type ProfileResponse } from '../../shared/profile'

const mocks = vi.hoisted(() => ({
  fetch: vi.fn(),
  toast: vi.fn(),
  session: vi.fn(async () => ({
    user: {
      id: 'owner',
    },
  })),
}))

mockNuxtImport('useRequestFetch', () => () => mocks.session)

mockNuxtImport('useToast', () => () => ({
  add: mocks.toast,
}))

vi.mock('#build/fetch', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ofetch')>()

  return {
    ...actual,

    $fetch: (...args: Parameters<typeof actual.$fetch>) => {
      return args[0] === '/api/profile' || args[0] === '/api/users/upload'
        ? mocks.fetch(...args)
        : actual.$fetch(...args)
    },
  }
})

vi.mock('../../app/utils/auth-client', () => ({
  authClient: {
    signOut: vi.fn(),
  },
}))

let backend: ProfileResponse

const mounted: VueWrapper[] = []

const professional = {
  major: 'Computer Science',
  company: 'Employer',
  jobTitle: 'Engineer',
  linkedinUrl: 'https://www.linkedin.com/in/owner',
  githubUrl: 'https://github.com/owner',
  websiteUrl: 'https://example.test',
}

beforeEach(() => {
  backend = {
    id: 'owner',
    name: 'Session Owner',
    email: 'owner@example.test',

    isEpicsStudent: true,

    graduationYear: '2026',
    major: 'Computer Science',

    contactEmail: '',
    epicsConnection: '',

    company: 'Employer',
    jobTitle: 'Engineer',

    biography: 'Stored biography',
    imageUrl: null,

    phoneNumber: '469-555-1234',
    discord: 'owner123',

    linkedinUrl: 'https://www.linkedin.com/in/owner',
    githubUrl: 'https://github.com/owner',
    websiteUrl: 'https://example.test',

    otherContact: '',
    originalImageUrl: null,
    directoryPublished: true,
    projects: [],

    onboarding: {
      completed: true,
      missingFields: [],
    },
  }

  mocks.toast.mockReset()

  mocks.fetch.mockReset().mockImplementation(
    async (
      url: string,
      options?: {
        method?: string
        body?: unknown
      }
    ) => {
      if (url === '/api/users/upload') {
        return {
          message: 'Uploaded',
          imageUrl: '/api/users/owner/profile',
          originalImageUrl: '/api/users/owner/profile/original',
        }
      }

      if (url !== '/api/profile') {
        throw new Error(`Unexpected API: ${url}`)
      }

      if (options?.method === 'PUT') {
        backend = {
          ...backend,
          ...(options.body as Partial<ProfileResponse>),
        }

        backend.onboarding = deriveOnboarding(backend)
        backend.directoryPublished =
          backend.onboarding.completed && (!backend.isEpicsStudent || Boolean(backend.major.trim()))
        // The PUT response does not include official project history.
        const updated = { ...backend }
        delete updated.projects
        return updated
      }

      return {
        ...backend,
      }
    }
  )
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())

  vi.unstubAllGlobals()
})

async function mountPage() {
  const wrapper = await mountSuspended(ProfilePage, {
    route: '/profile',
  })

  mounted.push(wrapper)

  await flushPromises()

  return wrapper
}

async function click(wrapper: VueWrapper, text: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text() === text)

  expect(button, `button ${text}`).toBeDefined()

  await button!.trigger('click')

  await flushPromises()
}

function inputByLabel(wrapper: VueWrapper, text: string) {
  const label = wrapper.findAll('label').find((candidate) => candidate.text().includes(text))

  expect(label, `label ${text}`).toBeDefined()

  return label!.get('input')
}

async function edit(wrapper: VueWrapper, name = 'Changed Owner') {
  await click(wrapper, 'Edit Profile')

  await wrapper.get('input[placeholder="Enter your full name"]').setValue(name)
}

// Exercise the real page-to-photo-editor contract. Canvas crop rendering is
// not supported reliably in the test DOM; the modal supplies the cropped file.
async function openPhotoEditor(wrapper: VueWrapper) {
  await wrapper.get('button[aria-label="Edit profile picture"]').trigger('click')
  await flushPromises()
  const modal = wrapper.getComponent(ProfilePhotoEditorModal)
  return modal
}

function photoPayload() {
  return {
    avatar: new File(['cropped fixture'], 'avatar.png', { type: 'image/png' }),
    original: new File(['original fixture'], 'original.png', { type: 'image/png' }),
  }
}

describe('profile page', () => {
  it('loads the current user profile', async () => {
    const wrapper = await mountPage()

    expect(mocks.fetch).toHaveBeenCalledWith('/api/profile')

    expect(wrapper.get('h1').text()).toBe('Session Owner')

    expect(wrapper.text()).toContain('Class of 2026')

    expect(wrapper.text()).toContain('Computer Science')

    expect(wrapper.text()).toContain('Stored biography')
  })

  it('shows a profile load error when GET fails', async () => {
    mocks.fetch.mockRejectedValueOnce(new Error('Unable to load profile'))

    const wrapper = await mountPage()

    expect(wrapper.text()).toContain('Unable to load profile')

    expect(wrapper.find('h1').exists()).toBe(false)
  })

  it('loads saved profile values into the editor', async () => {
    const wrapper = await mountPage()

    await click(wrapper, 'Edit Profile')

    expect(wrapper.get('input[placeholder="Enter your full name"]').element).toHaveProperty(
      'value',
      'Session Owner'
    )

    expect(wrapper.get('input[placeholder="For example: 2026"]').element).toHaveProperty(
      'value',
      '2026'
    )

    expect(
      wrapper.get('input[placeholder="For example: Computer Science"]').element
    ).toHaveProperty('value', 'Computer Science')

    expect(inputByLabel(wrapper, 'LinkedIn').element).toHaveProperty(
      'value',
      professional.linkedinUrl
    )

    expect(inputByLabel(wrapper, 'Phone number').element).toHaveProperty('value', '469-555-1234')

    expect(inputByLabel(wrapper, 'Discord').element).toHaveProperty('value', 'owner123')
  })

  it('keeps account email read only', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    const email = wrapper.get('input[type="email"]')

    expect(email.attributes()).toHaveProperty('readonly')

    expect(email.element).toHaveProperty('value', 'owner@example.test')
  })

  it('saves the supported profile fields', async () => {
    const wrapper = await mountPage()

    await edit(wrapper, '  Changed Owner  ')

    await wrapper.get('input[placeholder="For example: 2026"]').setValue('2030')

    await wrapper
      .get('input[placeholder="For example: Computer Science"]')
      .setValue('Software Engineering')

    await inputByLabel(wrapper, 'LinkedIn').setValue('https://www.linkedin.com/in/changed-owner')

    await inputByLabel(wrapper, 'Phone number').setValue('972-555-1234')

    await inputByLabel(wrapper, 'Discord').setValue('changedowner')

    await wrapper
      .get('textarea[placeholder="Tell other EPICS members about yourself"]')
      .setValue('Updated biography')

    await click(wrapper, 'Save profile')

    expect(mocks.fetch).toHaveBeenCalledWith('/api/profile', {
      method: 'PUT',

      body: {
        name: 'Changed Owner',
        graduationYear: '2030',
        major: 'Software Engineering',
        biography: 'Updated biography',
        contactEmail: '',
        epicsConnection: '',
        company: professional.company,
        jobTitle: professional.jobTitle,
        githubUrl: professional.githubUrl,
        websiteUrl: professional.websiteUrl,
        otherContact: '',

        linkedinUrl: 'https://www.linkedin.com/in/changed-owner',

        phoneNumber: '972-555-1234',

        discord: 'changedowner',
      },
    })

    expect(wrapper.get('h1').text()).toBe('Changed Owner')

    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Profile saved',

        color: 'success',
      })
    )
  })

  it('saves phone and Discord and reloads them on a fresh mount', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    await inputByLabel(wrapper, 'Phone number').setValue('214 555 9876')

    await inputByLabel(wrapper, 'Discord').setValue('thienepics')

    await click(wrapper, 'Save profile')

    expect(backend.phoneNumber).toBe('214 555 9876')

    expect(backend.discord).toBe('thienepics')

    wrapper.unmount()

    mounted.splice(mounted.indexOf(wrapper), 1)

    const reloaded = await mountPage()

    await click(reloaded, 'Edit Profile')

    expect(inputByLabel(reloaded, 'Phone number').element).toHaveProperty('value', '214 555 9876')

    expect(inputByLabel(reloaded, 'Discord').element).toHaveProperty('value', 'thienepics')
  })

  it('accepts common phone number formats', async () => {
    const accepted = ['4695551234', '469-555-1234', '469 555 1234', '(469) 555-1234']

    for (const phone of accepted) {
      const wrapper = await mountPage()

      await edit(wrapper)

      await inputByLabel(wrapper, 'Phone number').setValue(phone)

      await click(wrapper, 'Save profile')

      expect(backend.phoneNumber).toBe(phone)

      wrapper.unmount()

      mounted.splice(mounted.indexOf(wrapper), 1)
    }
  })

  it('rejects invalid phone numbers before sending PUT', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    await inputByLabel(wrapper, 'Phone number').setValue('469ABC1234')

    await click(wrapper, 'Save profile')

    const writes = mocks.fetch.mock.calls.filter(([, options]) => options?.method === 'PUT')

    expect(writes).toHaveLength(0)

    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Check your profile',

        color: 'error',
      })
    )
  })

  it('rejects invalid LinkedIn URLs before sending PUT', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    await inputByLabel(wrapper, 'LinkedIn').setValue('www.linkedin.com/in/test')

    await click(wrapper, 'Save profile')

    const writes = mocks.fetch.mock.calls.filter(([, options]) => options?.method === 'PUT')

    expect(writes).toHaveLength(0)

    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Check your profile',

        color: 'error',
      })
    )
  })

  it('does not exit edit mode after a failed save and allows retry', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    mocks.fetch.mockRejectedValueOnce(new Error('Save failed'))

    await click(wrapper, 'Save profile')

    expect(wrapper.get('input[placeholder="Enter your full name"]').element).toHaveProperty(
      'value',
      'Changed Owner'
    )

    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Unable to save profile',

        color: 'error',
      })
    )

    expect(backend.name).toBe('Session Owner')

    await click(wrapper, 'Save profile')

    expect(wrapper.get('h1').text()).toBe('Changed Owner')
  })

  it('cancel discards unsaved changes', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    await inputByLabel(wrapper, 'Phone number').setValue('214-555-0000')

    await click(wrapper, 'Cancel')

    expect(wrapper.get('h1').text()).toBe('Session Owner')

    expect(mocks.fetch.mock.calls.filter(([, options]) => options?.method)).toHaveLength(0)

    await click(wrapper, 'Edit Profile')

    expect(inputByLabel(wrapper, 'Phone number').element).toHaveProperty('value', '469-555-1234')
  })

  it('keeps verified project history read-only and preserves it after a text save', async () => {
    backend.projects = [
      {
        id: 'project-1',
        projectTitle: 'Accessible Garden',
        organization: 'Example partner',
        projectCategory: 'Engineering',
        semesters: [
          {
            id: 'semester-1',
            term: 'Fall',
            year: 2026,
            status: 'New Project',
            description: 'A verified project.',
            semesterGoals: [],
            skills: [],
          },
        ],
      },
    ]
    const wrapper = await mountPage()

    expect(wrapper.text()).toContain('Accessible Garden')
    await edit(wrapper)
    expect(wrapper.text()).toContain('cannot be manually added or')
    expect(wrapper.findAll('button').some((button) => /add project/i.test(button.text()))).toBe(
      false
    )

    await click(wrapper, 'Save profile')
    expect(wrapper.text()).toContain('Accessible Garden')
    expect(wrapper.text()).toContain('Fall 2026')
  })

  it('uploads a profile picture independently through the upload endpoint', async () => {
    const wrapper = await mountPage()
    await edit(wrapper)

    const modal = await openPhotoEditor(wrapper)
    const payload = photoPayload()
    modal.vm.$emit('save', payload)
    await flushPromises()

    expect(mocks.fetch).toHaveBeenCalledWith('/api/users/upload', {
      method: 'POST',
      body: expect.any(FormData),
    })
    const upload = mocks.fetch.mock.calls.find(([url]) => url === '/api/users/upload')!
    const form = upload[1].body as FormData
    expect(form.get('avatar')).toBeInstanceOf(File)
    expect(form.get('original')).toBeInstanceOf(File)
    expect((form.get('avatar') as File).name).toBe(payload.avatar.name)
    expect((form.get('original') as File).name).toBe(payload.original.name)
    expect(wrapper.get('.profile-avatar img').attributes('src')).toMatch(
      /^\/api\/users\/owner\/profile\?v=\d+$/
    )
    expect(wrapper.findComponent(ProfilePhotoEditorModal).exists()).toBe(false)
    expect(mocks.fetch.mock.calls.filter(([, options]) => options?.method === 'PUT')).toHaveLength(
      0
    )
    expect(wrapper.get('input[name="name"]').element).toHaveProperty('value', 'Changed Owner')
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Profile photo updated',
        color: 'success',
      })
    )
  })

  it('keeps the photo editor open after a failed upload and allows retry', async () => {
    const wrapper = await mountPage()
    await edit(wrapper)
    const modal = await openPhotoEditor(wrapper)
    const payload = photoPayload()

    mocks.fetch.mockRejectedValueOnce(new Error('Upload failed'))
    modal.vm.$emit('save', payload)
    await flushPromises()

    expect(backend.name).toBe('Session Owner')
    expect(wrapper.findComponent(ProfilePhotoEditorModal).exists()).toBe(true)
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Unable to save profile photo',
        color: 'error',
      })
    )
    expect(wrapper.find('.profile-avatar img').exists()).toBe(false)

    modal.vm.$emit('save', payload)
    await flushPromises()
    expect(wrapper.findComponent(ProfilePhotoEditorModal).exists()).toBe(false)
    expect(wrapper.get('.profile-avatar img').attributes('src')).toContain(
      '/api/users/owner/profile?v='
    )
    await click(wrapper, 'Save profile')
    expect(backend.name).toBe('Changed Owner')
  })

  it('uses first and last name and contact fields for a non-student profile', async () => {
    backend = {
      ...backend,
      isEpicsStudent: false,
      graduationYear: '',
      major: '',
      contactEmail: 'work@example.test',
      epicsConnection: 'Sponsor',
    }
    const wrapper = await mountPage()
    await click(wrapper, 'Edit Profile')
    expect(wrapper.find('input[name="major"]').exists()).toBe(false)
    expect(wrapper.get('input[name="firstName"]').element).toHaveProperty('value', 'Session')
    expect(wrapper.get('input[name="lastName"]').element).toHaveProperty('value', 'Owner')
    expect(wrapper.get('select[name="epicsConnection"]').element).toHaveProperty('value', 'Sponsor')
    expect(wrapper.get('input[type="email"][readonly]').element).toHaveProperty(
      'value',
      backend.email
    )
    await wrapper.get('input[name="firstName"]').setValue('New')
    await wrapper.get('input[name="lastName"]').setValue('Sponsor')
    await wrapper.get('input[name="contactEmail"]').setValue('new-work@example.test')
    await wrapper.get('input[name="otherContact"]').setValue('Signal: sponsor')
    await click(wrapper, 'Save profile')
    expect(backend).toMatchObject({
      name: 'New Sponsor',
      isEpicsStudent: false,
      contactEmail: 'new-work@example.test',
      epicsConnection: 'Sponsor',
      otherContact: 'Signal: sponsor',
    })
    await click(wrapper, 'Contact')
    expect(wrapper.find('a[href="mailto:new-work@example.test"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Signal: sponsor')
  })

  it('shows the Contact button for the profile', async () => {
    const wrapper = await mountPage()

    const contact = wrapper.findAll('button').find((button) => button.text() === 'Contact')

    expect(contact).toBeDefined()
  })
})
