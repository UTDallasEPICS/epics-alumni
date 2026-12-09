<script setup lang="ts">
  const props = defineProps<{
    major: string
    graduationYear: string
    company: string
    jobTitle: string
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
    'update:major': [value: string]
    'update:graduationYear': [value: string]
    'update:company': [value: string]
    'update:jobTitle': [value: string]
    'update:phoneNumber': [value: string]
    'update:discord': [value: string]
    'update:linkedinUrl': [value: string]
    'update:githubUrl': [value: string]
    'update:websiteUrl': [value: string]
    'update:bio': [value: string]
  }>()

  const validationError = ref('')

  function continueToNextStep() {
    validationError.value = ''

    const graduationYear = props.graduationYear.trim()

    if (!graduationYear) {
      validationError.value = 'Graduation year is required.'
      return
    }

    if (!/^\d{4}$/.test(graduationYear)) {
      validationError.value = 'Enter a valid four-digit graduation year.'
      return
    }

    const year = Number(graduationYear)

    if (year < 1900 || year > 2100) {
      validationError.value = 'Graduation year must be between 1900 and 2100.'
      return
    }

    emit('update:major', props.major.trim())
    emit('update:graduationYear', graduationYear)
    emit('update:company', props.company.trim())
    emit('update:jobTitle', props.jobTitle.trim())
    emit('update:phoneNumber', props.phoneNumber.trim())
    emit('update:discord', props.discord.trim())
    emit('update:linkedinUrl', props.linkedinUrl.trim())
    emit('update:githubUrl', props.githubUrl.trim())
    emit('update:websiteUrl', props.websiteUrl.trim())
    emit('update:bio', props.bio.trim())

    emit('next')
  }
</script>

<template>
  <div class="step">
    <div class="form-grid">
      <div class="field">
        <label for="major"> Major </label>

        <input
          id="major"
          :value="major"
          type="text"
          placeholder="Computer Science"
          autocomplete="organization-title"
          @input="emit('update:major', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field">
        <label for="graduation-year">
          Graduation year
          <span class="required-mark">*</span>
        </label>

        <input
          id="graduation-year"
          :value="graduationYear"
          type="text"
          inputmode="numeric"
          maxlength="4"
          placeholder="2028"
          @input="emit('update:graduationYear', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field">
        <label for="company"> Company </label>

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
        <label for="job-title"> Job title </label>

        <input
          id="job-title"
          :value="jobTitle"
          type="text"
          placeholder="Optional"
          autocomplete="organization-title"
          @input="emit('update:jobTitle', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field">
        <label for="phone-number"> Phone number </label>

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
        <label for="bio"> About you </label>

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

    <div v-if="validationError" class="validation-error">
      <span class="material-symbols-outlined"> error </span>

      <span>
        {{ validationError }}
      </span>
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

  .required-mark {
    color: #b42318;
  }

  .field input,
  .field textarea {
    width: 100%;

    padding: 13px 14px;

    border: 1.5px solid #c7cfcb;
    border-radius: 10px;

    background-color: white;
    color: #202823;

    font: inherit;

    outline: none;
  }

  .field input {
    height: 48px;
  }

  .field textarea {
    min-height: 110px;

    resize: vertical;
  }

  .field input:focus,
  .field textarea:focus {
    border-color: #154734;

    box-shadow: 0 0 0 3px rgb(21 71 52 / 10%);
  }

  .field input::placeholder,
  .field textarea::placeholder {
    color: #929b96;
  }

  .validation-error {
    display: flex;
    align-items: flex-start;

    gap: 7px;

    color: #b42318;

    font-size: 13px;
    font-weight: 600;
  }

  .validation-error .material-symbols-outlined {
    flex-shrink: 0;

    font-size: 18px;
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
