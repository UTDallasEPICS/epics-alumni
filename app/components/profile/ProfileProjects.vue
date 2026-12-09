<script setup lang="ts">
  import type { ProfileProject } from '../../../shared/profile'

  defineProps<{
    projects: ProfileProject[]
  }>()

  const emit = defineEmits<{
    select: [project: ProfileProject]
  }>()

  function projectSemesterText(project: ProfileProject) {
    return project.semesters.map((semester) => `${semester.term} ${semester.year}`).join(' · ')
  }
</script>

<template>
  <section class="projects-section">
    <div class="section-title-row">
      <div>
        <h2>EPICS Projects</h2>

        <p>Verified project history from your EPICS record.</p>
      </div>

      <span class="verified-history">
        <span class="material-symbols-outlined"> verified </span>

        Verified
      </span>
    </div>

    <div v-if="projects.length" class="project-list">
      <button
        v-for="project in projects"
        :key="project.id"
        type="button"
        class="project-history-card"
        @click="emit('select', project)"
      >
        <span class="project-icon">
          <span class="material-symbols-outlined"> folder_open </span>
        </span>

        <span class="project-card-content">
          <strong>
            {{ project.projectTitle }}
          </strong>

          <span>
            {{ projectSemesterText(project) }}
          </span>
        </span>

        <span class="material-symbols-outlined project-arrow"> chevron_right </span>
      </button>
    </div>

    <p v-else class="projects-empty">
      No verified EPICS projects are currently linked to this account.
    </p>
  </section>
</template>

<style scoped>
  .projects-section {
    margin: 0 34px 34px;
    padding: 32px;
    border-radius: 22px;
    background: #f7f9f8;
  }

  .section-title-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    margin-bottom: 20px;
  }

  .section-title-row h2 {
    margin: 0;
    color: #18221e;
    font-size: 24px;
  }

  .section-title-row p {
    margin: 6px 0 0;
    color: #707a75;
    font-size: 13px;
  }

  .verified-history {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: #154734;
    font-size: 13px;
    font-weight: 700;
  }

  .verified-history .material-symbols-outlined {
    font-size: 18px;
  }

  .project-list {
    display: grid;
    gap: 11px;
  }

  .project-history-card {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 14px;
    padding: 15px 16px;
    border: 1px solid #dfe5e2;
    border-radius: 12px;
    background: #ffffff;
    color: inherit;
    cursor: pointer;
    text-align: left;
    transition:
      border-color 0.15s ease,
      transform 0.15s ease,
      box-shadow 0.15s ease;
  }

  .project-history-card:hover {
    border-color: #aebfb6;
    box-shadow: 0 5px 14px rgb(0 0 0 / 5%);
    transform: translateY(-1px);
  }

  .project-icon {
    display: grid;
    width: 42px;
    height: 42px;
    flex-shrink: 0;
    place-items: center;
    border-radius: 9px;
    background: #eaf2ee;
    color: #154734;
  }

  .project-card-content {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 4px;
  }

  .project-card-content strong {
    color: #242c28;
    font-size: 15px;
  }

  .project-card-content span {
    color: #7a837f;
    font-size: 13px;
  }

  .project-arrow {
    color: #8b9690;
  }

  .projects-empty {
    margin: 0;
    color: #728079;
    font-size: 14px;
  }

  @media (max-width: 760px) {
    .projects-section {
      margin: 0 16px 16px;
      padding: 24px;
    }
  }
</style>
