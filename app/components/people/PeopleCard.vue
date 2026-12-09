<script setup lang="ts">
  import type { PeopleDirectoryEntry } from '#shared/people'

  const props = defineProps<{
    person: PeopleDirectoryEntry
  }>()

  const emit = defineEmits<{
    open: [person: PeopleDirectoryEntry]
  }>()

  function initials(name: string) {
    return name
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase()
  }

  const graduationText = computed(() => {
    return props.person.graduationYear ? `Class of ${props.person.graduationYear}` : ''
  })

  const description = computed(() => {
    const person = props.person

    if (person.personType === 'student') {
      return person.major ?? ''
    }

    if (person.personType === 'alumni') {
      return [person.jobTitle, person.company].filter(Boolean).join(' · ')
    }

    return [person.jobTitle, person.company, person.epicsConnection].filter(Boolean).join(' · ')
  })
</script>

<template>
  <article
    class="profile-card"
    tabindex="0"
    role="link"
    :aria-label="`View ${person.name}'s profile`"
    @click="emit('open', person)"
    @keydown.enter="emit('open', person)"
    @keydown.space.prevent="emit('open', person)"
  >
    <span class="avatar" aria-hidden="true">
      <img v-if="person.imageUrl" :src="person.imageUrl" alt="" />

      <span v-else>
        {{ initials(person.name) || '?' }}
      </span>
    </span>

    <h2 class="profile-name">
      {{ person.name }}
    </h2>

    <p v-if="graduationText" class="profile-meta">
      {{ graduationText }}
    </p>

    <p v-if="description" class="profile-description">
      {{ description }}
    </p>
  </article>
</template>

<style scoped>
  .profile-card {
    display: flex;
    min-width: 0;
    min-height: 226px;
    align-items: center;
    flex-direction: column;
    justify-content: flex-start;
    padding: 28px 16px 22px;
    border: 1px solid #d9ddda;
    border-radius: 10px;
    background: #ffffff;
    cursor: pointer;
    text-align: center;
    transition:
      border-color 0.16s ease,
      box-shadow 0.16s ease,
      transform 0.16s ease;
  }

  .profile-card:hover,
  .profile-card:focus-visible {
    border-color: #b8c1bc;
    box-shadow: 0 5px 16px rgb(0 0 0 / 6%);
    outline: none;
    transform: translateY(-1px);
  }

  .avatar {
    display: grid;
    width: 68px;
    height: 68px;
    place-items: center;
    overflow: hidden;
    border-radius: 50%;
    background: #edf0ee;
    color: #4c5952;
    font-size: 18px;
    font-weight: 700;
  }

  .avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .profile-name {
    width: 100%;
    overflow: hidden;
    margin: 18px 0 0;
    color: #1e2521;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .profile-meta,
  .profile-description {
    width: 100%;
    overflow: hidden;
    margin: 9px 0 0;
    color: #7d8581;
    font-size: 12px;
    line-height: 1.5;
    text-overflow: ellipsis;
  }

  .profile-description {
    display: -webkit-box;
    min-height: 36px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    white-space: normal;
  }
</style>
