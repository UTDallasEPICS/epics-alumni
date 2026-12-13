// @vitest-environment nuxt

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'

import ProfilePage from '../../app/pages/profile.vue'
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

    directoryPublished: false,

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
  await click(wrapper, 'Edit profile')

  await wrapper.get('input[placeholder="Enter your full name"]').setValue(name)
}

async function selectImage(wrapper: VueWrapper) {
  const input = wrapper.get('input[type="file"]')

  Object.defineProperty(input.element, 'files', {
    value: [
      new File(['fixture'], 'avatar.png', {
        type: 'image/png',
      }),
    ],

    configurable: true,
  })

  await input.trigger('change')

  await flushPromises()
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

    await click(wrapper, 'Edit profile')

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

    await click(reloaded, 'Edit profile')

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

    await click(wrapper, 'Edit profile')

    expect(inputByLabel(wrapper, 'Phone number').element).toHaveProperty('value', '469-555-1234')
  })

  it('keeps project editing disabled', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    expect(wrapper.text()).toContain('Project editing is not available yet.')

    const addProject = wrapper.findAll('button').find((button) => button.text() === 'Add project')

    expect(addProject).toBeDefined()

    expect(addProject!.attributes()).toHaveProperty('disabled')
  })

  it('uploads a profile picture through the upload endpoint', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    await selectImage(wrapper)

    await click(wrapper, 'Save profile')

    expect(mocks.fetch).toHaveBeenCalledWith(
      '/api/users/upload',
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
      })
    )

    expect(wrapper.get('.profile-avatar img').attributes('src')).toBe('/api/users/owner/profile')
  })

  it('reports image upload failure separately after profile text saves', async () => {
    const wrapper = await mountPage()

    await edit(wrapper)

    await selectImage(wrapper)

    mocks.fetch
      .mockImplementationOnce(
        async (
          _url: string,
          options: {
            body: object
          }
        ) => {
          backend = {
            ...backend,
            ...options.body,
          }

          return {
            ...backend,
          }
        }
      )
      .mockRejectedValueOnce(new Error('Upload failed'))

    await click(wrapper, 'Save profile')

    expect(backend.name).toBe('Changed Owner')

    expect(wrapper.find('input[type="file"]').exists()).toBe(true)

    expect(wrapper.text()).toContain('avatar.png')

    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Profile saved, image upload failed',

        color: 'error',
      })
    )
  })

  it('shows the Contact button for the profile', async () => {
    const wrapper = await mountPage()

    const contact = wrapper.findAll('button').find((button) => button.text() === 'Contact')

    expect(contact).toBeDefined()
  })
})
