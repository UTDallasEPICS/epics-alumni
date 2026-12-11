<script setup lang="ts">
  import type { ProfileResponse } from '../../../shared/profile'

  defineProps<{
    profile: ProfileResponse
  }>()

  const emit = defineEmits<{
    close: []
  }>()
</script>

<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <section class="modal-card" role="dialog" aria-modal="true" aria-label="Contact information">
      <div class="modal-heading">
        <div>
          <h2>Contact {{ profile.name }}</h2>

          <p>Available contact information.</p>
        </div>

        <button
          type="button"
          class="close-button"
          aria-label="Close contact information"
          @click="emit('close')"
        >
          ×
        </button>
      </div>

      <div class="contact-list">
        <a :href="`mailto:${profile.email}`" class="contact-row">
          <span class="material-symbols-outlined">mail</span>

          <span>
            <small>Account / Contact Email</small>
            <strong>{{ profile.email }}</strong>
          </span>
        </a>

        <a
          v-if="!profile.isEpicsStudent && profile.contactEmail"
          :href="`mailto:${profile.contactEmail}`"
          class="contact-row"
        >
          <span class="material-symbols-outlined">alternate_email</span>

          <span>
            <small>Extra Work / Contact Email</small>
            <strong>{{ profile.contactEmail }}</strong>
          </span>
        </a>

        <a
          v-if="profile.linkedinUrl"
          :href="profile.linkedinUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="contact-row"
        >
          <span class="material-symbols-outlined">link</span>

          <span>
            <small>LinkedIn</small>
            <strong>{{ profile.linkedinUrl }}</strong>
          </span>
        </a>

        <a v-if="profile.phoneNumber" :href="`tel:${profile.phoneNumber}`" class="contact-row">
          <span class="material-symbols-outlined">call</span>

          <span>
            <small>Phone number</small>
            <strong>{{ profile.phoneNumber }}</strong>
          </span>
        </a>

        <a
          v-if="profile.githubUrl"
          :href="profile.githubUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="contact-row"
        >
          <span class="material-symbols-outlined">code</span>

          <span>
            <small>GitHub</small>
            <strong>{{ profile.githubUrl }}</strong>
          </span>
        </a>

        <div v-if="profile.discord" class="contact-row">
          <span class="material-symbols-outlined">forum</span>

          <span>
            <small>Discord</small>
            <strong>{{ profile.discord }}</strong>
          </span>
        </div>

        <div v-if="profile.otherContact && profile.otherContact.trim()" class="contact-row">
          <span class="material-symbols-outlined">contact_page</span>

          <span>
            <small>Other form of contact</small>
            <strong>{{ profile.otherContact }}</strong>
          </span>
        </div>

        <a
          v-if="profile.websiteUrl"
          :href="profile.websiteUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="contact-row"
        >
          <span class="material-symbols-outlined">language</span>

          <span>
            <small>Website</small>
            <strong>{{ profile.websiteUrl }}</strong>
          </span>
        </a>
      </div>
    </section>
  </div>
</template>

<style scoped>
  .modal-backdrop {
    position: fixed;
    z-index: 1000;
    display: grid;
    inset: 0;
    place-items: center;
    padding: 24px;
    background: rgb(0 0 0 / 38%);
  }

  .modal-card {
    width: min(100%, 600px);
    max-height: calc(100vh - 48px);
    overflow-y: auto;
    border-radius: 20px;
    background: #ffffff;
    box-shadow: 0 22px 70px rgb(0 0 0 / 20%);
  }

  .modal-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    padding: 28px 30px 20px;
    border-bottom: 1px solid #e8ecea;
  }

  .modal-heading h2 {
    margin: 0;
    color: #18221e;
    font-size: 25px;
  }

  .modal-heading p {
    margin: 6px 0 0;
    color: #758079;
  }

  .close-button {
    width: 38px;
    height: 38px;
    flex-shrink: 0;
    border: 0;
    border-radius: 50%;
    background: #f0f2f1;
    color: #313b36;
    cursor: pointer;
    font-size: 26px;
  }

  .contact-list {
    display: grid;
    gap: 10px;
    padding: 22px 30px 30px;
  }

  .contact-row {
    display: flex;
    align-items: center;
    gap: 13px;
    padding: 13px 14px;
    border: 1px solid #e3e8e5;
    border-radius: 11px;
    background: #fafbfa;
    color: #27322d;
    text-decoration: none;
  }

  .contact-row > span:last-child {
    display: grid;
    min-width: 0;
    gap: 2px;
  }

  .contact-row small {
    color: #7e8983;
    font-size: 11px;
  }

  .contact-row strong {
    overflow-wrap: anywhere;
    font-size: 13px;
  }
</style>
