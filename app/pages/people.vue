<script setup lang="ts">
  import { useInfiniteScroll } from '@vueuse/core'

  interface Person {
    id: string
    name: string
    profileType: 'Alumni' | 'Student'
    graduationYear: number
    description: string
    photoUrl: string | null
  }

  const { searchQuery, profileType } = usePeopleSearch()

  const people = ref<Person[]>([])
  const skip = ref(0)
  const isLoading = ref(false)
  const hasMore = ref(true)
  const error = ref('')

  const pageSize = 15
  let requestVersion = 0

  // Fetches the next page of people.
  async function fetchPeople(version: number) {
    if (isLoading.value || !hasMore.value) return

    isLoading.value = true
    error.value = ''

    try {
      const results = await $fetch<Person[]>('/api/people', {
        query: {
          skip: skip.value,
          search: searchQuery.value.trim(),
          profileType: profileType.value,
        },
      })

      if (version !== requestVersion) return

      people.value.push(...results)
      skip.value += results.length
      hasMore.value = results.length === pageSize
    } catch (err) {
      if (version === requestVersion) {
        error.value = 'Unable to load profiles. Please try again.'
        console.error('People API error:', err)
      }
    } finally {
      if (version === requestVersion) {
        isLoading.value = false
      }
    }
  }

  // Resets the list when search or profile type changes.
  watch(
    [searchQuery, profileType],
    () => {
      requestVersion++
      people.value = []
      skip.value = 0
      hasMore.value = true
      isLoading.value = false
      error.value = ''

      fetchPeople(requestVersion)
    },
    { immediate: true }
  )

  // Loads more profiles when the user scrolls near the bottom.
  useInfiniteScroll(null, () => fetchPeople(requestVersion), {
    distance: 300,
    canLoadMore: () => hasMore.value && !isLoading.value,
  })
</script>

<template>
  <div class="min-h-screen bg-[#f3f2ef] px-8 py-7 md:px-40">
    <h1 class="mb-2 text-2xl font-bold">Profiles</h1>

    <!-- Profile type filter -->
    <div class="mb-6 flex items-center gap-3">
      <span class="font-medium">Select Profile Type:</span>

      <select
        v-model="profileType"
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-green-700"
      >
        <option value="">All Profiles</option>
        <option value="Alumni">Alumni</option>
        <option value="Student">Student</option>
      </select>
    </div>

    <!-- People cards -->
    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
      <UCard
        v-for="person in people"
        :key="person.id"
        class="hover:ring-primary transition hover:bg-[#D9D9D9] hover:ring-3 dark:hover:bg-[#273543]"
      >
        <div class="flex flex-col items-center text-center">
          <UAvatar
            :src="person.photoUrl || undefined"
            :alt="person.name"
            icon="i-lucide-user"
            class="mb-3 size-22"
            :ui="{ icon: 'size-12' }"
          />

          <h2 class="mb-2 text-lg font-semibold dark:text-gray-300">
            {{ person.name }}
          </h2>

          <p class="text-sm leading-6 text-gray-500">
            {{ person.profileType }}
          </p>

          <p class="text-sm leading-6 text-gray-500">Graduation: {{ person.graduationYear }}</p>

          <p class="text-sm leading-6 text-gray-500">
            {{ person.description }}
          </p>
        </div>
      </UCard>
    </div>

    <!-- Loading state -->
    <div v-if="isLoading" class="py-8 text-center text-gray-500">Loading profiles...</div>

    <!-- Error state -->
    <div v-if="error" class="py-8 text-center text-red-600">
      {{ error }}
      <UButton class="ml-2" color="neutral" variant="outline" @click="fetchPeople(requestVersion)">
        Retry
      </UButton>
    </div>

    <!-- Empty state -->
    <div v-if="!isLoading && !error && people.length === 0" class="py-12 text-center text-gray-500">
      No profiles found.
    </div>

    <!-- End of list -->
    <div v-if="!hasMore && people.length > 0" class="py-8 text-center text-sm text-gray-500">
      You've reached the end of the profiles.
    </div>
  </div>
</template>
