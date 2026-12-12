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

  const roleInfo = {
    alumni: { label: 'Alumni', icon: 'school' },
    student: { label: 'Student', icon: 'person' },
    mentor: { label: 'Mentor', icon: 'groups' },
    sponsor: { label: 'Sponsor', icon: 'business' },
    community: { label: 'Community', icon: 'diversity_3' },
  } as const

  const role = computed(() => roleInfo[props.person.personType])

  const details = computed(() => {
    const person = props.person

    return [
      {
        label: 'Graduation year',
        value: person.graduationYear ? `Class of ${person.graduationYear}` : '',
      },
      {
        label: 'Major',
        value: person.major,
      },
      {
        label: 'Job title',
        value: person.jobTitle,
      },
      {
        label: 'Company',
        value: person.company,
      },
    ].filter((item) => item.value)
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
    <span class="role-pill" :class="`role-${person.personType}`">
      <span class="material-symbols-outlined" aria-hidden="true">
        {{ role.icon }}
      </span>

      {{ role.label }}
    </span>

    <span class="avatar" aria-hidden="true">
      <img v-if="person.imageUrl" :src="person.imageUrl" alt="" />

      <span v-else>
        {{ initials(person.name) || '?' }}
      </span>
    </span>

    <h2 class="profile-name">
      {{ person.name }}
    </h2>

    <dl v-if="details.length" class="profile-details">
      <div v-for="detail in details" :key="detail.label" class="detail-box">
        <dt class="sr-only-label">
          {{ detail.label }}
        </dt>

        <dd>{{ detail.value }}</dd>
      </div>
    </dl>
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
    padding: 12px 16px 22px;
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
    flex-shrink: 0;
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

  .role-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    align-self: flex-end;
    margin: 0 -4px 10px 0;
    padding: 4px 9px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.4;
  }

  .role-pill .material-symbols-outlined {
    font-size: 14px;
    line-height: 1;
    flex-shrink: 0;
    position: relative;
    top: 1px;
  }

  .role-alumni {
    background: #e4f0e9;
    color: #245c40;
  }

  .role-student {
    background: #e8f0fc;
    color: #274e85;
  }

  .role-mentor {
    background: #f0eafa;
    color: #65428c;
  }

  .role-sponsor {
    background: #fff0d9;
    color: #80520d;
  }

  .role-community {
    background: #edf0ee;
    color: #46564e;
  }

  .profile-details {
    display: grid;
    gap: 5px;
    width: 100%;
    margin: 12px 0 0;
    padding: 10px 8px;
    background: #f4f6f4;
    border: 1px solid #e3e8e4;
    border-radius: 8px;
  }

  .detail-box {
    padding: 0;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .sr-only-label {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .detail-box dd {
    margin: 0;
    color: #24332b;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.4;
  }
</style>
