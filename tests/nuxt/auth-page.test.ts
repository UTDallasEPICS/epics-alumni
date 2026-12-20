// @vitest-environment nuxt
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import loginPage from '../../app/pages/login.vue'

const mocks = vi.hoisted(() => ({
  account: vi.fn(),
  send: vi.fn(),
  signIn: vi.fn(),
  toast: vi.fn(),
  navigate: vi.fn(),
  request: vi.fn(async () => null),
}))
mockNuxtImport('useToast', () => () => ({ add: mocks.toast }))
mockNuxtImport('navigateTo', () => mocks.navigate)
mockNuxtImport('useRequestFetch', () => () => mocks.request)
vi.mock('#build/fetch', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ofetch')>()
  return {
    ...actual,
    $fetch: (...args: Parameters<typeof actual.$fetch>) =>
      args[0] === '/api/auth/account-exists' ? mocks.account(...args) : actual.$fetch(...args),
  }
})
vi.mock('../../app/utils/auth-client', () => ({
  authClient: { emailOtp: { sendVerificationOtp: mocks.send }, signIn: { emailOtp: mocks.signIn } },
}))
let wrapper: VueWrapper
beforeEach(() => {
  mocks.account.mockReset().mockResolvedValue({ exists: true })
  mocks.send.mockReset().mockResolvedValue({ error: null })
  mocks.signIn.mockReset().mockResolvedValue({ error: null })
  mocks.toast.mockClear()
  mocks.navigate.mockClear()
})
afterEach(() => wrapper?.unmount())
async function mount() {
  wrapper = await mountSuspended(loginPage, { route: '/login' })
  await wrapper.get('input[type="email"]').setValue('owner@example.test')
}
async function submit() {
  wrapper.findComponent({ name: 'UForm' }).vm.$emit('submit')
  await flushPromises()
}
async function code(value = ['1', '2', '3', '4', '5', '6']) {
  wrapper.findComponent({ name: 'UPinInput' }).vm.$emit('update:modelValue', value)
  await flushPromises()
}
describe('existing OTP login UI', () => {
  it('sends an OTP, verifies it, and navigates to the authenticated home route', async () => {
    await mount()
    await submit()
    expect(mocks.account).toHaveBeenCalledWith('/api/auth/account-exists', {
      query: { email: 'owner@example.test' },
    })
    expect(mocks.send).toHaveBeenCalledWith({ email: 'owner@example.test', type: 'sign-in' })
    await code()
    await submit()
    expect(mocks.signIn).toHaveBeenCalledWith({ email: 'owner@example.test', otp: '123456' })
    expect(mocks.navigate).toHaveBeenCalledWith('/', { external: true })
  })
  it('retains the email and allows retry after network failure', async () => {
    await mount()
    mocks.send.mockRejectedValueOnce(new Error('Offline'))
    await submit()
    expect(wrapper.get('input[type="email"]').element).toHaveProperty('value', 'owner@example.test')
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Connection problem' })
    )
    await submit()
    expect(wrapper.text()).toContain('six-digit verification code')
  })
  it('does not navigate on a rejected code and permits retry', async () => {
    await mount()
    await submit()
    await code()
    mocks.signIn.mockResolvedValueOnce({ error: { message: 'Invalid code' } })
    await submit()
    expect(mocks.navigate).not.toHaveBeenCalledWith('/', { external: true })
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Invalid code', color: 'error' })
    )
    await submit()
    expect(mocks.navigate).toHaveBeenCalledWith('/', { external: true })
  })
  it('rejects incomplete codes before contacting authentication', async () => {
    await mount()
    await submit()
    await code(['1', '2'])
    await submit()
    expect(mocks.signIn).not.toHaveBeenCalled()
  })
  it('prevents duplicate sends while a request is pending', async () => {
    await mount()
    let resolve!: (value: { error: null }) => void
    mocks.send.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done
      })
    )
    await submit()
    await submit()
    expect(mocks.send).toHaveBeenCalledTimes(1)
    expect(wrapper.get('input[type="email"]').attributes()).toHaveProperty('disabled')
    resolve({ error: null })
    await flushPromises()
  })
})

it('keeps the email step on delivery failure and allows a successful retry', async () => {
  await mount()
  mocks.send.mockResolvedValueOnce({
    error: {
      code: 'OTP_DELIVERY_UNAVAILABLE',
      message: 'Unable to send sign-in email. Please try again.',
    },
  })
  await submit()
  expect(wrapper.find('input[type="email"]').exists()).toBe(true)
  expect(wrapper.findComponent({ name: 'UPinInput' }).exists()).toBe(false)
  expect(mocks.toast).toHaveBeenCalledWith(
    expect.objectContaining({
      title: 'Unable to send code',
      description: 'Unable to send sign-in email. Please try again.',
      color: 'error',
    })
  )
  expect(mocks.navigate).not.toHaveBeenCalled()
  await submit()
  expect(wrapper.findComponent({ name: 'UPinInput' }).exists()).toBe(true)
})

it('does not send an OTP when the account does not exist', async () => {
  await mount()
  mocks.account.mockResolvedValueOnce({ exists: false })
  await submit()
  expect(wrapper.text()).toContain('No Alumni Tracker account exists')
  expect(wrapper.findComponent({ name: 'UPinInput' }).exists()).toBe(false)
  expect(mocks.send).not.toHaveBeenCalled()
  expect(mocks.navigate).not.toHaveBeenCalled()
})

it('allows retry when the account lookup service fails', async () => {
  await mount()
  mocks.account.mockRejectedValueOnce(new Error('Offline'))
  await submit()
  expect(mocks.send).not.toHaveBeenCalled()
  expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Connection problem' }))
  await submit()
  expect(mocks.send).toHaveBeenCalledTimes(1)
  expect(wrapper.findComponent({ name: 'UPinInput' }).exists()).toBe(true)
})

it('resends a code and prevents sign-in while resending', async () => {
  await mount()
  await submit()
  await code()
  let resolve!: (value: { error: null }) => void
  mocks.send.mockReturnValueOnce(
    new Promise((done) => {
      resolve = done
    })
  )
  await wrapper.get('button.resend-link').trigger('click')
  await flushPromises()
  try {
    await submit()
    expect(mocks.signIn).not.toHaveBeenCalled()
    expect(mocks.send).toHaveBeenCalledTimes(2)
  } finally {
    resolve({ error: null })
    await flushPromises()
  }
  await submit()
  expect(mocks.signIn).not.toHaveBeenCalled()
  await code()
  await submit()
  expect(mocks.signIn).toHaveBeenCalledTimes(1)
})
