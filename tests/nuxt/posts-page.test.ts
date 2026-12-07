// @vitest-environment nuxt
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import Home from '../../app/pages/index.vue'

const mocks = vi.hoisted(() => ({ refresh: vi.fn(), publish: vi.fn(), toast: vi.fn() }))
mockNuxtImport('useFetch', () => () => ({
  data: ref([
    {
      id: 'post-1',
      caption: '<script>plain text</script>',
      authorName: 'Another Student',
      createdAt: '2026-12-06T12:00:00.000Z',
      imageUrl: '/api/posts/post-1/image',
      canDelete: false,
    },
    {
      id: 'my-post',
      caption: 'My project',
      authorName: 'Me',
      createdAt: '2026-12-06T12:00:00.000Z',
      imageUrl: '/api/posts/my-post/image',
      canDelete: true,
    },
  ]),
  status: ref('success'),
  error: ref(null),
  refresh: mocks.refresh,
}))
mockNuxtImport('useToast', () => () => ({ add: mocks.toast }))
mockNuxtImport('$fetch', () => mocks.publish)

beforeEach(() => {
  vi.clearAllMocks()
  mocks.publish.mockResolvedValue({ id: 'new-post' })
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('home page posting', { timeout: 30000 }, () => {
  it('renders another member’s post and escapes caption markup', async () => {
    const wrapper = await mountSuspended(Home)
    expect(wrapper.text()).toContain('Another Student')
    expect(wrapper.find('.post-caption').text()).toBe('<script>plain text</script>')
    expect(wrapper.find('article script').exists()).toBe(false)
    expect(wrapper.find('article img').attributes('src')).toBe('/api/posts/post-1/image')
    wrapper.unmount()
  })

  it('opens the composer and publishes a picture with its caption', async () => {
    const wrapper = await mountSuspended(Home)
    await wrapper.get('.post-button').trigger('click')
    const file = new File(['picture'], 'board.png', { type: 'image/png' })
    Object.defineProperty(wrapper.get('input[type=file]').element, 'files', {
      value: [file],
      configurable: true,
    })
    await wrapper.get('input[type=file]').trigger('change')
    await wrapper.get('textarea').setValue('Our project board')
    expect(wrapper.find('.post-form img').attributes('src')).toBe('blob:preview')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(mocks.publish).toHaveBeenCalledWith('/api/posts', {
      method: 'POST',
      body: expect.any(FormData),
    })
    const body = mocks.publish.mock.calls[0]![1].body as FormData
    expect(body.get('caption')).toBe('Our project board')
    expect(body.get('image')).toBeInstanceOf(File)
    expect(mocks.refresh).toHaveBeenCalled()
    expect(wrapper.find('form').exists()).toBe(false)
    wrapper.unmount()
  })

  it('only shows delete on owned posts and waits for confirmation', async () => {
    const wrapper = await mountSuspended(Home)
    expect(wrapper.findAll('button[aria-label="Delete post"]')).toHaveLength(1)
    await wrapper.get('button[aria-label="Delete post"]').trigger('click')
    expect(mocks.publish).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('This cannot be undone.')
    await wrapper.get('.delete-confirmation .cancel-button').trigger('click')
    expect(wrapper.find('.delete-confirmation').exists()).toBe(false)
    expect(mocks.publish).not.toHaveBeenCalled()
    await wrapper.get('button[aria-label="Delete post"]').trigger('click')
    await wrapper.get('.delete-confirmation .delete-button').trigger('click')
    await flushPromises()
    expect(mocks.publish).toHaveBeenCalledWith('/api/posts/my-post', { method: 'DELETE' })
    expect(wrapper.findAll('article')).toHaveLength(1)
    expect(wrapper.text()).toContain('Another Student')
    expect(mocks.refresh).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('keeps a post visible when deletion fails', async () => {
    mocks.publish.mockRejectedValue({ data: { statusMessage: 'Please try again.' } })
    const wrapper = await mountSuspended(Home)
    await wrapper.get('button[aria-label="Delete post"]').trigger('click')
    await wrapper.get('.delete-confirmation .delete-button').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('article')).toHaveLength(2)
    expect(wrapper.find('.delete-confirmation').exists()).toBe(true)
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Could not delete post', color: 'error' })
    )
    wrapper.unmount()
  })

  it('preserves the draft after a failed upload', async () => {
    mocks.publish.mockRejectedValue({ data: { statusMessage: 'Please try again.' } })
    const wrapper = await mountSuspended(Home)
    await wrapper.get('.post-button').trigger('click')
    Object.defineProperty(wrapper.get('input[type=file]').element, 'files', {
      value: [new File(['picture'], 'board.png', { type: 'image/png' })],
      configurable: true,
    })
    await wrapper.get('input[type=file]').trigger('change')
    await wrapper.get('textarea').setValue('Keep my caption')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('Keep my caption')
    expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ color: 'error' }))
    expect(mocks.refresh).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})

vi.mock('../../app/utils/auth-client', () => ({
  authClient: {
    useSession: () => ({ data: ref({ user: { id: 'test-student' } }) }),
  },
}))
