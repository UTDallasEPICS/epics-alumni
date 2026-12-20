// @vitest-environment nuxt
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#app'
import DirectoryPage from '../../app/pages/people/index.vue'
import DetailPage from '../../app/pages/people/[id].vue'
import type { PeopleDirectoryEntry, PublicPeopleProfileEntry } from '../../shared/people'

const mocks = vi.hoisted(() => ({
  api: vi.fn(),
  navigate: vi.fn(),
  route: { query: {} as Record<string, string>, params: { id: 'owner' }, fullPath: '/people' },
}))
mockNuxtImport('useRoute', () => () => mocks.route)
mockNuxtImport('navigateTo', () => mocks.navigate)
mockNuxtImport('useRequestFetch', () => () => (url: string, options?: unknown) => {
  if (url === '/api/auth/get-session') return Promise.resolve({ user: { id: 'owner' } })
  if (url === '/api/profile') return Promise.resolve({ onboarding: { completed: true } })
  return mocks.api(url, options)
})
const entry: PeopleDirectoryEntry = {
  id: 'owner',
  name: 'Ada Alumni',
  personType: 'alumni',
  isEpicsStudent: true,
  isMentor: false,
  epicsConnection: null,
  major: 'CS',
  company: 'Acme',
  jobTitle: 'Engineer',
  graduationYear: 2026,
  biography: 'A biography',
  linkedinUrl: null,
  githubUrl: 'https://github.com/ada',
  websiteUrl: null,
  imageUrl: null,
}
const detail: PublicPeopleProfileEntry = {
  ...entry,
  contactEmail: null,
  phoneNumber: null,
  discord: null,
  otherContact: null,
  projects: [],
}
const page = (entries = [entry]) => ({
  data: entries,
  pagination: {
    page: 1,
    limit: 60,
    total: 61,
    totalPages: 2,
    hasNextPage: true,
    hasPreviousPage: false,
  },
})
let wrapper: VueWrapper
beforeEach(() => {
  mocks.route = reactive({ query: {}, params: { id: 'owner' }, fullPath: '/people' })
  mocks.api.mockReset().mockResolvedValue(page())
  mocks.navigate.mockClear()
})
afterEach(() => {
  wrapper?.unmount()
  clearNuxtData()
})
async function click(label: string) {
  const button = wrapper.findAll('button').find((item) => item.text() === label)!
  expect(button).toBeDefined()
  await button.trigger('click')
  await flushPromises()
}
describe('People directory frontend', () => {
  it('loads the existing API, renders public cards and detail links, and honors pagination', async () => {
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    expect(mocks.api).toHaveBeenCalledWith('/api/people', {
      query: { q: '', types: '', page: 1, limit: 60, sort: 'name_asc' },
    })
    expect(wrapper.text()).toContain('Ada Alumni')
    const card = wrapper.get('[role="link"][aria-label="View Ada Alumni\'s profile"]')
    expect(card.text()).toContain('Ada Alumni')
    await card.trigger('keydown', { key: 'Enter' })
    expect(mocks.navigate).toHaveBeenCalledWith('/people/owner')
    expect(wrapper.text()).toContain('Page 1 of 2')
    expect(
      wrapper
        .findAll('button')
        .find((button) => button.text() === 'Previous')!
        .attributes()
    ).toHaveProperty('disabled')
    await click('Next')
    expect(mocks.navigate).toHaveBeenCalledWith({ path: '/people', query: { page: '2' } })
  })
  it('preserves query filters on refresh and resets pagination on a new search', async () => {
    mocks.route.query = { q: 'Ada', types: 'alumni', page: '2', sort: 'name_desc', limit: '20' }
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    expect(wrapper.get('input[aria-label="Search profiles"]').element).toHaveProperty(
      'value',
      'Ada'
    )
    expect(wrapper.get('#profile-type').element).toHaveProperty('value', 'alumni')
    expect(mocks.api).toHaveBeenCalledWith('/api/people', {
      query: { q: 'Ada', types: 'alumni', page: 2, sort: 'name_desc', limit: 20 },
    })
    expect(wrapper.get('.group-heading').text()).toBe('Alumni')
    await wrapper.get('input[aria-label="Search profiles"]').setValue('Grace')
    await vi.waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({
        path: '/people',
        query: { q: 'Grace', types: 'alumni', sort: 'name_desc', limit: '20' },
      })
    )
  })

  it('restores browser navigation without resetting its filters or page', async () => {
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    mocks.navigate.mockClear()
    mocks.route.query = { q: 'Ada', types: 'alumni', page: '2', sort: 'name_desc' }
    mocks.route.fullPath = '/people?q=Ada&types=alumni&page=2&sort=name_desc'
    await flushPromises()
    expect(wrapper.get('#profile-type').element).toHaveProperty('value', 'alumni')
    expect(wrapper.get('#profile-sort').element).toHaveProperty('value', 'name_desc')
    expect(wrapper.get('input[aria-label="Search profiles"]').element).toHaveProperty(
      'value',
      'Ada'
    )
    expect(mocks.api).toHaveBeenLastCalledWith('/api/people', {
      query: { q: 'Ada', types: 'alumni', page: 2, sort: 'name_desc', limit: 60 },
    })
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(mocks.navigate).not.toHaveBeenCalled()
  })

  it('resets the page when changing the profile type', async () => {
    mocks.route.query = { page: '2', q: 'Ada' }
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    await wrapper.get('#profile-type').setValue('mentor')
    await flushPromises()
    expect(mocks.navigate).toHaveBeenCalledWith({
      path: '/people',
      query: { q: 'Ada', types: 'mentor' },
    })
  })
  it('renders an empty publication-gated response without inventing profiles', async () => {
    mocks.api.mockResolvedValue({
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    })
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    expect(wrapper.text()).toContain('No profiles found')
    expect(wrapper.find('.people-grid .profile-card').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Profile directory pages"]').exists()).toBe(false)
  })
  it('handles errors and retries', async () => {
    mocks.api.mockRejectedValueOnce(new Error('Offline'))
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    expect(wrapper.text()).toContain('Unable to load profiles')
    await click('Retry')
    expect(wrapper.text()).toContain('Ada Alumni')
  })
  it('validates filters and avoids requesting an invalid URL query', async () => {
    mocks.route.query = { page: 'NaN' }
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    expect(mocks.api).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('directory filters are invalid')
    expect(mocks.navigate).not.toHaveBeenCalled()
  })
  it('shows loading and hides the old results while a route query changes', async () => {
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    let resolve!: (value: ReturnType<typeof page>) => void
    mocks.api.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done
      })
    )
    mocks.route.query = { q: 'Grace' }
    mocks.route.fullPath = '/people?q=Grace'
    await flushPromises()
    expect(wrapper.text()).toContain('Loading profiles')
    expect(wrapper.text()).not.toContain('Ada Alumni')
    resolve(page([{ ...entry, name: 'Grace Alumni' }]))
    await flushPromises()
    expect(wrapper.text()).toContain('Grace Alumni')
  })
  it('redirects when the API reports session expiry', async () => {
    mocks.api.mockRejectedValue({ statusCode: 401 })
    wrapper = await mountSuspended(DirectoryPage, { route: '/people' })
    expect(mocks.navigate).toHaveBeenCalledWith('/login', { replace: true })
  })
})

describe('People detail frontend', () => {
  it('loads only the public detail endpoint and renders safe professional links', async () => {
    mocks.api.mockResolvedValue({ ...detail, websiteUrl: 'javascript:alert(1)' })
    wrapper = await mountSuspended(DetailPage, { route: '/people/owner' })
    expect(mocks.api).toHaveBeenCalledWith('/api/people/owner', undefined)
    expect(wrapper.text()).toContain(entry.biography)
    await click('Contact')
    const modal = document.body.querySelector('.contact-modal')!
    expect(modal).not.toBeNull()
    const link = modal.querySelector('a[href="https://github.com/ada"]')!
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    expect(modal.querySelector('a[href^="javascript:"]')).toBeNull()
    expect(modal.querySelector('a[href^="mailto:"]')).toBeNull()
  })
  it('shows mentor history and extra contact without exposing an account email', async () => {
    mocks.api.mockResolvedValue({
      ...detail,
      personType: 'mentor',
      isMentor: true,
      isEpicsStudent: false,
      major: null,
      graduationYear: null,
      contactEmail: 'work@example.test',
      otherContact: 'Signal: example',
      projects: [
        {
          id: 'semester-1',
          projectTitle: 'Accessible Garden',
          organization: 'Example partner',
          projectCategory: 'Engineering',
          term: 'Fall',
          year: 2026,
          status: 'New Project',
          description: 'Verified mentoring.',
          participationRole: 'mentor',
        },
      ],
    })
    wrapper = await mountSuspended(DetailPage, { route: '/people/owner' })
    expect(wrapper.get('.project-card').text()).toContain('Accessible Garden')
    expect(wrapper.get('.project-role').text()).toBe('Mentor')
    expect(wrapper.find('.class-year').exists()).toBe(false)
    await click('Contact')
    const modal = document.body.querySelector('.contact-modal')!
    expect(modal.textContent).toContain('Signal: example')
    expect(modal.querySelectorAll('a[href^="mailto:"]')).toHaveLength(1)
    expect(modal.querySelector('a[href="mailto:work@example.test"]')).not.toBeNull()
  })
  it('treats unpublished and missing profiles as unavailable without private API fallback', async () => {
    mocks.api.mockRejectedValue({ statusCode: 404 })
    wrapper = await mountSuspended(DetailPage, { route: '/people/owner' })
    expect(wrapper.text()).toContain('Profile unavailable')
    expect(wrapper.find('article').exists()).toBe(false)
    expect(mocks.api).toHaveBeenCalledTimes(1)
  })
  it('validates IDs before making a request', async () => {
    mocks.route.params.id = '../private'
    wrapper = await mountSuspended(DetailPage, { route: '/people/owner' })
    expect(wrapper.text()).toContain('Profile unavailable')
    expect(mocks.api).not.toHaveBeenCalled()
  })
  it('retries a transient detail error', async () => {
    mocks.api.mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(detail)
    wrapper = await mountSuspended(DetailPage, { route: '/people/owner' })
    await click('Retry profile')
    expect(wrapper.text()).toContain('Ada Alumni')
  })
})
