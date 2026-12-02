<script setup lang="ts">
  import type { ProfileResponse } from '../../shared/profile'

  const open = defineModel<boolean>('open', { default: false })

  defineProps<{
    profile: ProfileResponse
  }>()
</script>

<template>
  <UModal
    v-model:open="open"
    :title="`Contact ${profile.name}`"
    description="Contact information"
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
      <div class="space-y-5">
        <!-- Email -->
        <div v-if="profile.email">
          <h3 class="contact-title">Email</h3>

          <a :href="`mailto:${profile.email}`" class="contact-link">
            {{ profile.email }}
          </a>
        </div>

        <!-- LinkedIn -->
        <div v-if="profile.linkedinUrl">
          <h3 class="contact-title">LinkedIn</h3>

          <a
            :href="profile.linkedinUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="contact-link"
          >
            {{ profile.linkedinUrl }}
          </a>
        </div>

        <!-- Phone -->
        <div v-if="profile.phoneNumber">
          <h3 class="contact-title">Phone</h3>

          <a :href="`tel:${profile.phoneNumber}`" class="contact-link">
            {{ profile.phoneNumber }}
          </a>
        </div>

        <!-- Discord -->
        <div v-if="profile.discord">
          <h3 class="contact-title">Discord</h3>

          <p class="contact-value">
            {{ profile.discord }}
          </p>
        </div>

        <!-- Empty state -->
        <p
          v-if="!profile.email && !profile.linkedinUrl && !profile.phoneNumber && !profile.discord"
          class="text-sm text-gray-500"
        >
          No contact information has been provided.
        </p>
      </div>
    </template>
  </UModal>
</template>

<style scoped>
  .contact-title {
    margin-bottom: 4px;
    color: #111827;
    font-size: 1rem;
    font-weight: 600;
  }

  .contact-link {
    color: #154734;
    font-size: 1rem;
    font-weight: 600;
    text-decoration: none;
    overflow-wrap: anywhere;
  }

  .contact-link:hover {
    text-decoration: underline;
  }

  .contact-value {
    margin: 0;
    color: #154734;
    font-size: 1rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
</style>
