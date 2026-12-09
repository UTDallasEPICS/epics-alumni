<script setup lang="ts">
  import AppShell from '~/components/layout/AppShell.vue'
  import PeopleFilter from '~/components/people/PeopleFilter.vue'
  import PeopleGrid from '~/components/people/PeopleGrid.vue'

  import {
    peopleQuerySchema,
    type PeopleDirectoryEntry,
    type PeopleDirectoryResponse,
    type PeopleType,
  } from '#shared/people'

  const route = useRoute()
  const request = useRequestFetch()

  const profileType = ref<PeopleType | 'all'>('all')
  const sort = ref<'name_asc' | 'name_desc'>('name_asc')
  const search = ref('')

  let searchTimer: ReturnType<typeof setTimeout> | undefined

  const query = computed(() => peopleQuerySchema.safeParse(route.query))

  const GROUPS: {
    type: PeopleType
    title: string
  }[] = [
    {
      type: 'alumni',
      title: 'Alumni',
    },
    {
      type: 'student',
      title: 'Current Students',
    },
    {
      type: 'mentor',
      title: 'Mentors',
    },
    {
      type: 'sponsor',
      title: 'Sponsors',
    },
    {
      type: 'community',
      title: 'Other Community',
    },
  ]

  watch(
    () => route.query,
    () => {
      const values = query.value.success ? query.value.data : peopleQuerySchema.parse({})

      const selectedType = values.types && !values.types.includes(',') ? values.types : ''

      profileType.value =
        selectedType === 'alumni' ||
        selectedType === 'student' ||
        selectedType === 'mentor' ||
        selectedType === 'sponsor' ||
        selectedType === 'community'
          ? selectedType
          : 'all'

      sort.value = values.sort
      search.value = values.q
    },
    {
      immediate: true,
    }
  )

  const { data, status, error, refresh } = await useAsyncData(
    'people-directory',
    () => {
      if (!query.value.success) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Invalid People directory filters.',
        })
      }

      return request<PeopleDirectoryResponse>('/api/people', {
        query: query.value.data,
      })
    },
    {
      watch: [() => route.fullPath],
    }
  )

  watch(
    error,
    (value) => {
      if (value?.statusCode === 401) {
        void navigateTo('/login', {
          replace: true,
        })
      }
    },
    {
      immediate: true,
    }
  )

  const groupedPeople = computed(() => {
    const people = data.value?.data ?? []

    return GROUPS.map((group) => ({
      ...group,
      people: people.filter((person) => person.personType === group.type),
    })).filter((group) => group.people.length > 0)
  })

  function currentQuery() {
    const nextQuery: Record<string, string> = {}

    if (profileType.value !== 'all') {
      nextQuery.types = profileType.value
    }

    if (sort.value !== 'name_asc') {
      nextQuery.sort = sort.value
    }

    const trimmedSearch = search.value.trim()

    if (trimmedSearch) {
      nextQuery.q = trimmedSearch
    }

    return nextQuery
  }

  watch([profileType, sort], async () => {
    await navigateTo({
      path: '/people',
      query: currentQuery(),
    })
  })

  watch(search, () => {
    if (searchTimer) {
      clearTimeout(searchTimer)
    }

    searchTimer = setTimeout(() => {
      void navigateTo({
        path: '/people',
        query: currentQuery(),
      })
    }, 250)
  })

  onBeforeUnmount(() => {
    if (searchTimer) {
      clearTimeout(searchTimer)
    }
  })

  function openProfile(person: PeopleDirectoryEntry) {
    void navigateTo(`/people/${encodeURIComponent(person.id)}`)
  }

  async function changePage(page: number) {
    if (!query.value.success || status.value === 'pending') {
      return
    }

    const nextQuery = currentQuery()

    if (page > 1) {
      nextQuery.page = String(page)
    }

    await navigateTo({
      path: '/people',
      query: nextQuery,
    })
  }
</script>

<template>
  <main class="people-page">
    <AppShell>
      <div class="people-content">
        <header class="page-heading">
          <h1>Profiles</h1>

          <PeopleFilter
            v-model="profileType"
            v-model:sort="sort"
            v-model:search="search"
            class="profile-filter"
          />
        </header>

        <section class="directory-results" :aria-busy="status === 'pending'" aria-live="polite">
          <div v-if="status === 'pending'" class="state-card" role="status">Loading profiles…</div>

          <div v-else-if="error" class="state-card" role="alert">
            <h2>Unable to load profiles</h2>
            <p>Please try again.</p>

            <button type="button" class="retry-button" @click="refresh()">Retry</button>
          </div>

          <template v-else-if="data">
            <div v-if="!data.data.length" class="state-card">
              <h2>No profiles found</h2>
              <p>Try a different search or profile type.</p>
            </div>

            <div v-else-if="profileType === 'all'" class="profile-groups">
              <section v-for="group in groupedPeople" :key="group.type" class="profile-group">
                <div class="group-heading">
                  <h2>{{ group.title }}</h2>
                </div>

                <PeopleGrid :people="group.people" @open="openProfile" />
              </section>
            </div>

            <PeopleGrid v-else :people="data.data" @open="openProfile" />

            <nav
              v-if="data.pagination.totalPages > 1"
              class="pagination"
              aria-label="Profile directory pages"
            >
              <button
                type="button"
                class="page-button"
                :disabled="!data.pagination.hasPreviousPage"
                @click="changePage(data.pagination.page - 1)"
              >
                Previous
              </button>

              <span> Page {{ data.pagination.page }} of {{ data.pagination.totalPages }} </span>

              <button
                type="button"
                class="page-button"
                :disabled="!data.pagination.hasNextPage"
                @click="changePage(data.pagination.page + 1)"
              >
                Next
              </button>
            </nav>
          </template>
        </section>
      </div>
    </AppShell>
  </main>
</template>

<style scoped>
  .people-page {
    min-height: 100vh;
    background: #f3f2ef;
    color: #18201c;
  }

  .people-content {
    width: 100%;
    max-width: 1040px;
    margin: 0 auto;
    padding: 34px 0 64px;
  }

  .page-heading {
    margin-bottom: 26px;
  }

  .page-heading h1 {
    margin: 0 0 14px;
    color: #1b211e;
    font-size: 28px;
    font-weight: 700;
  }

  .profile-filter {
    margin-top: 2px;
  }

  .directory-results {
    min-height: 260px;
  }

  .profile-groups {
    display: grid;
    gap: 34px;
  }

  .profile-group {
    min-width: 0;
  }

  .group-heading {
    margin-bottom: 16px;
    padding-bottom: 9px;
    border-bottom: 1px solid #d2d6d4;
  }

  .group-heading h2 {
    margin: 0;
    color: #1f2823;
    font-size: 20px;
    font-weight: 700;
  }

  .state-card {
    padding: 28px;
    border: 1px solid #d9ddda;
    border-radius: 10px;
    background: #ffffff;
    color: #69726d;
  }

  .state-card h2 {
    margin: 0 0 6px;
    color: #1e2521;
    font-size: 19px;
  }

  .state-card p {
    margin: 0;
  }

  .retry-button,
  .page-button {
    padding: 9px 14px;
    border: 1px solid #cbd2ce;
    border-radius: 8px;
    background: #ffffff;
    color: #26302b;
    cursor: pointer;
    font: inherit;
    font-weight: 700;
  }

  .retry-button {
    margin-top: 14px;
    border-color: #154734;
    background: #154734;
    color: #ffffff;
  }

  .pagination {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    margin-top: 28px;
    color: #69726d;
    font-size: 14px;
  }

  .page-button:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }

  @media (max-width: 760px) {
    .people-content {
      padding-top: 24px;
      padding-bottom: 88px;
    }

    .page-heading h1 {
      font-size: 26px;
    }

    .profile-groups {
      gap: 28px;
    }
  }
</style>
