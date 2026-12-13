<script setup lang="ts">
  defineProps<{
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
  }>()

  const emit = defineEmits<{
    back: []
    next: []
    'update:contactEmail': [value: string]
    'update:company': [value: string]
    'update:jobTitle': [value: string]
    'update:epicsConnection': [value: string]
    'update:phoneNumber': [value: string]
    'update:discord': [value: string]
    'update:linkedinUrl': [value: string]
    'update:githubUrl': [value: string]
    'update:websiteUrl': [value: string]
    'update:bio': [value: string]
  }>()

  const epicsConnectionOptions = [
    'Sponsor',
    'Industry Partner',
    'Mentor',
    'Faculty / Staff',
    'Community Partner',
    'Guest / Visitor',
    'Other',
  ]

  function continueToNextStep() {
    emit('next')
  }
</script>

<template>
  <div class="step">
    <div class="form-grid">
      <div class="field full-width">
        <label for="contact-email"> Work / Contact Email </label>

        <input
          id="contact-email"
          :value="contactEmail"
          type="email"
          placeholder="Optional"
          autocomplete="email"
          @input="emit('update:contactEmail', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field">
        <label for="company"> Company / Organization </label>

        <input
          id="company"
          :value="company"
          type="text"
          placeholder="Optional"
          autocomplete="organization"
          @input="emit('update:company', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field">
        <label for="job-title"> Job Title / Role </label>

        <input
          id="job-title"
          :value="jobTitle"
          type="text"
          placeholder="Optional"
          autocomplete="organization-title"
          @input="emit('update:jobTitle', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field full-width">
        <label for="epics-connection"> Connection to EPICS </label>

        <select
          id="epics-connection"
          :value="epicsConnection"
          @change="emit('update:epicsConnection', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">Select one...</option>

          <option v-for="option in epicsConnectionOptions" :key="option" :value="option">
            {{ option }}
          </option>
        </select>
      </div>

      <div class="field">
        <label for="phone-number"> Phone Number </label>

        <input
          id="phone-number"
          :value="phoneNumber"
          type="tel"
          placeholder="Optional"
          autocomplete="tel"
          @input="emit('update:phoneNumber', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field">
        <label for="discord"> Discord </label>

        <input
          id="discord"
          :value="discord"
          type="text"
          placeholder="Optional"
          @input="emit('update:discord', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field full-width">
        <label for="linkedin-url"> LinkedIn </label>

        <input
          id="linkedin-url"
          :value="linkedinUrl"
          type="url"
          placeholder="https://www.linkedin.com/in/..."
          @input="emit('update:linkedinUrl', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field full-width">
        <label for="github-url"> GitHub </label>

        <input
          id="github-url"
          :value="githubUrl"
          type="url"
          placeholder="https://github.com/..."
          @input="emit('update:githubUrl', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field full-width">
        <label for="website-url"> Website </label>

        <input
          id="website-url"
          :value="websiteUrl"
          type="url"
          placeholder="https://..."
          @input="emit('update:websiteUrl', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field full-width">
        <label for="bio"> About You </label>

        <textarea
          id="bio"
          :value="bio"
          rows="4"
          maxlength="2000"
          placeholder="Tell the EPICS community a little about yourself."
          @input="emit('update:bio', ($event.target as HTMLTextAreaElement).value)"
        />
      </div>
    </div>

    <div class="button-row">
      <button type="button" class="secondary-button" @click="emit('back')">
        <span class="material-symbols-outlined"> arrow_back </span>

        Back
      </button>

      <button type="button" class="primary-button" @click="continueToNextStep">
        Continue

        <span class="material-symbols-outlined"> arrow_forward </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
  .step {
    display: flex;
    flex-direction: column;

    gap: 26px;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));

    gap: 18px;
  }

  .field {
    display: flex;
    flex-direction: column;

    gap: 7px;
  }

  .full-width {
    grid-column: 1 / -1;
  }

  .field label {
    color: #202823;

    font-size: 14px;
    font-weight: 600;
  }

  .field input,
  .field textarea,
  .field select {
    width: 100%;

    padding: 13px 14px;

    border: 1.5px solid #c7cfcb;
    border-radius: 10px;

    background-color: white;
    color: #202823;

    font: inherit;

    outline: none;
  }

  .field input,
  .field select {
    height: 48px;
  }

  .field select {
    cursor: pointer;
  }

  .field textarea {
    min-height: 110px;

    resize: vertical;
  }

  .field input:focus,
  .field textarea:focus,
  .field select:focus {
    border-color: #154734;

    box-shadow: 0 0 0 3px rgb(21 71 52 / 10%);
  }

  .field input::placeholder,
  .field textarea::placeholder {
    color: #929b96;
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

  .primary-button:hover {
    background-color: #1d5a43;
  }

  .secondary-button {
    padding: 0 20px;

    border: 1px solid #ccd5d0;

    background-color: white;
    color: #154734;
  }

  .secondary-button:hover {
    background-color: #f3f6f4;
  }

  @media (max-width: 560px) {
    .form-grid {
      grid-template-columns: 1fr;
    }

    .full-width {
      grid-column: auto;
    }

    .button-row {
      flex-direction: column-reverse;
    }

    .secondary-button {
      width: 100%;
    }
  }
</style>
