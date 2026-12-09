<script setup lang="ts">
  import type { ProfileProject } from '../../../shared/profile'

  defineProps<{
    project: ProfileProject
  }>()

  const emit = defineEmits<{
    close: []
  }>()
</script>

<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <section class="modal-card" role="dialog" aria-modal="true" aria-label="Project details">
      <div class="modal-heading">
        <div>
          <span class="modal-eyebrow">
            {{ project.projectCategory }}
          </span>

          <h2>
            {{ project.projectTitle }}
          </h2>

          <p v-if="project.organization">
            {{ project.organization }}
          </p>
        </div>

        <button
          type="button"
          class="close-button"
          aria-label="Close project details"
          @click="emit('close')"
        >
          ×
        </button>
      </div>

      <div class="semester-list">
        <article v-for="semester in project.semesters" :key="semester.id" class="semester-card">
          <h3>
            {{ semester.term }}
            {{ semester.year }}
          </h3>

          <span v-if="semester.status" class="semester-status">
            {{ semester.status }}
          </span>

          <p v-if="semester.description" class="semester-description">
            {{ semester.description }}
          </p>

          <div v-if="semester.skills.length" class="detail-block">
            <strong>Skills</strong>

            <div class="chip-list">
              <span v-for="skill in semester.skills" :key="skill" class="detail-chip">
                {{ skill }}
              </span>
            </div>
          </div>

          <div v-if="semester.semesterGoals.length" class="detail-block">
            <strong>Semester goals</strong>

            <ul>
              <li v-for="goal in semester.semesterGoals" :key="goal">
                {{ goal }}
              </li>
            </ul>
          </div>
        </article>
      </div>

      <div class="modal-actions">
        <button type="button" class="secondary-button" @click="emit('close')">Close</button>

        <NuxtLink to="/projects" class="projects-button">
          View Projects page

          <span class="material-symbols-outlined"> arrow_forward </span>
        </NuxtLink>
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
    width: min(100%, 720px);
    max-height: calc(100vh - 48px);
    overflow-y: auto;
    border-radius: 20px;
    background: #ffffff;
    box-shadow: 0 22px 70px rgb(0 0 0 / 20%);
  }

  .modal-heading {
    display: flex;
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

  .modal-eyebrow {
    display: inline-block;
    margin-bottom: 6px;
    color: #154734;
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
  }

  .close-button {
    width: 38px;
    height: 38px;
    border: 0;
    border-radius: 50%;
    background: #f0f2f1;
    cursor: pointer;
    font-size: 26px;
  }

  .semester-list {
    display: grid;
    gap: 16px;
    padding: 22px 30px;
  }

  .semester-card {
    padding: 20px;
    border: 1px solid #e1e6e3;
    border-radius: 14px;
    background: #fafbfa;
  }

  .semester-card h3 {
    margin: 0;
    color: #1e2924;
  }

  .semester-status {
    display: inline-block;
    margin-top: 6px;
    padding: 4px 9px;
    border-radius: 999px;
    background: #e8f1ec;
    color: #154734;
    font-size: 11px;
    font-weight: 700;
  }

  .semester-description {
    margin: 15px 0 0;
    color: #56625c;
    line-height: 1.6;
  }

  .detail-block {
    margin-top: 18px;
  }

  .detail-block ul {
    margin: 8px 0 0;
    padding-left: 20px;
    color: #59655f;
  }

  .chip-list {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-top: 9px;
  }

  .detail-chip {
    padding: 5px 9px;
    border-radius: 999px;
    background: #edf2ef;
    color: #355047;
    font-size: 12px;
  }

  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 18px 30px 28px;
    border-top: 1px solid #e8ecea;
  }

  .secondary-button,
  .projects-button {
    padding: 11px 17px;
    border-radius: 11px;
    font-weight: 700;
  }

  .secondary-button {
    border: 0;
    background: #edf0ee;
    color: #26342e;
    cursor: pointer;
  }

  .projects-button {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    background: #154734;
    color: #ffffff;
    text-decoration: none;
  }
</style>
