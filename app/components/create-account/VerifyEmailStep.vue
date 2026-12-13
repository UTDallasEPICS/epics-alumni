<script setup lang="ts">
  const props = defineProps<{
    email: string
  }>()

  const emit = defineEmits<{
    back: []
    verified: [verificationToken: string]
  }>()

  const toast = useToast()

  const otp = ref<string[]>([])
  const isVerifying = ref(false)
  const isResending = ref(false)
  const verificationError = ref('')

  const canVerify = computed(() => {
    return otp.value.length === 6 && otp.value.every((digit) => /^[0-9]$/.test(digit))
  })

  function getErrorMessage(error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'data' in error &&
      typeof error.data === 'object' &&
      error.data !== null
    ) {
      const data = error.data as {
        statusMessage?: string
        message?: string
      }

      return data.statusMessage || data.message || ''
    }

    if (error instanceof Error) {
      return error.message
    }

    return ''
  }

  async function verifyCode() {
    if (!canVerify.value || isVerifying.value) {
      return
    }

    verificationError.value = ''
    isVerifying.value = true

    try {
      const response = await $fetch<{
        success: boolean
        verificationToken: string
      }>('/api/create-account/verify-otp', {
        method: 'POST',
        body: {
          email: props.email,
          otp: otp.value.join(''),
        },
      })

      verificationError.value = ''

      toast.add({
        title: 'Email verified',
        description: 'Your email has been verified successfully.',
        color: 'success',
      })

      emit('verified', response.verificationToken)
    } catch (error) {
      const message = getErrorMessage(error)
      const lowerMessage = message.toLowerCase()

      if (lowerMessage.includes('too many')) {
        verificationError.value = 'Too many attempts. Please resend a new verification code.'
      } else if (lowerMessage.includes('expired')) {
        verificationError.value = 'This verification code has expired. Please resend a new code.'
      } else if (lowerMessage.includes('no verification request')) {
        verificationError.value = 'No active verification code was found. Please resend a new code.'
      } else if (lowerMessage.includes('already exists')) {
        verificationError.value =
          'An account already exists with this email. Please sign in instead.'
      } else if (lowerMessage.includes('incorrect')) {
        verificationError.value = 'Incorrect verification code. Please try again.'
      } else {
        verificationError.value =
          message || 'We could not verify your email right now. Please try again.'
      }
    } finally {
      isVerifying.value = false
    }
  }

  async function resendCode() {
    if (isResending.value || isVerifying.value) {
      return
    }

    isResending.value = true
    verificationError.value = ''

    try {
      await $fetch('/api/create-account/send-otp', {
        method: 'POST',
        body: {
          email: props.email,
        },
      })

      otp.value = []
      verificationError.value = ''

      toast.add({
        title: 'New code sent',
        description: `A new verification code was sent to ${props.email}.`,
        color: 'success',
      })
    } catch (error) {
      const message = getErrorMessage(error)

      verificationError.value =
        message || 'Unable to resend the verification code. Please try again.'
    } finally {
      isResending.value = false
    }
  }

  function goBack() {
    if (isVerifying.value || isResending.value) {
      return
    }

    verificationError.value = ''
    otp.value = []

    emit('back')
  }
</script>

<template>
  <div class="step">
    <div class="verification-message">
      <div class="verification-icon">
        <span class="material-symbols-outlined"> mark_email_read </span>
      </div>

      <p>
        We sent a six-digit verification code to
        <strong>{{ email }}</strong>
      </p>
    </div>

    <div class="verification-section">
      <label>Verification code</label>

      <UPinInput
        v-model="otp"
        :disabled="isVerifying || isResending"
        :length="6"
        otp
        size="xl"
        class="pin-input"
        @keyup.enter="verifyCode"
      />

      <div v-if="verificationError" class="verification-error">
        <span class="material-symbols-outlined"> error </span>

        <span>
          {{ verificationError }}
        </span>
      </div>

      <div class="resend-row">
        <span>Didn't receive the code?</span>

        <button
          type="button"
          class="resend-link"
          :disabled="isResending || isVerifying"
          @click="resendCode"
        >
          {{ isResending ? 'Sending...' : 'Resend code' }}
        </button>
      </div>
    </div>

    <div class="button-row">
      <button
        type="button"
        class="secondary-button"
        :disabled="isVerifying || isResending"
        @click="goBack"
      >
        <span class="material-symbols-outlined"> arrow_back </span>

        Back
      </button>

      <button
        type="button"
        class="primary-button"
        :disabled="!canVerify || isVerifying || isResending"
        @click="verifyCode"
      >
        <span v-if="isVerifying" class="material-symbols-outlined loading-icon">
          progress_activity
        </span>

        {{ isVerifying ? 'Verifying...' : 'Verify email' }}

        <span v-if="!isVerifying" class="material-symbols-outlined"> arrow_forward </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
  .step {
    display: flex;
    flex-direction: column;

    gap: 28px;
  }

  .verification-message {
    display: flex;
    flex-direction: column;
    align-items: center;

    gap: 14px;

    text-align: center;
  }

  .verification-icon {
    width: 64px;
    height: 64px;

    display: flex;
    align-items: center;
    justify-content: center;

    background-color: #edf5f1;
    color: #154734;

    border-radius: 50%;
  }

  .verification-icon .material-symbols-outlined {
    font-size: 32px;
  }

  .verification-message p {
    max-width: 360px;

    margin: 0;

    color: #66716b;

    font-size: 14px;
    line-height: 1.55;
  }

  .verification-message strong {
    display: block;

    margin-top: 3px;

    color: #202823;

    font-weight: 700;

    overflow-wrap: anywhere;
  }

  .verification-section {
    display: flex;
    flex-direction: column;
    align-items: center;

    gap: 14px;
  }

  .verification-section label {
    color: #202823;

    font-size: 14px;
    font-weight: 600;
  }

  .pin-input {
    display: flex;
    justify-content: center;

    gap: 8px;
  }

  .pin-input :deep(input) {
    width: 48px;
    height: 52px;

    padding: 0;

    background-color: white;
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

  .verification-error {
    max-width: 360px;

    display: flex;
    align-items: flex-start;
    justify-content: center;

    gap: 6px;

    margin: 0;

    color: #b42318;

    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;

    text-align: center;
  }

  .verification-error .material-symbols-outlined {
    flex-shrink: 0;

    margin-top: 1px;

    font-size: 18px;
  }

  .resend-row {
    display: flex;
    align-items: center;
    justify-content: center;

    gap: 5px;

    color: #7b847f;

    font-size: 13px;
  }

  .resend-link {
    padding: 0;

    border: none;

    background: transparent;
    color: #154734;

    font: inherit;
    font-weight: 700;

    text-decoration: underline;
    text-underline-offset: 3px;

    cursor: pointer;
  }

  .resend-link:disabled {
    color: #8d9691;

    cursor: default;
  }

  .button-row {
    display: flex;

    gap: 12px;
  }

  .primary-button,
  .secondary-button {
    height: 52px;

    display: flex;
    align-items: center;
    justify-content: center;

    gap: 8px;

    border-radius: 12px;

    font-size: 16px;
    font-weight: 600;

    cursor: pointer;
  }

  .primary-button {
    flex: 1;

    border: none;

    background-color: #154734;
    color: white;
  }

  .primary-button:hover:not(:disabled) {
    background-color: #1d5a43;
  }

  .primary-button:disabled {
    background-color: #aeb9b3;

    cursor: not-allowed;
  }

  .secondary-button {
    padding: 0 20px;

    border: 1px solid #ccd5d0;

    background-color: white;
    color: #154734;
  }

  .secondary-button:hover:not(:disabled) {
    background-color: #f3f6f4;
  }

  .secondary-button:disabled {
    opacity: 0.6;

    cursor: not-allowed;
  }

  .loading-icon {
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (max-width: 560px) {
    .pin-input {
      gap: 5px;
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
