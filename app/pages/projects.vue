<script setup lang="ts">
  import { useInfiniteScroll } from '@vueuse/core'

  import AppShell from '~/components/layout/AppShell.vue'
  import ProjectEditor from '~/components/admin/ProjectEditor.vue'

  const { isAdmin } = useAdminAccess()
  const editingProject = ref(false)
  const creationMode = ref<'create' | 'semester' | null>(null)

  interface Project {
    id: string
    projectId?: string
    projectTitle: string
    organization?: string | null
    projectCategory: string
    semester: string
    status: string
    description: string
  }

  interface ProjectPerson {
    id: string
    name: string
    profileId: string | null
  }

  interface ProjectDetail {
    id: string
    projectId: string
    projectTitle: string
    organization: string | null
    projectCategory: string
    semester: string
    term: string
    year: number
    status: string
    description: string
    semesterGoals: string[]
    skills: string[]
    students: ProjectPerson[]
    mentors: ProjectPerson[]
  }

  interface SemesterOption {
    semester: string
  }

  const PAGE_SIZE = 15

  const route = useRoute()

  /*
   * Shared navbar/global search.
   *
   * IMPORTANT:
   * useProjectSearch() exposes searchQuery,
   * not search.
   */
  const { searchQuery: globalSearch } = useProjectSearch()

  const selectedSemester = ref('')
  const localSearch = ref('')

  const projects = ref<Project[]>([])
  const semesters = ref<string[]>([])

  const loading = ref(false)
  const loadingMore = ref(false)
  const hasMore = ref(true)
  const loadError = ref('')

  const selectedProject = ref<ProjectDetail | null>(null)

  const selectedProjectLoading = ref(false)

  const selectedProjectError = ref('')

  const projectListElement = ref<HTMLElement | null>(null)

  let requestVersion = 0

  /* -------------------------------------------------------------------------- */
  /*                             Semester helpers                               */
  /* -------------------------------------------------------------------------- */

  function semesterRank(value: string) {
    const match = value.match(/^(Spring|Summer|Fall)\s+(\d{4})$/i)

    if (!match) {
      return 0
    }

    const term = match[1]!.toLowerCase()

    const year = Number(match[2]!)

    const termRank = term === 'fall' ? 3 : term === 'summer' ? 2 : 1

    return year * 10 + termRank
  }

  function visibleStatus(status: string) {
    const normalized = status.trim().toLowerCase()

    if (normalized === 'new project') {
      return 'New Project'
    }

    if (normalized === 'continuing project') {
      return 'Continuing Project'
    }

    if (normalized === 'cancelled' || normalized === 'canceled') {
      return 'Cancelled'
    }

    return null
  }

  function statusClass(status: string) {
    if (visibleStatus(status) === 'Cancelled') {
      return 'status-cancelled'
    }

    return visibleStatus(status) === 'New Project' ? 'status-new' : 'status-continuing'
  }

  /* -------------------------------------------------------------------------- */
  /*                              Search helpers                                */
  /* -------------------------------------------------------------------------- */

  const effectiveSearch = computed(() => {
    const local = localSearch.value.trim()

    if (local) {
      return local
    }

    return globalSearch.value.trim()
  })

  watch(globalSearch, () => {
    if (!localSearch.value.trim()) {
      void reloadProjects()
    }
  })

  /* -------------------------------------------------------------------------- */
  /*                             Load semesters                                 */
  /* -------------------------------------------------------------------------- */

  async function loadSemesters() {
    try {
      const response = await $fetch<string[] | SemesterOption[]>('/api/projects/semester')

      const values = response
        .map((item) => {
          if (typeof item === 'string') {
            return item
          }

          return item.semester
        })
        .filter(Boolean)

      values.sort((left, right) => semesterRank(right) - semesterRank(left))

      semesters.value = values

      if (!selectedSemester.value && values.length) {
        selectedSemester.value = values[0]!
      }
    } catch (error) {
      console.error('Unable to load semesters:', error)

      semesters.value = []
    }
  }

  /* -------------------------------------------------------------------------- */
  /*                              Load projects                                 */
  /* -------------------------------------------------------------------------- */

  async function fetchProjects(offset: number) {
    return await $fetch<Project[]>('/api/projects', {
      query: {
        skip: offset,

        semester: selectedSemester.value,

        search: effectiveSearch.value || undefined,
      },
    })
  }

  async function reloadProjects() {
    if (!selectedSemester.value) {
      return
    }

    const version = ++requestVersion

    loading.value = true

    loadError.value = ''

    hasMore.value = true

    try {
      const response = await fetchProjects(0)

      if (version !== requestVersion) {
        return
      }

      projects.value = response

      hasMore.value = response.length >= PAGE_SIZE
    } catch (error) {
      if (version !== requestVersion) {
        return
      }

      console.error('Unable to load projects:', error)

      projects.value = []

      loadError.value = 'Unable to load projects.'
    } finally {
      if (version === requestVersion) {
        loading.value = false
      }
    }
  }

  async function loadMoreProjects() {
    if (loading.value || loadingMore.value || !hasMore.value || !selectedSemester.value) {
      return
    }

    loadingMore.value = true

    try {
      const response = await fetchProjects(projects.value.length)

      projects.value.push(...response)

      hasMore.value = response.length >= PAGE_SIZE
    } catch (error) {
      console.error('Unable to load more projects:', error)
    } finally {
      loadingMore.value = false
    }
  }

  useInfiniteScroll(projectListElement, () => loadMoreProjects(), {
    distance: 500,
  })

  /* -------------------------------------------------------------------------- */
  /*                             Project popup                                  */
  /* -------------------------------------------------------------------------- */

  async function openProject(project: Project) {
    selectedProjectError.value = ''

    selectedProjectLoading.value = true

    selectedProject.value = {
      id: project.id,

      projectId: project.projectId ?? '',

      projectTitle: project.projectTitle,

      organization: project.organization ?? null,

      projectCategory: project.projectCategory,

      semester: project.semester,

      term: '',

      year: 0,

      status: project.status,

      description: project.description,

      semesterGoals: [],

      skills: [],

      students: [],

      mentors: [],
    }

    try {
      const response = await $fetch<ProjectDetail>(
        `/api/projects/${encodeURIComponent(project.id)}`
      )

      selectedProject.value = response
    } catch (error) {
      console.error('Unable to load project details:', error)

      selectedProjectError.value = 'Unable to load project details.'
    } finally {
      selectedProjectLoading.value = false
    }
  }

  async function refreshEditedProject() {
    const current = selectedProject.value
    editingProject.value = false
    if (current) await openProject(current)
    await reloadProjects()
  }

  function startCreate(existing?: ProjectDetail) {
    creationMode.value = existing ? 'semester' : 'create'
    editingProject.value = false
    selectedProjectError.value = ''
    selectedProjectLoading.value = false
    selectedProject.value = {
      id: '',
      projectId: existing?.projectId ?? '',
      projectTitle: existing?.projectTitle ?? '',
      organization: existing?.organization ?? null,
      projectCategory: existing?.projectCategory ?? '',
      semester: '',
      term: '',
      year: 0,
      status: existing ? 'Continuing Project' : 'New Project',
      description: '',
      semesterGoals: [],
      skills: [],
      students: [],
      mentors: [],
    }
  }

  async function afterCreated(result: { id: string; semester: string }) {
    closeProject()
    await loadSemesters()
    selectedSemester.value = result.semester
    localSearch.value = ''
    globalSearch.value = ''
    await reloadProjects()
    const created = projects.value.find((p) => p.id === result.id)
    if (created) await openProject(created)
  }

  function closeProject() {
    creationMode.value = null
    editingProject.value = false
    selectedProject.value = null

    selectedProjectError.value = ''

    selectedProjectLoading.value = false
  }

  /* -------------------------------------------------------------------------- */
  /*                         Lock page behind modal                             */
  /* -------------------------------------------------------------------------- */

  let savedBodyOverflow = ''
  let savedBodyPaddingRight = ''

  function lockBodyScroll() {
    if (!import.meta.client) {
      return
    }

    savedBodyOverflow = document.body.style.overflow

    savedBodyPaddingRight = document.body.style.paddingRight

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`
    }

    document.body.style.overflow = 'hidden'
  }

  function unlockBodyScroll() {
    if (!import.meta.client) {
      return
    }

    document.body.style.overflow = savedBodyOverflow

    document.body.style.paddingRight = savedBodyPaddingRight
  }

  watch(
    () => selectedProject.value !== null,
    (isOpen) => {
      if (isOpen) {
        lockBodyScroll()
      } else {
        unlockBodyScroll()
      }
    }
  )

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && selectedProject.value) {
      closeProject()
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeydown)

    unlockBodyScroll()
  })

  /* -------------------------------------------------------------------------- */
  /*                             Search debounce                                */
  /* -------------------------------------------------------------------------- */

  let searchTimer: ReturnType<typeof setTimeout> | undefined

  watch(localSearch, () => {
    clearTimeout(searchTimer)

    searchTimer = setTimeout(() => {
      void reloadProjects()
    }, 250)
  })

  watch(selectedSemester, () => {
    if (selectedSemester.value) {
      void reloadProjects()
    }
  })

  /* -------------------------------------------------------------------------- */
  /*                                Startup                                     */
  /* -------------------------------------------------------------------------- */

  onMounted(async () => {
    await loadSemesters()

    const routeSemester = typeof route.query.semester === 'string' ? route.query.semester : ''

    if (routeSemester && semesters.value.includes(routeSemester)) {
      selectedSemester.value = routeSemester
    }

    if (selectedSemester.value) {
      await reloadProjects()
    }
  })
</script>

<template>
  <main class="projects-page">
    <AppShell>
      <div class="projects-content">
        <header class="page-header">
          <h1>Projects</h1>

          <p>Explore UTDesign EPICS projects across semesters.</p>
          <button v-if="isAdmin" type="button" class="admin-edit-button" @click="startCreate()">
            Create Project
          </button>
        </header>

        <section class="filters">
          <div class="semester-field">
            <label for="semester-select"> Semester </label>

            <select id="semester-select" v-model="selectedSemester" class="semester-select">
              <option v-for="semester in semesters" :key="semester" :value="semester">
                {{ semester }}
              </option>
            </select>
          </div>

          <div class="project-search-wrap">
            <span class="material-symbols-outlined search-icon" aria-hidden="true"> search </span>

            <input
              v-model="localSearch"
              class="project-search"
              type="search"
              placeholder="Search projects..."
              aria-label="Search projects"
              maxlength="120"
            />
          </div>
        </section>

        <p v-if="!loading && !loadError" class="project-count">
          {{ projects.length }}
          {{ projects.length === 1 ? 'project' : 'projects' }}
        </p>

        <section v-if="loadError" class="state-card" role="alert">
          <p>
            {{ loadError }}
          </p>

          <button type="button" class="retry-button" @click="reloadProjects">Try again</button>
        </section>

        <section v-else-if="loading" class="project-list">
          <div v-for="index in 6" :key="index" class="project-card skeleton-card">
            <div class="skeleton-line short" />
            <div class="skeleton-line title" />
            <div class="skeleton-line medium" />
            <div class="skeleton-line" />
          </div>
        </section>

        <section v-else ref="projectListElement" class="project-list">
          <button
            v-for="project in projects"
            :key="project.id"
            type="button"
            class="project-card"
            @click="openProject(project)"
          >
            <div class="project-card-main">
              <div class="project-badges">
                <span class="semester-badge">
                  {{ project.semester }}
                </span>

                <span
                  v-if="visibleStatus(project.status)"
                  class="status-badge"
                  :class="statusClass(project.status)"
                >
                  {{ visibleStatus(project.status) }}
                </span>
              </div>

              <h2>
                {{ project.projectTitle }}
              </h2>

              <p class="project-category">
                {{ project.projectCategory }}
              </p>

              <p class="project-card-description">
                {{ project.description }}
              </p>
            </div>

            <span class="material-symbols-outlined project-arrow" aria-hidden="true">
              chevron_right
            </span>
          </button>

          <p v-if="!projects.length" class="empty-projects">
            No projects were found for this semester.
          </p>

          <div v-if="loadingMore" class="load-more-state">Loading more projects...</div>
        </section>
      </div>
    </AppShell>

    <Teleport to="body">
      <div
        v-if="selectedProject"
        class="project-modal-overlay"
        role="presentation"
        @click.self="closeProject"
        @wheel.self.prevent
        @touchmove.self.prevent
      >
        <section
          class="project-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <header class="project-modal-header">
            <div class="project-modal-heading">
              <h2 id="project-modal-title">
                {{
                  creationMode === 'create'
                    ? 'Create Project'
                    : creationMode === 'semester'
                      ? 'Add Semester — ' + selectedProject.projectTitle
                      : selectedProject.projectTitle
                }}
              </h2>

              <div v-if="!creationMode" class="project-modal-meta">
                <span>
                  {{ selectedProject.projectCategory }}
                </span>

                <span aria-hidden="true"> · </span>

                <span>
                  {{ selectedProject.semester }}
                </span>

                <template v-if="visibleStatus(selectedProject.status)">
                  <span aria-hidden="true"> · </span>

                  <span class="status-badge" :class="statusClass(selectedProject.status)">
                    {{ visibleStatus(selectedProject.status) }}
                  </span>
                </template>
              </div>
            </div>

            <button
              v-if="
                isAdmin &&
                !selectedProjectLoading &&
                !selectedProjectError &&
                !editingProject &&
                !creationMode
              "
              type="button"
              class="admin-edit-button"
              @click="editingProject = true"
            >
              Edit Project
            </button>

            <button
              v-if="
                isAdmin &&
                !selectedProjectLoading &&
                !selectedProjectError &&
                !editingProject &&
                !creationMode &&
                selectedProject.projectId
              "
              type="button"
              class="admin-edit-button"
              @click="startCreate(selectedProject)"
            >
              Add Semester
            </button>

            <button
              type="button"
              class="project-modal-close"
              aria-label="Close project details"
              @click="closeProject"
            >
              ×
            </button>
          </header>

          <div class="project-modal-body">
            <div v-if="selectedProjectLoading" class="modal-state">Loading project details...</div>

            <div v-else-if="selectedProjectError" class="modal-state modal-error">
              {{ selectedProjectError }}
            </div>

            <ProjectEditor
              v-else-if="creationMode && isAdmin"
              :key="creationMode"
              :project="selectedProject"
              :mode="creationMode"
              :canonical-id="selectedProject.projectId || undefined"
              @cancel="closeProject"
              @created="afterCreated"
            />

            <ProjectEditor
              v-else-if="editingProject && isAdmin"
              :key="selectedProject.id"
              :project="selectedProject"
              @cancel="editingProject = false"
              @saved="refreshEditedProject"
            />

            <template v-else>
              <section v-if="selectedProject.organization" class="detail-section">
                <h3>Partner / Organization</h3>

                <p>
                  {{ selectedProject.organization }}
                </p>
              </section>

              <section class="detail-section">
                <h3>Description</h3>

                <p class="description-text">
                  {{ selectedProject.description }}
                </p>
              </section>

              <section v-if="selectedProject.semesterGoals.length" class="detail-section">
                <h3>Semester goals</h3>

                <ul class="detail-list">
                  <li v-for="goal in selectedProject.semesterGoals" :key="goal">
                    {{ goal }}
                  </li>
                </ul>
              </section>

              <section v-if="selectedProject.skills.length" class="detail-section">
                <h3>Skills</h3>

                <div class="skill-list">
                  <span v-for="skill in selectedProject.skills" :key="skill" class="skill-chip">
                    {{ skill }}
                  </span>
                </div>
              </section>

              <section class="detail-section">
                <h3>Student contributors</h3>

                <ul v-if="selectedProject.students.length" class="participant-list">
                  <li v-for="student in selectedProject.students" :key="student.id">
                    <NuxtLink
                      v-if="student.profileId"
                      :to="`/people/${encodeURIComponent(student.profileId)}`"
                      class="profile-link"
                    >
                      {{ student.name }}
                    </NuxtLink>

                    <span v-else>
                      {{ student.name }}
                    </span>
                  </li>
                </ul>

                <p v-else class="empty-detail">
                  No students are currently listed for this project.
                </p>
              </section>

              <section v-if="selectedProject.mentors.length" class="detail-section mentor-section">
                <h3>Mentors</h3>

                <ul class="participant-list">
                  <li v-for="mentor in selectedProject.mentors" :key="mentor.id">
                    <NuxtLink
                      v-if="mentor.profileId"
                      :to="`/people/${encodeURIComponent(mentor.profileId)}`"
                      class="profile-link"
                    >
                      {{ mentor.name }}
                    </NuxtLink>

                    <span v-else>
                      {{ mentor.name }}
                    </span>
                  </li>
                </ul>
              </section>
            </template>
          </div>
        </section>
      </div>
    </Teleport>
  </main>
</template>

<style scoped>
  .admin-edit-button {
    background: #154734;
    color: white;
    border-radius: 7px;
    padding: 8px 12px;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
  }
  .projects-page {
    min-height: 100vh;
    background: #f3f2ef;
    color: #17211d;
  }

  .projects-content {
    width: 100%;
    max-width: 1040px;
    margin: 0 auto;
    padding: 34px 0 56px;
  }

  .page-header {
    margin-bottom: 28px;
  }

  .page-header h1 {
    margin: 0;
    color: #17211d;
    font-size: 30px;
    font-weight: 700;
    line-height: 1.2;
  }

  .page-header p {
    margin: 9px 0 0;
    color: #68736d;
    font-size: 15px;
    line-height: 1.5;
  }

  .filters {
    display: grid;
    grid-template-columns: minmax(190px, 240px) minmax(260px, 1fr);
    align-items: end;
    gap: 20px;
    margin-bottom: 26px;
  }

  .semester-field {
    display: grid;
    gap: 8px;
  }

  .semester-field label {
    color: #303934;
    font-size: 13px;
    font-weight: 700;
  }

  .semester-select {
    width: 100%;
    height: 44px;
    padding: 0 40px 0 13px;
    border: 1px solid #ccd3cf;
    border-radius: 7px;
    background: #ffffff;
    color: #202923;
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }

  .project-search-wrap {
    position: relative;
  }

  .search-icon {
    position: absolute;
    top: 50%;
    left: 13px;
    color: #8b958f;
    font-size: 21px;
    pointer-events: none;
    transform: translateY(-50%);
  }

  .project-search {
    width: 100%;
    height: 44px;
    padding: 0 14px 0 43px;
    border: 1px solid #ccd3cf;
    border-radius: 7px;
    outline: none;
    background: #ffffff;
    color: #202923;
    font: inherit;
    font-size: 14px;
  }

  .project-search:focus {
    border-color: #6f9180;
    box-shadow: 0 0 0 3px rgb(42 92 67 / 8%);
  }

  .project-count {
    margin: 0 0 17px;
    color: #69756f;
    font-size: 14px;
  }

  .project-list {
    display: grid;
    gap: 14px;
  }

  .project-card {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    gap: 28px;
    padding: 22px 24px;
    border: 1px solid #d5dbd7;
    border-radius: 12px;
    background: #ffffff;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition:
      border-color 120ms ease,
      box-shadow 120ms ease,
      transform 120ms ease;
  }

  .project-card:hover {
    border-color: #aebbb4;
    box-shadow: 0 4px 14px rgb(23 33 29 / 7%);
    transform: translateY(-1px);
  }

  .project-card-main {
    min-width: 0;
  }

  .project-badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
  }

  .semester-badge,
  .status-badge {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    padding: 4px 9px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
  }

  .semester-badge {
    background: #f0f2f0;
    color: #59645e;
  }

  .status-new {
    background: #e8f2ec;
    color: #245c40;
  }

  .status-continuing {
    background: #e8f0fc;
    color: #274e85;
  }

  .status-cancelled {
    background: #fbe9e9;
    color: #a33c3c;
  }

  .project-card h2 {
    margin: 0;
    color: #17211d;
    font-size: 20px;
    font-weight: 700;
    line-height: 1.3;
  }

  .project-category {
    margin: 5px 0 0;
    color: #526059;
    font-size: 14px;
    font-weight: 600;
  }

  .project-card-description {
    display: -webkit-box;
    overflow: hidden;
    margin: 12px 0 0;
    color: #637069;
    font-size: 14px;
    line-height: 1.55;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .project-arrow {
    flex: 0 0 auto;
    color: #68746d;
    font-size: 28px;
  }

  .empty-projects,
  .load-more-state {
    padding: 28px;
    color: #738079;
    text-align: center;
  }

  .state-card {
    padding: 34px;
    border: 1px solid #d5dbd7;
    border-radius: 12px;
    background: #ffffff;
    text-align: center;
  }

  .state-card p {
    margin: 0 0 16px;
    color: #65716b;
  }

  .retry-button {
    padding: 9px 16px;
    border: 0;
    border-radius: 7px;
    background: #245c40;
    color: #ffffff;
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }

  .skeleton-card {
    display: block;
    cursor: default;
  }

  .skeleton-line {
    height: 13px;
    margin-top: 13px;
    border-radius: 999px;
    background: #ecefed;
    animation: pulse 1.4s ease-in-out infinite;
  }

  .skeleton-line.short {
    width: 20%;
    margin-top: 0;
  }

  .skeleton-line.title {
    width: 42%;
    height: 20px;
  }

  .skeleton-line.medium {
    width: 30%;
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 0.55;
    }

    50% {
      opacity: 1;
    }
  }

  .project-modal-overlay {
    position: fixed;
    z-index: 2000;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 28px;
    overflow: hidden;
    background: rgb(15 23 19 / 43%);
    overscroll-behavior: none;
  }

  .project-modal {
    display: flex;
    width: min(760px, calc(100vw - 40px));
    max-height: calc(100dvh - 56px);
    flex-direction: column;
    overflow: hidden;
    border: 1px solid #d5dad7;
    border-radius: 18px;
    background: #ffffff;
    box-shadow: 0 24px 70px rgb(0 0 0 / 24%);
  }

  .project-modal-header {
    display: flex;
    flex: 0 0 auto;
    align-items: flex-start;
    justify-content: space-between;
    gap: 22px;
    padding: 24px 26px 20px;
    border-bottom: 1px solid #e2e6e4;
    background: #ffffff;
  }

  .project-modal-heading {
    min-width: 0;
  }

  .project-modal-heading h2 {
    margin: 0;
    color: #17211d;
    font-size: 22px;
    font-weight: 700;
    line-height: 1.25;
  }

  .project-modal-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 7px;
    margin-top: 7px;
    color: #6b7670;
    font-size: 13px;
  }

  .project-modal-close {
    display: grid;
    width: 34px;
    height: 34px;
    flex: 0 0 auto;
    place-items: center;
    margin: -5px -7px 0 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: #56615b;
    font-size: 27px;
    font-weight: 300;
    line-height: 1;
    cursor: pointer;
  }

  .project-modal-close:hover {
    background: #f1f3f2;
  }

  .project-modal-body {
    min-height: 0;
    flex: 1 1 auto;
    overflow-x: hidden;
    overflow-y: auto;
    padding: 4px 26px 30px;
    overscroll-behavior: contain;
    scrollbar-gutter: stable;
  }

  .detail-section {
    padding: 19px 0 0;
  }

  .detail-section + .detail-section {
    margin-top: 2px;
  }

  .detail-section h3 {
    margin: 0 0 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid #e1e5e3;
    color: #27312c;
    font-size: 15px;
    font-weight: 700;
  }

  .detail-section p {
    margin: 0;
    color: #626d67;
    font-size: 14px;
    line-height: 1.6;
  }

  .description-text {
    white-space: pre-wrap;
  }

  .detail-list {
    display: grid;
    gap: 8px;
    margin: 0;
    padding-left: 22px;
    color: #46524c;
    font-size: 14px;
    line-height: 1.5;
    list-style-type: disc;
  }

  .detail-list li {
    padding-left: 2px;
  }

  .skill-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .skill-chip {
    display: inline-flex;
    align-items: center;
    min-height: 30px;
    padding: 6px 11px;
    border-radius: 999px;
    background: #f0f4f1;
    color: #3c5146;
    font-size: 12px;
    font-weight: 600;
  }

  .participant-list {
    display: grid;
    gap: 9px;
    margin: 0;
    padding: 0 0 0 22px;
    color: #4a554f;
    font-size: 14px;
    line-height: 1.5;
    list-style: none;
  }

  .profile-link {
    color: #235b40;
    font-weight: 700;
    text-decoration: none;
  }

  .profile-link:hover {
    text-decoration: underline;
  }

  .empty-detail {
    color: #858e89 !important;
    font-style: italic;
  }

  .mentor-section {
    padding-bottom: 10px;
  }

  .modal-state {
    padding: 44px 0;
    color: #69756f;
    text-align: center;
  }

  .modal-error {
    color: #a34242;
  }

  @media (max-width: 760px) {
    .projects-content {
      padding: 24px 16px 44px;
    }

    .filters {
      grid-template-columns: 1fr;
    }

    .project-card {
      padding: 18px;
      gap: 15px;
    }

    .project-card h2 {
      font-size: 18px;
    }

    .project-modal-overlay {
      align-items: end;
      padding: 12px;
    }

    .project-modal {
      width: 100%;
      max-height: calc(100dvh - 24px);
      border-radius: 16px;
    }

    .project-modal-header {
      padding: 20px 20px 17px;
    }

    .project-modal-body {
      padding: 3px 20px 25px;
    }

    .project-modal-heading h2 {
      font-size: 20px;
    }
  }

  /* Teleported modal must retain readable colors regardless of app theme. */
  .project-modal {
    color: #17211d;
    color-scheme: light;
  }
  .project-modal-heading {
    flex: 1;
  }
  .admin-edit-button {
    flex: 0 0 auto;
    background-color: #154734 !important;
    color: #ffffff !important;
    border: 1px solid #154734;
    border-radius: 8px;
    padding: 8px 16px;
    font-weight: 600;
    cursor: pointer;
  }
  .admin-edit-button:hover {
    background-color: #103b2b !important;
  }
  .admin-edit-button:focus-visible {
    outline: 2px solid #28734d;
    outline-offset: 2px;
  }
  @media (max-width: 520px) {
    .project-modal-header {
      gap: 10px;
      flex-wrap: wrap;
    }
    .project-modal-heading {
      flex-basis: 100%;
    }
    .project-modal-header .admin-edit-button {
      margin-right: auto;
    }
    .project-modal-header .project-modal-close {
      margin-left: auto;
    }
  }
</style>
