// @vitest-environment nuxt
//
// Component tests for the application shell (app/app.vue).
// The application shell contains the shared EPICS navigation bar
// and renders the current page through <NuxtPage />.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'

import App from '../../app/app.vue'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { clearNuxtData } from '#app'

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  admin: false,
  unseen: false,
  request: vi.fn(async () => ({
    user: {
      id: 'owner',
    },
  })),
}))

mockNuxtImport('navigateTo', () => mocks.navigate)
mockNuxtImport('useRequestFetch', () => () => mocks.request)

registerEndpoint('/api/admin/status', () => ({
  role: mocks.admin ? 'admin' : 'user',
  isAdmin: mocks.admin,
}))
registerEndpoint('/api/notifications/status', () => ({
  hasUnseen: mocks.unseen,
  unseenCount: mocks.unseen ? 1 : 0,
}))

const mounted: VueWrapper[] = []

describe('application shell (app.vue)', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    mocks.navigate.mockClear()
    mocks.admin = false
    mocks.unseen = false
    clearNuxtData()

    mocks.request.mockResolvedValue({
      user: {
        id: 'owner',
      },
    })

    fetchSpy = vi.spyOn(globalThis, 'fetch')
  })

  afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount())

    fetchSpy.mockRestore()
    clearNuxtData()
  })

  it('links the EPICS logo to the home route', async () => {
    const wrapper = await mountSuspended(App, {
      route: '/',
      global: {
        stubs: {
          NuxtPage: true,
        },
      },
    })

    mounted.push(wrapper)

    const homeLink = wrapper.find('a[href="/"]')

    expect(homeLink.exists()).toBe(true)

    const logo = homeLink.find('img[alt="EPICS logo"]')

    expect(logo.exists()).toBe(true)

    expect(logo.attributes('src')).toBe('/images/epics-logo.png')

    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('renders the shared navigation links', async () => {
    const wrapper = await mountSuspended(App, {
      route: '/',
      global: {
        stubs: {
          NuxtPage: true,
        },
      },
    })

    mounted.push(wrapper)

    expect(wrapper.find('[aria-label="Home"]').exists()).toBe(true)

    expect(wrapper.find('[aria-label="People"]').exists()).toBe(true)

    expect(wrapper.find('[aria-label="Projects"]').exists()).toBe(true)

    expect(wrapper.find('[aria-label="Messages"]').exists()).toBe(false)

    expect(wrapper.find('[aria-label="Notifications"]').exists()).toBe(true)

    expect(wrapper.get('[aria-label="Me"]').attributes('href')).toBe('/profile')
    expect(wrapper.find('[aria-label="Admin"]').exists()).toBe(false)
    expect(wrapper.find('input[aria-label="Search"]').exists()).toBe(false)

    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('shows the Admin navigation link only when the status API confirms admin access', async () => {
    mocks.admin = true
    const wrapper = await mountSuspended(App, {
      route: '/',
      global: { stubs: { NuxtPage: true } },
    })
    mounted.push(wrapper)
    await flushPromises()
    expect(wrapper.get('[aria-label="Admin"]').attributes('href')).toBe('/admin')
  })

  it('updates the notification dot when notifications are marked seen', async () => {
    mocks.unseen = true
    const wrapper = await mountSuspended(App, {
      route: '/',
      global: { stubs: { NuxtPage: true } },
    })
    mounted.push(wrapper)
    await flushPromises()
    expect(wrapper.find('[aria-label="New notifications"]').exists()).toBe(true)
    mocks.unseen = false
    window.dispatchEvent(new Event('notifications-updated'))
    await vi.waitFor(() =>
      expect(wrapper.find('[aria-label="New notifications"]').exists()).toBe(false)
    )
  })
})
