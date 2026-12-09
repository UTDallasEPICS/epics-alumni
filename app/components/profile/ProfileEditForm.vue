<script setup lang="ts">
  import {
    profileUpdateSchema,
    type ProfileResponse,
    type ProfileUpdate,
  } from '../../../shared/profile'

  const props = defineProps<{
    profile: ProfileResponse
    isSaving: boolean
  }>()

  const emit = defineEmits<{
    cancel: []
    save: [data: ProfileUpdate]
  }>()

  const toast = useToast()

  const form = reactive({
    name: props.profile.name,
    email: props.profile.email,
    graduationYear: props.profile.graduationYear,
    major: props.profile.major,
    contactEmail: props.profile.contactEmail,
    company: props.profile.company,
    jobTitle: props.profile.jobTitle,
    epicsConnection: props.profile.epicsConnection,
    phoneNumber: props.profile.phoneNumber,
    discord: props.profile.discord,
    linkedinUrl: props.profile.linkedinUrl,
    githubUrl: props.profile.githubUrl,
    websiteUrl: props.profile.websiteUrl,
    biography: props.profile.biography,
  })

  const epicsConnectionOptions = [
    'Sponsor',
    'Industry Partner',
    'Mentor',
    'Faculty / Staff',
    'Community Partner',
    'Guest / Visitor',
    'Other',
  ]

  function save() {
    const parsed = profileUpdateSchema.safeParse({
      name: form.name,

      graduationYear: props.profile.isEpicsStudent ? form.graduationYear : '',

      major: props.profile.isEpicsStudent ? form.major : '',

      contactEmail: props.profile.isEpicsStudent ? '' : form.contactEmail,

      epicsConnection: props.profile.isEpicsStudent ? '' : form.epicsConnection,

      company: form.company,

      jobTitle: form.jobTitle,

      biography: form.biography,

      linkedinUrl: form.linkedinUrl,

      githubUrl: form.githubUrl,

      websiteUrl: form.websiteUrl,

      phoneNumber: form.phoneNumber,

      discord: form.discord,
    })

    if (!parsed.success) {
      toast.add({
        title: 'Check your profile',
        description: parsed.error.issues[0]?.message || 'Please check your profile fields.',
        color: 'error',
      })

      return
    }

    emit('save', parsed.data)
  }
</script>

<template>
  <section class="edit-section">
    <div>
      <h2>
        {{ profile.isEpicsStudent ? 'Profile information' : 'Professional information' }}
      </h2>

      <p class="section-help">
        {{
          profile.isEpicsStudent
            ? 'Update your student, professional, and contact information.'
            : 'Update your professional and contact information.'
        }}
      </p>
    </div>

    <div class="edit-grid">
      <label class="field-label">
        Full name

        <input
          v-model="form.name"
          type="text"
          class="profile-input"
          placeholder="Enter your full name"
        />
      </label>

      <template v-if="profile.isEpicsStudent">
        <label class="field-label">
          Graduation year

          <input
            v-model="form.graduationYear"
            type="text"
            class="profile-input"
            placeholder="For example: 2026"
          />
        </label>

        <label class="field-label">
          Major

          <input
            v-model="form.major"
            type="text"
            name="major"
            class="profile-input"
            placeholder="For example: Computer Science"
          />
        </label>
      </template>

      <template v-else>
        <label class="field-label">
          Connection to EPICS

          <select v-model="form.epicsConnection" name="epicsConnection" class="profile-input">
            <option value="">Not provided</option>

            <option v-for="option in epicsConnectionOptions" :key="option" :value="option">
              {{ option }}
            </option>
          </select>
        </label>

        <label class="field-label">
          Work / Contact Email

          <input
            v-model="form.contactEmail"
            type="email"
            name="contactEmail"
            class="profile-input"
            placeholder="Optional"
          />
        </label>
      </template>

      <label class="field-label">
        {{ profile.isEpicsStudent ? 'Company' : 'Company / Organization' }}

        <input
          v-model="form.company"
          type="text"
          name="company"
          class="profile-input"
          placeholder="Optional"
        />
      </label>

      <label class="field-label">
        {{ profile.isEpicsStudent ? 'Job title' : 'Job Title / Role' }}

        <input
          v-model="form.jobTitle"
          type="text"
          name="jobTitle"
          class="profile-input"
          placeholder="Optional"
        />
      </label>

      <label class="field-label">
        Account email

        <input v-model="form.email" readonly type="email" class="profile-input readonly-input" />
      </label>

      <label class="field-label">
        LinkedIn

        <input
          v-model="form.linkedinUrl"
          type="url"
          name="linkedinUrl"
          class="profile-input"
          placeholder="Optional"
        />
      </label>

      <label class="field-label">
        GitHub

        <input
          v-model="form.githubUrl"
          type="url"
          name="githubUrl"
          class="profile-input"
          placeholder="Optional"
        />
      </label>

      <label class="field-label">
        Website

        <input
          v-model="form.websiteUrl"
          type="url"
          name="websiteUrl"
          class="profile-input"
          placeholder="Optional"
        />
      </label>

      <label class="field-label">
        Phone number

        <input
          v-model="form.phoneNumber"
          type="tel"
          name="phoneNumber"
          class="profile-input"
          placeholder="Optional"
        />
      </label>

      <label class="field-label">
        Discord

        <input
          v-model="form.discord"
          type="text"
          name="discord"
          class="profile-input"
          placeholder="Optional"
        />
      </label>
    </div>

    <label class="field-label">
      Biography

      <textarea
        v-model="form.biography"
        class="profile-textarea"
        rows="5"
        placeholder="Tell other EPICS members about yourself"
      />
    </label>

    <div class="edit-note">
      <span class="material-symbols-outlined"> photo_camera </span>

      <div>
        <strong> Profile picture </strong>

        <p>Click your profile picture above to upload, crop, zoom, rotate, or reposition it.</p>
      </div>
    </div>

    <div v-if="profile.isEpicsStudent" class="edit-note">
      <span class="material-symbols-outlined"> verified </span>

      <div>
        <strong> EPICS project history </strong>

        <p>
          Verified EPICS projects come from the official roster and cannot be manually added or
          removed here.
        </p>
      </div>
    </div>

    <div class="edit-actions">
      <button type="button" class="secondary-button" :disabled="isSaving" @click="emit('cancel')">
        Cancel
      </button>

      <button type="button" class="save-button" :disabled="isSaving" @click="save">
        {{ isSaving ? 'Saving...' : 'Save profile' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
  .edit-section {
    display: grid;
    gap: 26px;
    padding: 8px 64px 42px;
  }

  h2 {
    margin: 0;
    color: #17211d;
    font-size: 23px;
    font-weight: 700;
  }

  .section-help {
    margin: 6px 0 0;
    color: #6b756f;
    font-size: 14px;
  }

  .edit-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
  }

  .field-label {
    display: grid;
    gap: 8px;
    color: #24312b;
    font-size: 14px;
    font-weight: 700;
  }

  .profile-input,
  .profile-textarea {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #cfd6d2;
    border-radius: 9px;
    outline: none;
    background: #ffffff !important;
    color: #17211d !important;
    font-family: inherit;
    font-size: 15px;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  .profile-input {
    min-height: 46px;
    padding: 10px 12px;
  }

  .profile-textarea {
    min-height: 130px;
    padding: 12px;
    resize: vertical;
  }

  .profile-input::placeholder,
  .profile-textarea::placeholder {
    color: #9aa39e;
  }

  .profile-input:focus,
  .profile-textarea:focus {
    border-color: #154734;
    box-shadow: 0 0 0 3px rgb(21 71 52 / 10%);
  }

  .readonly-input {
    background: #f7f8f7 !important;
    color: #65716b !important;
    cursor: not-allowed;
  }

  .edit-note {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 16px 18px;
    border: 1px solid #dbe6e0;
    border-radius: 12px;
    background: #f5faf7;
    color: #154734;
  }

  .edit-note p {
    margin: 4px 0 0;
    color: #69736e;
    font-size: 13px;
  }

  .edit-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }

  .secondary-button,
  .save-button {
    padding: 11px 18px;
    border: 0;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 700;
  }

  .secondary-button {
    background: #edf0ee;
    color: #26342e;
  }

  .save-button {
    background: #154734;
    color: #ffffff;
  }

  .secondary-button:disabled,
  .save-button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  @media (max-width: 760px) {
    .edit-section {
      padding: 8px 26px 32px;
    }

    .edit-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
