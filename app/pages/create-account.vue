<script setup lang="ts">
  import AccountInfoStep from '~/components/create-account/AccountInfoStep.vue'

  type ProjectHistoryItem = {
    projectTitle: string
    term: string
    year: number
  }

  type CreateAccountStep =
    | 'epics-status'
    | 'account-info'
    | 'verify-email'
    | 'email-verified'
    | 'project-link'
    | 'profile-info'
    | 'review'

  const toast = useToast()

  const currentStep = ref<CreateAccountStep>('epics-status')

  const isSendingOtp = ref(false)
  const emailVerified = ref(false)
  const verificationToken = ref('')
  const isCreatingAccount = ref(false)

  const accountEmailError = ref('')

  const form = reactive({
    isEpicsStudent: null as boolean | null,

    firstName: '',
    lastName: '',
    email: '',

    matchedRosterPersonId: null as string | null,
    matchedUtdId: '',
    matchedFirstName: '',
    matchedLastName: '',
    matchedProjects: [] as ProjectHistoryItem[],

    major: '',
    graduationYear: '',

    contactEmail: '',
    company: '',
    jobTitle: '',
    epicsConnection: '',

    phoneNumber: '',
    discord: '',
    linkedinUrl: '',
    githubUrl: '',
    websiteUrl: '',
    bio: '',
  })

  const totalSteps = computed(() => {
    return form.isEpicsStudent === true ? 6 : 5
  })

  const stepNumber = computed(() => {
    switch (currentStep.value) {
      case 'epics-status':
        return 1

      case 'account-info':
        return 2

      case 'verify-email':
      case 'email-verified':
        return 3

      case 'project-link':
        return 4

      case 'profile-info':
        return form.isEpicsStudent === true ? 5 : 4

      case 'review':
        return form.isEpicsStudent === true ? 6 : 5

      default:
        return 1
    }
  })

  const progressPercent = computed(() => {
    return Math.round((stepNumber.value / totalSteps.value) * 100)
  })

  const stepTitle = computed(() => {
    switch (currentStep.value) {
      case 'epics-status':
        return 'Create your account'

      case 'account-info':
        return 'Tell us who you are'

      case 'verify-email':
        return 'Verify your email'

      case 'email-verified':
        return 'Email verified'

      case 'project-link':
        return 'Link your EPICS project history'

      case 'profile-info':
        return 'Tell us about yourself'

      case 'review':
        return 'Review your information'

      default:
        return 'Create your account'
    }
  })

  const stepDescription = computed(() => {
    switch (currentStep.value) {
      case 'epics-status':
        return 'First, tell us whether you are currently or have previously been an EPICS student.'

      case 'account-info':
        return 'Enter your name and the email you would like to use for your Alumni Tracker account.'

      case 'verify-email':
        return 'Verify that you have access to this email before continuing.'

      case 'email-verified':
        return 'Your email has been successfully verified.'

      case 'project-link':
        return 'Enter your UTD ID so we can find your existing EPICS project history.'

      case 'profile-info':
        return form.isEpicsStudent === true
          ? 'Add your graduation year and any profile or contact information you would like to share.'
          : 'Add any professional or contact information you would like to share.'

      case 'review':
        return 'Make sure everything looks correct before creating your Alumni Tracker account.'

      default:
        return ''
    }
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

  function goToAccountInfo() {
    if (form.isEpicsStudent === null) {
      return
    }

    accountEmailError.value = ''

    currentStep.value = 'account-info'
  }

  function goBackToEpicsStatus() {
    accountEmailError.value = ''

    currentStep.value = 'epics-status'
  }

  async function continueFromAccountInfo() {
    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.email.trim() ||
      isSendingOtp.value
    ) {
      return
    }

    accountEmailError.value = ''

    isSendingOtp.value = true

    try {
      const email = form.email.trim().toLowerCase()

      await $fetch('/api/create-account/send-otp', {
        method: 'POST',

        body: {
          email,
        },
      })

      form.firstName = form.firstName.trim()
      form.lastName = form.lastName.trim()
      form.email = email

      emailVerified.value = false
      verificationToken.value = ''

      currentStep.value = 'verify-email'

      toast.add({
        title: 'Code sent',
        description: `A verification code was sent to ${form.email}.`,
        color: 'success',
      })
    } catch (error) {
      const message = getErrorMessage(error)

      if (message === 'An account with this email already exists. Please sign in instead.') {
        accountEmailError.value = message
        return
      }

      toast.add({
        title: 'Unable to send verification code',
        description:
          message ||
          'A connection problem occurred. Your information has been kept. Please try again.',
        color: 'error',
      })
    } finally {
      isSendingOtp.value = false
    }
  }

  function goBackToAccountInfo() {
    emailVerified.value = false
    verificationToken.value = ''

    accountEmailError.value = ''

    currentStep.value = 'account-info'
  }

  function handleEmailVerified(token: string) {
    verificationToken.value = token
    emailVerified.value = true

    currentStep.value = 'email-verified'
  }

  function continueAfterVerification() {
    if (!emailVerified.value || !verificationToken.value) {
      return
    }

    if (form.isEpicsStudent === true) {
      currentStep.value = 'project-link'

      return
    }

    currentStep.value = 'profile-info'
  }

  function goBackFromProjectLink() {
    currentStep.value = 'email-verified'
  }

  function handleProjectConfirmed(value: {
    rosterPersonId: string
    utdId: string
    firstName: string
    lastName: string
    projects: ProjectHistoryItem[]
  }) {
    form.matchedRosterPersonId = value.rosterPersonId

    form.matchedUtdId = value.utdId

    form.matchedFirstName = value.firstName

    form.matchedLastName = value.lastName

    form.matchedProjects = value.projects

    toast.add({
      title: 'EPICS history confirmed',
      description:
        'Your EPICS record has been selected. It will not be linked until you finish creating your account.',
      color: 'success',
    })

    currentStep.value = 'profile-info'
  }

  function skipProjectLink() {
    form.matchedRosterPersonId = null
    form.matchedUtdId = ''
    form.matchedFirstName = ''
    form.matchedLastName = ''
    form.matchedProjects = []

    toast.add({
      title: 'EPICS history skipped',
      description: 'You can continue creating your account and link your EPICS history later.',
      color: 'success',
    })

    currentStep.value = 'profile-info'
  }

  function goBackFromProfileInfo() {
    if (form.isEpicsStudent === true) {
      currentStep.value = 'project-link'

      return
    }

    currentStep.value = 'email-verified'
  }

  function continueFromProfileInfo() {
    currentStep.value = 'review'
  }

  function goBackFromReview() {
    if (isCreatingAccount.value) {
      return
    }

    currentStep.value = 'profile-info'
  }

  async function createAccount() {
    if (
      isCreatingAccount.value ||
      !emailVerified.value ||
      !verificationToken.value ||
      form.isEpicsStudent === null ||
      (form.isEpicsStudent === true && !form.graduationYear.trim())
    ) {
      return
    }

    isCreatingAccount.value = true

    try {
      await $fetch('/api/create-account', {
        method: 'POST',

        body: {
          isEpicsStudent: form.isEpicsStudent,

          firstName: form.firstName,

          lastName: form.lastName,

          email: form.email,

          verificationToken: verificationToken.value,

          matchedRosterPersonId: form.matchedRosterPersonId,

          major: form.major,

          graduationYear: form.graduationYear,

          contactEmail: form.contactEmail,

          company: form.company,

          jobTitle: form.jobTitle,

          epicsConnection: form.epicsConnection,

          phoneNumber: form.phoneNumber,

          discord: form.discord,

          linkedinUrl: form.linkedinUrl,

          githubUrl: form.githubUrl,

          websiteUrl: form.websiteUrl,

          bio: form.bio,
        },
      })

      verificationToken.value = ''
      emailVerified.value = false

      toast.add({
        title: 'Account created',
        description:
          'Your Alumni Tracker account was created successfully. Sign in using your verified email.',
        color: 'success',
      })

      await navigateTo('/login')
    } catch (error) {
      const message = getErrorMessage(error)

      toast.add({
        title: 'Unable to create account',
        description: message || 'Your account could not be created. Please try again.',
        color: 'error',
      })
    } finally {
      isCreatingAccount.value = false
    }
  }
</script>

<template>
  <main class="create-account-page">
    <section class="create-account-card">
      <div class="brand-section">
        <img src="/images/epics-logo.png" alt="UTDesign EPICS" class="epics-logo-image" />
      </div>

      <div class="progress-section">
        <div class="progress-info">
          <span>
            Step {{ stepNumber }} of
            {{ totalSteps }}
          </span>

          <span> {{ progressPercent }}% </span>
        </div>

        <div class="progress-track">
          <div
            class="progress-fill"
            :style="{
              width: `${progressPercent}%`,
            }"
          />
        </div>
      </div>

      <div class="heading">
        <h1>
          {{ stepTitle }}
        </h1>

        <p>
          {{ stepDescription }}
        </p>
      </div>

      <CreateAccountEpicsStatusStep
        v-if="currentStep === 'epics-status'"
        v-model="form.isEpicsStudent"
        @next="goToAccountInfo"
      />

      <AccountInfoStep
        v-else-if="currentStep === 'account-info'"
        v-model:first-name="form.firstName"
        v-model:last-name="form.lastName"
        v-model:email="form.email"
        :email-error="accountEmailError"
        @clear-email-error="accountEmailError = ''"
        @back="goBackToEpicsStatus"
        @next="continueFromAccountInfo"
      />

      <CreateAccountVerifyEmailStep
        v-else-if="currentStep === 'verify-email'"
        :email="form.email"
        @back="goBackToAccountInfo"
        @verified="handleEmailVerified"
      />

      <div v-else-if="currentStep === 'email-verified'" class="verified-step">
        <div class="verified-icon">
          <span class="material-symbols-outlined"> check_circle </span>
        </div>

        <div class="verified-content">
          <p>
            <strong>
              {{ form.email }}
            </strong>

            has been successfully verified.
          </p>

          <p class="verified-note">Your Alumni Tracker account has not been created yet.</p>
        </div>

        <button type="button" class="primary-button" @click="continueAfterVerification">
          Continue

          <span class="material-symbols-outlined"> arrow_forward </span>
        </button>
      </div>

      <CreateAccountProjectLinkStep
        v-else-if="currentStep === 'project-link'"
        @back="goBackFromProjectLink"
        @confirmed="handleProjectConfirmed"
        @skip="skipProjectLink"
      />

      <CreateAccountStudentProfileStep
        v-else-if="currentStep === 'profile-info' && form.isEpicsStudent === true"
        v-model:major="form.major"
        v-model:graduation-year="form.graduationYear"
        v-model:company="form.company"
        v-model:job-title="form.jobTitle"
        v-model:phone-number="form.phoneNumber"
        v-model:discord="form.discord"
        v-model:linkedin-url="form.linkedinUrl"
        v-model:github-url="form.githubUrl"
        v-model:website-url="form.websiteUrl"
        v-model:bio="form.bio"
        @back="goBackFromProfileInfo"
        @next="continueFromProfileInfo"
      />

      <CreateAccountNonStudentProfileStep
        v-else-if="currentStep === 'profile-info' && form.isEpicsStudent === false"
        v-model:contact-email="form.contactEmail"
        v-model:company="form.company"
        v-model:job-title="form.jobTitle"
        v-model:epics-connection="form.epicsConnection"
        v-model:phone-number="form.phoneNumber"
        v-model:discord="form.discord"
        v-model:linkedin-url="form.linkedinUrl"
        v-model:github-url="form.githubUrl"
        v-model:website-url="form.websiteUrl"
        v-model:bio="form.bio"
        @back="goBackFromProfileInfo"
        @next="continueFromProfileInfo"
      />

      <CreateAccountReviewStep
        v-else-if="currentStep === 'review'"
        :is-epics-student="form.isEpicsStudent"
        :first-name="form.firstName"
        :last-name="form.lastName"
        :email="form.email"
        :matched-utd-id="form.matchedUtdId"
        :matched-first-name="form.matchedFirstName"
        :matched-last-name="form.matchedLastName"
        :matched-projects="form.matchedProjects"
        :major="form.major"
        :graduation-year="form.graduationYear"
        :contact-email="form.contactEmail"
        :company="form.company"
        :job-title="form.jobTitle"
        :epics-connection="form.epicsConnection"
        :phone-number="form.phoneNumber"
        :discord="form.discord"
        :linkedin-url="form.linkedinUrl"
        :github-url="form.githubUrl"
        :website-url="form.websiteUrl"
        :bio="form.bio"
        :is-creating="isCreatingAccount"
        @back="goBackFromReview"
        @create="createAccount"
      />

      <div
        v-if="currentStep === 'epics-status' || currentStep === 'account-info'"
        class="signin-section"
      >
        <span> Already have an account? </span>

        <NuxtLink to="/login"> Sign in </NuxtLink>
      </div>
    </section>
  </main>
</template>

<style scoped>
  .create-account-page {
    min-height: 100vh;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 48px 24px;

    background: linear-gradient(180deg, #f6f7f6 0%, #eef1ef 100%);
  }

  .create-account-card {
    width: min(100%, 540px);

    padding: 42px 48px 40px;

    background-color: #ffffff;

    border: 1px solid #d8ddda;
    border-radius: 20px;

    box-shadow: 0 18px 50px rgb(0 0 0 / 8%);
  }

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

  .progress-section {
    margin-bottom: 28px;
  }

  .progress-info {
    display: flex;
    align-items: center;
    justify-content: space-between;

    margin-bottom: 8px;

    color: #727c77;

    font-size: 12px;
    font-weight: 600;
  }

  .progress-track {
    width: 100%;
    height: 5px;

    overflow: hidden;

    background-color: #e5e9e7;

    border-radius: 999px;
  }

  .progress-fill {
    height: 100%;

    background-color: #154734;

    border-radius: inherit;

    transition: width 0.25s ease;
  }

  .heading {
    margin-bottom: 30px;

    text-align: center;
  }

  .heading h1 {
    margin: 0;

    color: #173f32;

    font-size: 2rem;
    font-weight: 750;
    line-height: 1.15;
  }

  .heading p {
    max-width: 420px;

    margin: 12px auto 0;

    color: #66706b;

    font-size: 0.95rem;
    line-height: 1.55;
  }

  .verified-step {
    display: flex;
    flex-direction: column;
    align-items: center;

    gap: 22px;

    text-align: center;
  }

  .verified-icon {
    width: 72px;
    height: 72px;

    display: flex;
    align-items: center;
    justify-content: center;

    background-color: #edf5f1;
    color: #154734;

    border-radius: 50%;
  }

  .verified-icon .material-symbols-outlined {
    font-size: 42px;
  }

  .verified-content p {
    margin: 0;

    color: #34423b;

    line-height: 1.55;
  }

  .verified-content strong {
    color: #173f32;
  }

  .verified-note {
    margin-top: 8px !important;

    color: #727c77 !important;

    font-size: 0.9rem;
  }

  .primary-button {
    width: 100%;
    height: 52px;

    display: flex;
    align-items: center;
    justify-content: center;

    gap: 8px;

    border: none;
    border-radius: 12px;

    background-color: #154734;
    color: #ffffff;

    font-size: 16px;
    font-weight: 600;

    cursor: pointer;
  }

  .primary-button:hover {
    background-color: #1d5a43;
  }

  .signin-section {
    display: flex;
    align-items: center;
    justify-content: center;

    gap: 6px;

    margin-top: 30px;
    padding-top: 22px;

    border-top: 1px solid #e5e9e7;

    color: #6c756f;

    font-size: 14px;
  }

  .signin-section a {
    color: #154734;

    font-weight: 700;

    text-decoration: none;
  }

  .signin-section a:hover {
    text-decoration: underline;
  }

  @media (max-width: 600px) {
    .create-account-page {
      padding: 24px 14px;
    }

    .create-account-card {
      padding: 32px 22px;
    }

    .heading h1 {
      font-size: 1.7rem;
    }
  }
</style>
