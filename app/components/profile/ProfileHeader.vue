<script setup lang="ts">
  import type { ProfileResponse } from '../../../shared/profile'

  const props = defineProps<{
    profile: ProfileResponse
    isEditing?: boolean
  }>()

  const emit = defineEmits<{
    contact: []
    edit: []
    editPhoto: []
    previewPhoto: []
  }>()

  const initials = computed(() => {
    return props.profile.name
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase()
  })

  const studentSubtitle = computed(() => {
    const parts: string[] = []

    if (props.profile.graduationYear) {
      parts.push(`Class of ${props.profile.graduationYear}`)
    }

    if (props.profile.major) {
      parts.push(props.profile.major)
    }

    return parts.join(' · ')
  })

  const nonStudentSubtitle = computed(() => {
    const parts: string[] = []

    if (props.profile.epicsConnection) {
      parts.push(props.profile.epicsConnection)
    }

    if (props.profile.company) {
      parts.push(props.profile.company)
    }

    return parts.join(' · ')
  })

  function handleAvatarClick() {
    if (props.isEditing) {
      emit('editPhoto')
      return
    }

    emit('previewPhoto')
  }
</script>

<template>
  <header class="profile-header">
    <div class="identity-section">
      <button
        type="button"
        class="avatar-button"
        :class="{ 'avatar-button-editable': isEditing }"
        :aria-label="isEditing ? 'Edit profile picture' : `View ${profile.name}'s profile picture`"
        @click="handleAvatarClick"
      >
        <div class="profile-avatar">
          <img
            v-if="profile.imageUrl"
            :src="profile.imageUrl"
            :alt="`${profile.name}'s profile picture`"
          />

          <span v-else>
            {{ initials || '?' }}
          </span>
        </div>

        <span v-if="isEditing" class="avatar-edit-badge">
          <span class="material-symbols-outlined"> edit </span>
        </span>
      </button>

      <div class="identity-copy">
        <h1>
          {{ profile.name }}
        </h1>

        <template v-if="profile.isEpicsStudent">
          <p class="profile-subtitle">
            {{ studentSubtitle || 'EPICS Student' }}
          </p>
        </template>

        <template v-else>
          <p v-if="nonStudentSubtitle" class="profile-subtitle">
            {{ nonStudentSubtitle }}
          </p>

          <p v-if="profile.jobTitle" class="profile-job-line">
            {{ profile.jobTitle }}
          </p>

          <p v-if="!nonStudentSubtitle && !profile.jobTitle" class="profile-subtitle">
            EPICS Community Member
          </p>
        </template>
      </div>
    </div>

    <div v-if="!isEditing" class="header-actions">
      <button type="button" class="contact-button" @click="emit('contact')">Contact</button>

      <button type="button" class="edit-button" @click="emit('edit')">Edit profile</button>
    </div>
  </header>
</template>

<style scoped>
  .profile-header {
    display: flex;
    align-items: center;
    justify-content: space-between;

    gap: 32px;

    padding: 56px 64px 36px;
  }

  .identity-section {
    display: flex;
    align-items: center;

    gap: 38px;

    min-width: 0;
  }

  .avatar-button {
    position: relative;

    display: block;
    flex-shrink: 0;

    padding: 0;

    border: 0;
    border-radius: 50%;

    background: transparent;

    cursor: pointer;
  }

  .avatar-button:hover .profile-avatar {
    filter: brightness(0.96);
  }

  .avatar-button-editable {
    cursor: pointer;
  }

  .profile-avatar {
    display: grid;

    width: 176px;
    height: 176px;

    place-items: center;

    overflow: hidden;

    border: 5px solid #f2f4f3;
    border-radius: 50%;

    background: #f1f3f2;

    color: #000000;

    font-size: 3.5rem;
    font-weight: 700;
  }

  .profile-avatar img {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  .avatar-edit-badge {
    position: absolute;

    right: 8px;
    bottom: 8px;

    display: grid;

    width: 40px;
    height: 40px;

    place-items: center;

    border: 3px solid #ffffff;
    border-radius: 50%;

    background: #ffffff;

    color: #154734;

    box-shadow: 0 3px 10px rgb(0 0 0 / 15%);
  }

  .avatar-edit-badge .material-symbols-outlined {
    font-size: 20px;
  }

  .identity-copy {
    min-width: 0;
  }

  h1 {
    margin: 0;

    color: #000000;

    font-size: 36px;
    font-weight: 500;
    line-height: 1.15;

    overflow-wrap: anywhere;
  }

  .profile-subtitle {
    margin: 8px 0 0;

    color: #6c746f;

    font-size: 22px;

    overflow-wrap: anywhere;
  }

  .profile-job-line {
    margin: 6px 0 0;

    color: #4d5953;

    font-size: 17px;

    overflow-wrap: anywhere;
  }

  .header-actions {
    display: flex;
    flex-direction: column;

    flex-shrink: 0;

    gap: 12px;
  }

  .contact-button,
  .edit-button {
    min-width: 165px;

    padding: 14px 24px;

    border: 0;
    border-radius: 12px;

    cursor: pointer;

    font-family: inherit;
    font-weight: 700;
  }

  .contact-button {
    background: #ec7100;

    color: #ffffff;
  }

  .contact-button:hover {
    background: #ca6100;
  }

  .edit-button {
    background: #e8efeb;

    color: #154734;
  }

  .edit-button:hover {
    background: #dce8e1;
  }

  @media (max-width: 760px) {
    .profile-header {
      position: relative;

      display: grid;
      grid-template-columns: auto 1fr;

      align-items: start;

      gap: 20px;

      padding: 28px 24px 24px;
    }

    .identity-section {
      display: contents;
    }

    .avatar-button {
      grid-column: 1;
      grid-row: 1;
    }

    .profile-avatar {
      width: 96px;
      height: 96px;

      border-width: 4px;

      font-size: 2rem;
    }

    .avatar-edit-badge {
      right: -2px;
      bottom: -2px;

      width: 32px;
      height: 32px;

      border-width: 2px;
    }

    .avatar-edit-badge .material-symbols-outlined {
      font-size: 17px;
    }

    .identity-copy {
      grid-column: 1 / -1;
      grid-row: 2;

      width: 100%;
    }

    h1 {
      font-size: 24px;
    }

    .profile-subtitle {
      margin-top: 5px;

      font-size: 15px;
    }

    .profile-job-line {
      margin-top: 4px;

      font-size: 14px;
    }

    .header-actions {
      position: absolute;

      top: 40px;
      right: 24px;

      display: block;
    }

    .contact-button {
      min-width: 0;

      padding: 11px 18px;

      border-radius: 10px;
    }

    .edit-button {
      display: none;
    }
  }

  @media (max-width: 420px) {
    .profile-header {
      padding-right: 18px;
      padding-left: 18px;
    }

    .header-actions {
      right: 18px;
    }

    .profile-avatar {
      width: 88px;
      height: 88px;
    }
  }
</style>
