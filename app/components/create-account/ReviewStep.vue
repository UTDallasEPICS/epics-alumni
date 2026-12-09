<script setup lang="ts">
  type ProjectHistoryItem = {
    projectTitle: string
    term: string
    year: number
  }

  const props = defineProps<{
    isEpicsStudent: boolean | null

    firstName: string
    lastName: string
    email: string

    matchedUtdId: string
    matchedFirstName: string
    matchedLastName: string
    matchedProjects: ProjectHistoryItem[]

    major: string
    graduationYear: string

    contactEmail: string
    company: string
    jobTitle: string
    epicsConnection: string

    phoneNumber: string
    discord: string
    linkedinUrl: string
    githubUrl: string
    websiteUrl: string
    bio: string

    isCreating: boolean
  }>()

  const emit = defineEmits<{
    back: []
    create: []
  }>()

  const fullName = computed(() => {
    return `${props.firstName} ${props.lastName}`.trim()
  })

  const epicsStatusLabel = computed(() => {
    if (props.isEpicsStudent === true) {
      return 'Yes'
    }

    if (props.isEpicsStudent === false) {
      return 'No'
    }

    return 'Not selected'
  })

  const hasMatchedEpicsHistory = computed(() => {
    return props.isEpicsStudent === true && props.matchedProjects.length > 0
  })

  function displayValue(value: string) {
    const trimmed = value.trim()

    return trimmed || 'Not provided'
  }
</script>

<template>
  <div class="step">
    <div class="review-section">
      <div class="section-heading">
        <span class="material-symbols-outlined"> person </span>

        <h2>Account information</h2>
      </div>

      <div class="review-grid">
        <div class="review-item">
          <span class="review-label"> Name </span>

          <span class="review-value">
            {{ fullName }}
          </span>
        </div>

        <div class="review-item">
          <span class="review-label"> Email </span>

          <span class="review-value">
            {{ email }}
          </span>
        </div>

        <div class="review-item">
          <span class="review-label"> EPICS student </span>

          <span class="review-value">
            {{ epicsStatusLabel }}
          </span>
        </div>

        <div v-if="isEpicsStudent === true" class="review-item">
          <span class="review-label"> Graduation year </span>

          <span class="review-value">
            {{ graduationYear }}
          </span>
        </div>
      </div>
    </div>

    <div v-if="isEpicsStudent === true" class="review-section">
      <div class="section-heading">
        <span class="material-symbols-outlined"> folder </span>

        <h2>EPICS history</h2>
      </div>

      <template v-if="hasMatchedEpicsHistory">
        <div class="epics-person">
          <div class="review-item">
            <span class="review-label"> UTD ID </span>

            <span class="review-value">
              {{ matchedUtdId }}
            </span>
          </div>

          <div class="review-item">
            <span class="review-label"> EPICS roster name </span>

            <span class="review-value"> {{ matchedFirstName }} {{ matchedLastName }} </span>
          </div>
        </div>

        <div class="project-list">
          <div
            v-for="project in matchedProjects"
            :key="`${project.projectTitle}-${project.term}-${project.year}`"
            class="project-card"
          >
            <div class="project-icon">
              <span class="material-symbols-outlined"> folder_open </span>
            </div>

            <div class="project-details">
              <strong>
                {{ project.projectTitle }}
              </strong>

              <span> {{ project.term }} {{ project.year }} </span>
            </div>
          </div>
        </div>
      </template>

      <div v-else class="not-linked-box">
        <span class="material-symbols-outlined"> info </span>

        <p>
          No EPICS project history will be linked during account creation. You can link it later.
        </p>
      </div>
    </div>

    <div class="review-section">
      <div class="section-heading">
        <span class="material-symbols-outlined"> badge </span>

        <h2>
          {{ isEpicsStudent === true ? 'Profile information' : 'Professional information' }}
        </h2>
      </div>

      <div class="review-grid">
        <div v-if="isEpicsStudent === true" class="review-item">
          <span class="review-label"> Major </span>

          <span class="review-value">
            {{ displayValue(major) }}
          </span>
        </div>

        <div v-if="isEpicsStudent === false" class="review-item">
          <span class="review-label"> Work / Contact Email </span>

          <span class="review-value break-value">
            {{ displayValue(contactEmail) }}
          </span>
        </div>

        <div class="review-item">
          <span class="review-label">
            {{ isEpicsStudent === true ? 'Company' : 'Company / Organization' }}
          </span>

          <span class="review-value">
            {{ displayValue(company) }}
          </span>
        </div>

        <div class="review-item">
          <span class="review-label">
            {{ isEpicsStudent === true ? 'Job title' : 'Job Title / Role' }}
          </span>

          <span class="review-value">
            {{ displayValue(jobTitle) }}
          </span>
        </div>

        <div v-if="isEpicsStudent === false" class="review-item">
          <span class="review-label"> Connection to EPICS </span>

          <span class="review-value">
            {{ displayValue(epicsConnection) }}
          </span>
        </div>

        <div class="review-item">
          <span class="review-label"> Phone number </span>

          <span class="review-value">
            {{ displayValue(phoneNumber) }}
          </span>
        </div>

        <div class="review-item">
          <span class="review-label"> Discord </span>

          <span class="review-value">
            {{ displayValue(discord) }}
          </span>
        </div>
      </div>

      <div class="link-list">
        <div class="review-item full-width">
          <span class="review-label"> LinkedIn </span>

          <span class="review-value break-value">
            {{ displayValue(linkedinUrl) }}
          </span>
        </div>

        <div class="review-item full-width">
          <span class="review-label"> GitHub </span>

          <span class="review-value break-value">
            {{ displayValue(githubUrl) }}
          </span>
        </div>

        <div class="review-item full-width">
          <span class="review-label"> Website </span>

          <span class="review-value break-value">
            {{ displayValue(websiteUrl) }}
          </span>
        </div>
      </div>

      <div class="bio-section">
        <span class="review-label"> About you </span>

        <p class="bio-value">
          {{ displayValue(bio) }}
        </p>
      </div>
    </div>

    <div class="creation-note">
      <span class="material-symbols-outlined"> verified_user </span>

      <p>
        Review your information carefully. Your account will only be created after you select Create
        Account.
      </p>
    </div>

    <div class="button-row">
      <button type="button" class="secondary-button" :disabled="isCreating" @click="emit('back')">
        <span class="material-symbols-outlined"> arrow_back </span>

        Back
      </button>

      <button type="button" class="primary-button" :disabled="isCreating" @click="emit('create')">
        <template v-if="isCreating"> Creating account... </template>

        <template v-else>
          Create Account

          <span class="material-symbols-outlined"> person_add </span>
        </template>
      </button>
    </div>
  </div>
</template>

<style scoped>
  .step {
    display: flex;
    flex-direction: column;

    gap: 22px;
  }

  .review-section {
    padding: 20px;

    border: 1px solid #dce2df;
    border-radius: 14px;

    background-color: #ffffff;
  }

  .section-heading {
    display: flex;
    align-items: center;

    gap: 9px;

    margin-bottom: 18px;

    color: #154734;
  }

  .section-heading .material-symbols-outlined {
    font-size: 22px;
  }

  .section-heading h2 {
    margin: 0;

    font-size: 16px;
    font-weight: 700;
  }

  .review-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));

    gap: 18px;
  }

  .review-item {
    display: flex;
    flex-direction: column;

    gap: 5px;

    min-width: 0;
  }

  .review-label {
    color: #737d77;

    font-size: 12px;
    font-weight: 600;
  }

  .review-value {
    color: #202823;

    font-size: 14px;
    font-weight: 600;
    line-height: 1.45;
  }

  .epics-person {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));

    gap: 18px;

    margin-bottom: 18px;
  }

  .project-list {
    display: flex;
    flex-direction: column;

    gap: 10px;
  }

  .project-card {
    display: flex;
    align-items: center;

    gap: 12px;

    padding: 13px 14px;

    border: 1px solid #e0e5e2;
    border-radius: 10px;

    background-color: #f8faf9;
  }

  .project-icon {
    width: 38px;
    height: 38px;

    display: flex;
    align-items: center;
    justify-content: center;

    flex-shrink: 0;

    border-radius: 9px;

    background-color: #eaf2ee;
    color: #154734;
  }

  .project-icon .material-symbols-outlined {
    font-size: 21px;
  }

  .project-details {
    display: flex;
    flex-direction: column;

    gap: 3px;
  }

  .project-details strong {
    color: #202823;

    font-size: 14px;
  }

  .project-details span {
    color: #737d77;

    font-size: 12px;
  }

  .not-linked-box {
    display: flex;
    align-items: flex-start;

    gap: 9px;

    padding: 13px 14px;

    border-radius: 10px;

    background-color: #f4f7f5;
    color: #59635d;
  }

  .not-linked-box .material-symbols-outlined {
    flex-shrink: 0;

    color: #154734;

    font-size: 20px;
  }

  .not-linked-box p {
    margin: 0;

    font-size: 13px;
    line-height: 1.5;
  }

  .link-list {
    display: flex;
    flex-direction: column;

    gap: 14px;

    margin-top: 18px;
  }

  .full-width {
    width: 100%;
  }

  .break-value {
    overflow-wrap: anywhere;
  }

  .bio-section {
    display: flex;
    flex-direction: column;

    gap: 6px;

    margin-top: 18px;
  }

  .bio-value {
    margin: 0;

    color: #202823;

    font-size: 14px;
    line-height: 1.55;

    white-space: pre-wrap;
  }

  .creation-note {
    display: flex;
    align-items: flex-start;

    gap: 10px;

    padding: 14px 16px;

    border: 1px solid #d8e4dd;
    border-radius: 12px;

    background-color: #f3f8f5;
    color: #345344;
  }

  .creation-note .material-symbols-outlined {
    flex-shrink: 0;

    color: #154734;

    font-size: 21px;
  }

  .creation-note p {
    margin: 0;

    font-size: 13px;
    line-height: 1.5;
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

  .secondary-button {
    padding: 0 20px;

    border: 1px solid #ccd5d0;

    background-color: white;
    color: #154734;
  }

  .secondary-button:hover:not(:disabled) {
    background-color: #f3f6f4;
  }

  .primary-button:disabled,
  .secondary-button:disabled {
    opacity: 0.65;

    cursor: not-allowed;
  }

  @media (max-width: 560px) {
    .review-grid,
    .epics-person {
      grid-template-columns: 1fr;
    }

    .button-row {
      flex-direction: column-reverse;
    }

    .secondary-button {
      width: 100%;
    }
  }
</style>
