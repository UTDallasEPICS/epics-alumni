<script setup lang="ts">
  import type { ProfileResponse } from '../../../shared/profile'

  defineProps<{
    profile: ProfileResponse
  }>()
</script>

<template>
  <section class="profile-information">
    <div v-if="profile.isEpicsStudent" class="information-grid">
      <div class="info-item">
        <span class="info-label"> Profile type </span>

        <strong> EPICS Student / Alumni </strong>
      </div>

      <div v-if="profile.graduationYear" class="info-item">
        <span class="info-label"> Graduation year </span>

        <strong>
          {{ profile.graduationYear }}
        </strong>
      </div>

      <div v-if="profile.major" class="info-item">
        <span class="info-label"> Major </span>

        <strong>
          {{ profile.major }}
        </strong>
      </div>

      <div v-if="profile.company" class="info-item">
        <span class="info-label"> Company </span>

        <strong>
          {{ profile.company }}
        </strong>
      </div>

      <div v-if="profile.jobTitle" class="info-item">
        <span class="info-label"> Job title </span>

        <strong>
          {{ profile.jobTitle }}
        </strong>
      </div>
    </div>

    <div v-else class="information-grid">
      <div v-if="profile.epicsConnection" class="info-item">
        <span class="info-label"> Connection to EPICS </span>

        <strong>
          {{ profile.epicsConnection }}
        </strong>
      </div>

      <div v-if="profile.company" class="info-item">
        <span class="info-label"> Company / Organization </span>

        <strong>
          {{ profile.company }}
        </strong>
      </div>

      <div v-if="profile.jobTitle" class="info-item">
        <span class="info-label"> Job Title / Role </span>

        <strong>
          {{ profile.jobTitle }}
        </strong>
      </div>
    </div>

    <p class="biography">
      {{ profile.biography || 'Select “Edit profile” to add information about yourself.' }}
    </p>
  </section>
</template>

<style scoped>
  .profile-information {
    display: grid;
    gap: 30px;
    padding: 0 64px 42px;
  }

  .information-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }

  .info-item {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 16px 18px;
    border: 1px solid #e2e6e4;
    border-radius: 13px;
    background: #fafbfa;
  }

  .info-label {
    color: #7a847f;
    font-size: 12px;
    font-weight: 600;
  }

  .info-item strong {
    color: #27302c;
    font-size: 15px;
  }

  .biography {
    margin: 0;
    color: #222b27;
    font-size: 18px;
    line-height: 1.65;
  }

  @media (max-width: 760px) {
    .profile-information {
      padding-right: 26px;
      padding-left: 26px;
    }

    .information-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
