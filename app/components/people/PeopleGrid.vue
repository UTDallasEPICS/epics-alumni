<script setup lang="ts">
  import type { PeopleDirectoryEntry } from '#shared/people'

  defineProps<{
    people: PeopleDirectoryEntry[]
  }>()

  const emit = defineEmits<{
    open: [person: PeopleDirectoryEntry]
  }>()
</script>

<template>
  <div class="people-grid">
    <PeopleCard
      v-for="person in people"
      :key="person.id"
      :person="person"
      @open="emit('open', $event)"
    />
  </div>
</template>

<style scoped>
  .people-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 14px;
  }

  @media (max-width: 1050px) {
    .people-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  @media (max-width: 860px) {
    .people-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (max-width: 650px) {
    .people-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 420px) {
    .people-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
