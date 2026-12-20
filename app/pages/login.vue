<script setup lang="ts">
  import { z } from 'zod'
  import { authClient } from '../utils/auth-client'

  const toast = useToast()

  const isEmailSent = ref(false)
  const isSubmitting = ref(false)
  const isResending = ref(false)
  const helpOpen = ref(false)
  const emailError = ref('')

  // Replace later with the real EPICS support email.
  const supportEmail = 'YOUR-SUPPORT-EMAIL@utdallas.edu'

  const schema = computed(() => {
    if (!isEmailSent.value) {
      return z.object({
        email: z.string().trim().email('Enter a valid email address'),
      })
    }

    return z.object({
      email: z.string().trim().email('Enter a valid email address'),

      otp: z
        .array(z.string().regex(/^[0-9]$/, 'Enter a six-digit code'))
        .length(6, 'Enter all 6 digits'),
    })
  })

  const state = reactive({
    email: '',
    otp: [] as string[],
  })

  watch(
    () => state.email,
    () => {
      emailError.value = ''
    }
  )

  async function handleSubmit() {
    if (isSubmitting.value || isResending.value) {
      return
    }

    const parsed = schema.value.safeParse(state)

    if (!parsed.success) {
      toast.add({
        title: 'Check your details',
        description: parsed.error.issues[0]?.message,
        color: 'error',
      })

      return
    }

    emailError.value = ''
    isSubmitting.value = true

    try {
      state.email = parsed.data.email.trim().toLowerCase()

      if (!isEmailSent.value) {
        const account = await $fetch<{ exists: boolean }>('/api/auth/account-exists', {
          query: {
            email: state.email,
          },
        })

        if (!account.exists) {
          emailError.value =
            'No Alumni Tracker account exists with this email. Create an account to continue.'

          return
        }

        const { error } = await authClient.emailOtp.sendVerificationOtp({
          email: state.email,
          type: 'sign-in',
        })

        if (error) {
          toast.add({
            title: 'Unable to send code',
            description: error.message || 'Please try again.',
            color: 'error',
          })

          return
        }

        isEmailSent.value = true

        toast.add({
          title: 'Code sent',
          description: 'A login code was sent to your email.',
          color: 'success',
        })
      } else {
        const { error } = await authClient.signIn.emailOtp({
          email: state.email,
          otp: state.otp.join(''),
        })

        if (error) {
          toast.add({
            title: 'Unable to sign in',
            description: error.message || 'Check your code and try again.',
            color: 'error',
          })

          return
        }

        await navigateTo('/', {
          external: true,
        })
      }
    } catch {
      toast.add({
        title: 'Connection problem',
        description: 'Please try again. Your sign-in details have been kept.',
        color: 'error',
      })
    } finally {
      isSubmitting.value = false
    }
  }

  async function resendCode() {
    if (isResending.value || isSubmitting.value || !isEmailSent.value || !state.email) {
      return
    }

    isResending.value = true

    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: state.email,
        type: 'sign-in',
      })

      if (error) {
        toast.add({
          title: 'Unable to resend code',
          description: error.message || 'Please try again.',
          color: 'error',
        })

        return
      }

      state.otp = []

      toast.add({
        title: 'New code sent',
        description: 'Check your email for a new verification code.',
        color: 'success',
      })
    } catch {
      toast.add({
        title: 'Unable to resend code',
        description: 'Please try again.',
        color: 'error',
      })
    } finally {
      isResending.value = false
    }
  }

  function changeEmail() {
    if (isSubmitting.value || isResending.value) {
      return
    }

    isEmailSent.value = false
    emailError.value = ''
    state.otp = []
  }
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <div class="brand-section">
        <img src="/images/epics-logo.png" alt="UTDesign EPICS" class="epics-logo-image" />

        <div class="heading">
          <h1>
            {{ isEmailSent ? 'Enter verification code' : 'Welcome back' }}
          </h1>

          <p v-if="!isEmailSent">Sign in to continue to the Alumni Tracker.</p>

          <p v-else class="verification-description">
            We sent a six-digit verification code to
            <strong>{{ state.email }}</strong>
          </p>
        </div>
      </div>

      <UForm :schema="schema" :state="state" class="login-form" @submit="handleSubmit">
        <!-- Email step -->
        <div v-if="!isEmailSent" class="email-step">
          <UFormField name="email" label="Email address" :ui="{ error: 'hidden' }">
            <UInput
              v-model="state.email"
              :disabled="isSubmitting"
              type="email"
              autocomplete="email"
              placeholder="you@example.com"
              size="xl"
              class="w-full"
            />
          </UFormField>

          <p v-if="emailError" class="email-error">
            <span class="material-symbols-outlined"> error </span>

            <span>{{ emailError }}</span>
          </p>

          <button type="button" class="forgot-email-link" @click="helpOpen = true">
            Forgot account email?
          </button>
        </div>

        <!-- Verification step -->
        <div v-else class="verification-section">
          <p class="verification-label">Verification code</p>

          <UPinInput
            v-model="state.otp"
            :disabled="isSubmitting || isResending"
            otp
            :length="6"
            size="xl"
            class="pin-input"
          />

          <div class="resend-row">
            <span>Didn't receive the code?</span>

            <button
              type="button"
              class="resend-link"
              :disabled="isResending || isSubmitting"
              @click="resendCode"
            >
              {{ isResending ? 'Sending...' : 'Resend code' }}
            </button>
          </div>
        </div>

        <!-- Primary action -->
        <UButton
          :loading="isSubmitting"
          :disabled="isSubmitting || isResending"
          type="submit"
          size="xl"
          class="primary-button"
        >
          {{ isEmailSent ? 'Verify and sign in' : 'Send verification code' }}
        </UButton>

        <!-- Change email -->
        <button
          v-if="isEmailSent"
          type="button"
          class="secondary-link"
          :disabled="isSubmitting || isResending"
          @click="changeEmail"
        >
          Use a different email
        </button>
      </UForm>

      <!-- Create account -->
      <template v-if="!isEmailSent">
        <div class="divider">
          <span>or</span>
        </div>

        <div class="create-account-section">
          <p>New to Alumni Tracker?</p>

          <NuxtLink to="/create-account" class="create-account-button"> Create account </NuxtLink>
        </div>
      </template>
    </section>

    <!-- Forgot email modal -->
    <UModal
      v-model:open="helpOpen"
      title="Account email assistance"
      description="Help finding your Alumni Tracker account"
      :ui="{
        content: 'bg-white text-gray-900',
        header: 'bg-white border-b border-gray-200',
        body: 'bg-white',
        title: 'text-gray-900',
        description: 'text-gray-500',
        close: 'text-gray-500 hover:text-gray-900',
      }"
    >
      <template #body>
        <div class="help-content">
          <p>
            If you do not remember which email is connected to your Alumni Tracker account, please
            contact EPICS for assistance.
          </p>

          <a :href="`mailto:${supportEmail}`" class="support-email">
            {{ supportEmail }}
          </a>

          <p class="help-note">
            Please include your name so the EPICS team can help locate your account.
          </p>
        </div>
      </template>
    </UModal>
  </main>
</template>

<style scoped>
  .login-page {
    min-height: 100vh;

    display: grid;
    place-items: center;

    padding: 48px 24px;

    background: linear-gradient(180deg, #f6f7f6 0%, #eef1ef 100%);
  }

  .login-card {
    width: min(100%, 520px);

    padding: 44px 50px 40px;

    background: #ffffff;

    border: 1px solid #d8ddda;
    border-radius: 20px;

    box-shadow: 0 18px 50px rgb(0 0 0 / 8%);
  }

  /* Brand */

  .brand-section {
    text-align: center;
  }

  .epics-logo-image {
    display: block;

    width: 150px;
    max-width: 100%;
    height: auto;

    margin: 0 auto 26px;

    object-fit: contain;
  }

  .heading h1 {
    margin: 0;

    color: #173f32;

    font-size: 2rem;
    font-weight: 750;
    line-height: 1.15;
  }

  .heading p {
    max-width: 360px;

    margin: 12px auto 0;

    color: #66706b;

    font-size: 0.98rem;
    line-height: 1.55;
  }

  .heading strong {
    display: block;

    margin-top: 3px;

    color: #173f32;

    font-weight: 750;

    overflow-wrap: anywhere;
  }

  .verification-description {
    max-width: 340px;
  }

  /* Form */

  .login-form {
    display: grid;
    gap: 20px;

    margin-top: 30px;
  }

  .login-form :deep(label) {
    color: #2f3834;

    font-size: 0.9rem;
    font-weight: 700;
  }

  .login-form :deep(input) {
    background: #ffffff;
    color: #1f2925;

    border: 1px solid #cfd6d2;
    border-radius: 8px;
  }

  .login-form :deep(input::placeholder) {
    color: #8a948f;
  }

  .login-form :deep(input:focus) {
    border-color: #154734;

    box-shadow: 0 0 0 2px rgb(21 71 52 / 12%);
  }

  /* Email */

  .email-step {
    display: grid;
    gap: 9px;
  }

  .email-error {
    display: flex;
    align-items: flex-start;

    gap: 6px;

    margin: 0;

    color: #b42318;

    font-size: 0.86rem;
    line-height: 1.4;
  }

  .email-error .material-symbols-outlined {
    flex-shrink: 0;

    margin-top: 1px;

    font-size: 18px;
  }

  .forgot-email-link {
    width: fit-content;

    padding: 0;
    margin: 0;

    border: 0;

    background: transparent;

    color: #154734;

    font-size: 0.86rem;
    font-weight: 650;

    text-decoration: underline;
    text-underline-offset: 3px;

    cursor: pointer;
  }

  .forgot-email-link:hover {
    color: #38634f;
  }

  /* Verification */

  .verification-section {
    display: grid;

    justify-items: center;

    gap: 13px;

    padding: 4px 0 2px;
  }

  .verification-label {
    margin: 0;

    color: #39433e;

    font-size: 0.92rem;
    font-weight: 700;

    text-align: center;
  }

  .pin-input {
    display: flex;

    justify-content: center;

    gap: 10px;
  }

  .pin-input :deep(input) {
    width: 48px;
    height: 52px;

    padding: 0;

    background: #ffffff;

    color: #173f32;

    border: 1.5px solid #aeb8b3;
    border-radius: 10px;

    font-size: 1.2rem;
    font-weight: 700;

    text-align: center;
  }

  .pin-input :deep(input:focus) {
    border-color: #154734;

    box-shadow: 0 0 0 3px rgb(21 71 52 / 10%);
  }

  /* Resend */

  .resend-row {
    display: flex;

    align-items: center;
    justify-content: center;

    gap: 5px;

    color: #7b847f;

    font-size: 0.88rem;
  }

  .resend-link {
    padding: 0;

    border: 0;

    background: transparent;

    color: #154734;

    font-size: 0.88rem;
    font-weight: 700;

    text-decoration: underline;
    text-underline-offset: 3px;

    cursor: pointer;
  }

  .resend-link:hover {
    color: #38634f;
  }

  .resend-link:disabled {
    color: #8d9691;

    cursor: default;
  }

  /* Main button */

  .primary-button {
    width: 100%;
    min-height: 48px;

    justify-content: center;

    background: #154734;
    color: #ffffff;

    border-radius: 10px;

    font-weight: 750;

    box-shadow: 0 8px 18px rgb(21 71 52 / 16%);
  }

  .primary-button:hover {
    background: #38634f;
  }

  /* Different email */

  .secondary-link {
    width: fit-content;

    margin: -2px auto 0;
    padding: 0;

    border: 0;

    background: transparent;

    color: #7b847f;

    font-size: 0.88rem;
    font-weight: 600;

    text-decoration: underline;
    text-underline-offset: 3px;

    cursor: pointer;
  }

  .secondary-link:hover {
    color: #4f5853;
  }

  /* Divider */

  .divider {
    display: flex;

    align-items: center;

    gap: 14px;

    margin: 30px 0 24px;

    color: #8a928e;

    font-size: 0.84rem;
  }

  .divider::before,
  .divider::after {
    content: '';

    flex: 1;

    height: 1px;

    background: #dfe3e1;
  }

  /* Create account */

  .create-account-section {
    text-align: center;
  }

  .create-account-section p {
    margin: 0 0 13px;

    color: #626b67;

    font-size: 0.9rem;
  }

  .create-account-button {
    display: flex;

    align-items: center;
    justify-content: center;

    width: 100%;
    min-height: 46px;

    border: 1.5px solid #154734;
    border-radius: 10px;

    background: #ffffff;

    color: #154734;

    font-size: 0.95rem;
    font-weight: 750;

    text-decoration: none;

    transition:
      background-color 0.15s ease,
      color 0.15s ease;
  }

  .create-account-button:hover {
    background: #f1f6f3;
  }

  /* Help modal */

  .help-content {
    display: grid;

    gap: 16px;

    color: #3f4844;

    font-size: 0.95rem;
    line-height: 1.55;
  }

  .help-content p {
    margin: 0;
  }

  .support-email {
    width: fit-content;

    color: #154734;

    font-size: 1rem;
    font-weight: 750;

    text-decoration: underline;
    text-underline-offset: 3px;

    overflow-wrap: anywhere;
  }

  .support-email:hover {
    color: #38634f;
  }

  .help-note {
    color: #737d78;

    font-size: 0.86rem;
  }

  /* Mobile */

  @media (max-width: 560px) {
    .login-page {
      padding: 28px 16px;
    }

    .login-card {
      padding: 36px 24px 30px;

      border-radius: 16px;
    }

    .epics-logo-image {
      width: 140px;

      margin-bottom: 22px;
    }

    .heading h1 {
      font-size: 1.7rem;
    }

    .pin-input {
      gap: 6px;
    }

    .pin-input :deep(input) {
      width: 42px;
      height: 48px;
    }

    .resend-row {
      flex-wrap: wrap;
    }
  }
</style>
