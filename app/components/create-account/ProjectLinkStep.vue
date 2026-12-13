<script setup lang="ts">
  type ProjectHistoryItem = {
    projectTitle: string
    term: string
    year: number
  }

  type LookupResponse =
    | {
        found: false
        alreadyClaimed: false
        person: null
        projects: []
      }
    | {
        found: true
        alreadyClaimed: true
        person: {
          firstName: string
          lastName: string
        }
        projects: []
      }
    | {
        found: true
        alreadyClaimed: false
        rosterPersonId: string
        person: {
          firstName: string
          lastName: string
        }
        projects: ProjectHistoryItem[]
      }

  const emit = defineEmits<{
    back: []
    confirmed: [
      value: {
        rosterPersonId: string
        utdId: string
        firstName: string
        lastName: string
        projects: ProjectHistoryItem[]
      },
    ]
    skip: []
  }>()

  const utdId = ref('')
  const isSearching = ref(false)
  const searchError = ref('')
  const result = ref<LookupResponse | null>(null)

  const canSearch = computed(() => {
    return utdId.value.trim().length > 0 && !isSearching.value
  })

  async function searchHistory() {
    if (!canSearch.value) {
      return
    }

    isSearching.value = true
    searchError.value = ''
    result.value = null

    try {
      const cleanUtdId = utdId.value.trim().toLowerCase()

      const response = await $fetch<LookupResponse>('/api/create-account/epics-history', {
        query: {
          utdId: cleanUtdId,
        },
      })

      utdId.value = cleanUtdId
      result.value = response

      if (!response.found) {
        searchError.value =
          "We couldn't find an EPICS record for that UTD ID. Check the ID and try again."
      }
    } catch (error) {
      console.error('EPICS history lookup failed:', error)

      searchError.value = 'We could not search your EPICS history right now. Please try again.'
    } finally {
      isSearching.value = false
    }
  }

  function searchAgain() {
    result.value = null
    searchError.value = ''
  }

  function confirmIdentity() {
    if (!result.value?.found || result.value.alreadyClaimed) {
      return
    }

    emit('confirmed', {
      rosterPersonId: result.value.rosterPersonId,
      utdId: utdId.value,
      firstName: result.value.person.firstName,
      lastName: result.value.person.lastName,
      projects: result.value.projects,
    })
  }

  function goBack() {
    if (isSearching.value) {
      return
    }

    emit('back')
  }
</script>

<template>
  <div class="step">
    <!-- SEARCH -->
    <template v-if="!result">
      <div class="search-section">
        <div class="field">
          <label for="utdId">UTD ID / NetID</label>

          <input
            id="utdId"
            v-model="utdId"
            type="text"
            autocomplete="off"
            placeholder="Enter your UTD ID"
            :disabled="isSearching"
            @keyup.enter="searchHistory"
          />

          <p class="field-help">Enter the UTD ID connected to your EPICS record.</p>
        </div>

        <div v-if="searchError" class="message error-message">
          <span class="material-symbols-outlined"> error </span>

          {{ searchError }}
        </div>

        <button type="button" class="primary-button" :disabled="!canSearch" @click="searchHistory">
          <span v-if="isSearching" class="material-symbols-outlined loading-icon">
            progress_activity
          </span>

          <span v-else class="material-symbols-outlined"> search </span>

          {{ isSearching ? 'Searching...' : 'Search' }}
        </button>
      </div>

      <div class="bottom-actions">
        <button type="button" class="secondary-button" :disabled="isSearching" @click="goBack">
          <span class="material-symbols-outlined"> arrow_back </span>

          Back
        </button>

        <button type="button" class="skip-button" :disabled="isSearching" @click="emit('skip')">
          Skip for now
        </button>
      </div>
    </template>

    <!-- NOT FOUND -->
    <template v-else-if="!result.found">
      <div class="result-message">
        <div class="result-icon error-icon">
          <span class="material-symbols-outlined"> search_off </span>
        </div>

        <h2>EPICS record not found</h2>

        <p>
          We couldn't find an EPICS record for
          <strong>{{ utdId }}</strong
          >.
        </p>

        <p>Check your UTD ID and try again.</p>
      </div>

      <button type="button" class="primary-button" @click="searchAgain">Try again</button>

      <button type="button" class="skip-button centered" @click="emit('skip')">Skip for now</button>
    </template>

    <!-- ALREADY CLAIMED -->
    <template v-else-if="result.found && result.alreadyClaimed">
      <div class="result-message">
        <div class="result-icon warning-icon">
          <span class="material-symbols-outlined"> account_circle </span>
        </div>

        <h2>This EPICS record is already linked</h2>

        <p>
          The EPICS record for
          <strong>
            {{ result.person.firstName }}
            {{ result.person.lastName }}
          </strong>
          is already connected to an Alumni Tracker account.
        </p>

        <p>If this is your record, try signing in with your existing account.</p>
      </div>

      <NuxtLink to="/login" class="primary-link">
        Sign in

        <span class="material-symbols-outlined"> arrow_forward </span>
      </NuxtLink>

      <button type="button" class="secondary-full-button" @click="searchAgain">
        Try another UTD ID
      </button>
    </template>

    <!-- FOUND AND AVAILABLE -->
    <template v-else>
      <div class="found-heading">
        <div class="found-icon">
          <span class="material-symbols-outlined"> school </span>
        </div>

        <div>
          <h2>We found your EPICS history</h2>

          <p>Review the projects below and confirm that this is you.</p>
        </div>
      </div>

      <div class="project-list">
        <div
          v-for="projectItem in result.projects"
          :key="`${projectItem.projectTitle}-${projectItem.term}-${projectItem.year}`"
          class="project-card"
        >
          <div class="project-title">
            {{ projectItem.projectTitle }}
          </div>

          <div class="project-semester">{{ projectItem.term }} {{ projectItem.year }}</div>

          <div class="project-person">
            {{ result.person.firstName }}
            {{ result.person.lastName }}
          </div>
        </div>

        <div v-if="result.projects.length === 0" class="message info-message">
          <span class="material-symbols-outlined"> info </span>

          <span>
            We found your EPICS student record, but no project history is currently attached to it.
          </span>
        </div>
      </div>

      <div class="confirmation-section">
        <p class="confirmation-question">Is this you?</p>

        <div class="confirmation-actions">
          <button type="button" class="secondary-button" @click="searchAgain">Search again</button>

          <button type="button" class="confirm-button" @click="confirmIdentity">
            Yes, this is me

            <span class="material-symbols-outlined"> arrow_forward </span>
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
  .step {
    display: flex;
    flex-direction: column;
    gap: 26px;
  }

  .search-section {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .field label {
    color: #2f3834;

    font-size: 14px;
    font-weight: 700;
  }

  .field input {
    width: 100%;
    height: 50px;

    box-sizing: border-box;

    padding: 0 14px;

    background-color: white;
    color: #1f2925;

    border: 1px solid #cfd6d2;
    border-radius: 10px;

    outline: none;

    font-size: 15px;

    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease;
  }

  .field input::placeholder {
    color: #99a19d;
  }

  .field input:focus {
    border-color: #154734;

    box-shadow: 0 0 0 3px rgb(21 71 52 / 10%);
  }

  .field-help {
    margin: 0;

    color: #7b847f;

    font-size: 12px;
  }

  .message {
    display: flex;
    align-items: flex-start;

    gap: 7px;

    font-size: 13px;
    font-weight: 600;
    line-height: 1.45;
  }

  .error-message {
    color: #b42318;
  }

  .info-message {
    padding: 15px;

    background-color: #f7f9f8;
    color: #626d67;

    border: 1px solid #d9e0dc;
    border-radius: 10px;
  }

  .message .material-symbols-outlined {
    flex-shrink: 0;

    font-size: 18px;
  }

  .primary-button,
  .confirm-button,
  .secondary-button,
  .secondary-full-button {
    height: 52px;

    display: flex;
    align-items: center;
    justify-content: center;

    gap: 8px;

    border-radius: 12px;

    font-size: 15px;
    font-weight: 650;

    cursor: pointer;
  }

  .primary-button,
  .confirm-button {
    border: none;

    background-color: #154734;
    color: white;
  }

  .primary-button {
    width: 100%;
  }

  .confirm-button {
    flex: 1;
  }

  .primary-button:hover:not(:disabled),
  .confirm-button:hover {
    background-color: #1d5a43;
  }

  .primary-button:disabled {
    background-color: #aeb9b3;

    cursor: not-allowed;
  }

  .secondary-button,
  .secondary-full-button {
    padding: 0 18px;

    background-color: white;
    color: #154734;

    border: 1px solid #ccd5d0;
  }

  .secondary-full-button {
    width: 100%;
  }

  .secondary-button:hover,
  .secondary-full-button:hover {
    background-color: #f3f6f4;
  }

  .bottom-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;

    gap: 12px;
  }

  .skip-button {
    padding: 7px 3px;

    border: none;

    background: transparent;
    color: #65716b;

    font-size: 13px;
    font-weight: 650;

    text-decoration: underline;
    text-underline-offset: 3px;

    cursor: pointer;
  }

  .skip-button:hover {
    color: #154734;
  }

  .centered {
    margin: 0 auto;
  }

  .result-message {
    display: flex;
    flex-direction: column;
    align-items: center;

    gap: 9px;

    text-align: center;
  }

  .result-icon {
    width: 64px;
    height: 64px;

    display: flex;
    align-items: center;
    justify-content: center;

    margin-bottom: 5px;

    border-radius: 50%;
  }

  .result-icon .material-symbols-outlined {
    font-size: 32px;
  }

  .error-icon {
    background-color: #fef3f2;
    color: #b42318;
  }

  .warning-icon {
    background-color: #fff8e7;
    color: #946200;
  }

  .result-message h2 {
    margin: 0;

    color: #173f32;

    font-size: 18px;
    font-weight: 750;
  }

  .result-message p {
    max-width: 390px;

    margin: 0;

    color: #66706b;

    font-size: 13px;
    line-height: 1.5;
  }

  .result-message strong {
    color: #173f32;
  }

  .primary-link {
    width: 100%;
    height: 52px;

    display: flex;
    align-items: center;
    justify-content: center;

    gap: 8px;

    background-color: #154734;
    color: white;

    border-radius: 12px;

    font-size: 15px;
    font-weight: 650;

    text-decoration: none;
  }

  .primary-link:hover {
    background-color: #1d5a43;
  }

  .found-heading {
    display: flex;
    align-items: center;

    gap: 14px;
  }

  .found-icon {
    width: 52px;
    height: 52px;

    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    background-color: #edf5f1;
    color: #154734;

    border-radius: 50%;
  }

  .found-icon .material-symbols-outlined {
    font-size: 27px;
  }

  .found-heading h2 {
    margin: 0 0 4px;

    color: #173f32;

    font-size: 17px;
    font-weight: 750;
  }

  .found-heading p {
    margin: 0;

    color: #6f7974;

    font-size: 13px;
    line-height: 1.45;
  }

  .project-list {
    display: flex;
    flex-direction: column;

    gap: 14px;
  }

  .project-card {
    padding: 18px 20px;

    background-color: #fafbfa;

    border: 1px solid #d5ddd8;
    border-radius: 12px;
  }

  .project-title {
    color: #173f32;

    font-size: 16px;
    font-weight: 750;
  }

  .project-semester {
    margin-top: 5px;

    color: #4f5b55;

    font-size: 13px;
    font-weight: 650;
  }

  .project-person {
    margin-top: 10px;

    color: #737d78;

    font-size: 13px;
  }

  .confirmation-section {
    display: flex;
    flex-direction: column;

    gap: 14px;
  }

  .confirmation-question {
    margin: 0;

    color: #173f32;

    font-size: 16px;
    font-weight: 750;

    text-align: center;
  }

  .confirmation-actions {
    display: flex;

    gap: 12px;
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
    .confirmation-actions {
      flex-direction: column-reverse;
    }

    .secondary-button,
    .confirm-button {
      width: 100%;
    }

    .bottom-actions {
      flex-direction: column-reverse;
    }

    .bottom-actions .secondary-button {
      width: 100%;
    }
  }
</style>
