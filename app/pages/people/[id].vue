<script setup lang="ts">
  import AppShell from '~/components/layout/AppShell.vue'
  import ProfileAvatarModal from '~/components/profile/ProfileAvatarModal.vue'

  import { isProfessionalUrl } from '#shared/profile'
  import { peopleIdSchema, type PublicPeopleProfileEntry } from '#shared/people'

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

  const route = useRoute()
  const request = useRequestFetch()

  const avatarPreviewOpen = ref(false)
  const contactOpen = ref(false)

  const selectedProject = ref<ProjectDetail | null>(null)
  const selectedProjectLoading = ref(false)
  const selectedProjectError = ref('')

  const { data, status, error, refresh } = await useAsyncData(
    'people-profile',
    () => {
      const id = peopleIdSchema.safeParse(route.params.id)

      if (!id.success) {
        throw createError({
          statusCode: 404,
          statusMessage: 'Profile unavailable',
        })
      }

      return request<PublicPeopleProfileEntry>(`/api/people/${encodeURIComponent(id.data)}`)
    },
    {
      watch: [() => route.params.id],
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

  const initials = computed(() => {
    const name = data.value?.name ?? ''

    return (
      name
        .split(' ')
        .filter(Boolean)
        .map((part) => part.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase() || '?'
    )
  })

  const connectionLabel = computed(() => {
    const person = data.value

    if (!person) {
      return ''
    }

    if (person.epicsConnection) {
      return person.epicsConnection
    }

    return {
      alumni: 'Alumni',
      student: 'Current Student',
      mentor: 'Mentor',
      sponsor: 'Sponsor',
      community: 'Community Member',
    }[person.personType]
  })

  const detailCards = computed(() => {
    const person = data.value

    if (!person) {
      return []
    }

    const details: {
      label: string
      value: string
    }[] = []

    if (connectionLabel.value) {
      details.push({
        label: 'Connection to EPICS',
        value: connectionLabel.value,
      })
    }

    if (person.company) {
      details.push({
        label: 'Company',
        value: person.company,
      })
    }

    if (person.jobTitle) {
      details.push({
        label: 'Job Title',
        value: person.jobTitle,
      })
    }

    return details
  })

  // The API also validates these links. Keep a final check here before
  // turning a returned URL into a clickable link.
  const contactLinks = computed(() => {
    const safeLink = (field: 'linkedinUrl' | 'githubUrl' | 'websiteUrl') => {
      const value = data.value?.[field]
      return value && isProfessionalUrl(value, field) ? value : null
    }

    return {
      linkedinUrl: safeLink('linkedinUrl'),
      githubUrl: safeLink('githubUrl'),
      websiteUrl: safeLink('websiteUrl'),
    }
  })

  const hasContactInformation = computed(() => {
    const person = data.value

    if (!person) {
      return false
    }

    return Boolean(
      person.contactEmail ||
      person.phoneNumber ||
      person.discord ||
      person.otherContact?.trim() ||
      contactLinks.value.linkedinUrl ||
      contactLinks.value.githubUrl ||
      contactLinks.value.websiteUrl
    )
  })

  function participationRoleLabel(role: 'student' | 'mentor') {
    return role === 'mentor' ? 'Mentor' : 'Student'
  }

  function visibleProjectStatus(status: string) {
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

  async function openProject(projectSemesterId: string) {
    selectedProjectError.value = ''
    selectedProjectLoading.value = true

    /*
     * Open the overlay immediately so the click feels responsive.
     * The actual project data is loaded from the same API used by
     * the Projects page.
     */
    selectedProject.value = {
      id: projectSemesterId,
      projectId: '',
      projectTitle: 'Project details',
      organization: null,
      projectCategory: '',
      semester: '',
      term: '',
      year: 0,
      status: '',
      description: '',
      semesterGoals: [],
      skills: [],
      students: [],
      mentors: [],
    }

    try {
      selectedProject.value = await $fetch<ProjectDetail>(
        `/api/projects/${encodeURIComponent(projectSemesterId)}`
      )
    } catch (error) {
      console.error('Unable to load project details:', error)

      selectedProjectError.value = 'Unable to load project details.'
    } finally {
      selectedProjectLoading.value = false
    }
  }

  function closeProject() {
    selectedProject.value = null
    selectedProjectError.value = ''
    selectedProjectLoading.value = false
  }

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

  function handleProjectKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && selectedProject.value) {
      closeProject()
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleProjectKeydown)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleProjectKeydown)

    unlockBodyScroll()
  })
</script>

<template>
  <main class="public-profile-page">
    <AppShell>
      <div class="public-profile-content">
        <nav class="back-row">
          <NuxtLink to="/people" class="back-link">
            <span class="material-symbols-outlined" aria-hidden="true"> arrow_back </span>

            <span>Back to Profiles</span>
          </NuxtLink>
        </nav>

        <div v-if="status === 'pending'" class="loading-card">
          <div class="loading-row">
            <USkeleton class="h-36 w-36 rounded-full" />

            <div class="w-full space-y-4">
              <USkeleton class="h-10 w-64" />

              <USkeleton class="h-6 w-52" />

              <USkeleton class="h-5 w-full" />
            </div>
          </div>
        </div>

        <section v-else-if="error" class="error-card" role="alert">
          <h1>
            {{ error.statusCode === 404 ? 'Profile unavailable' : 'Unable to load profile' }}
          </h1>

          <p>
            {{
              error.statusCode === 404
                ? 'This profile is not available in the People directory.'
                : 'Please try again.'
            }}
          </p>

          <button
            v-if="error.statusCode !== 404"
            type="button"
            class="retry-button"
            @click="refresh()"
          >
            Retry profile
          </button>
        </section>

        <article v-else-if="data" class="profile-card">
          <!-- PROFILE HEADER -->
          <header
            class="profile-header"
            :class="{
              'student-header': data.isEpicsStudent,
              'non-student-header': !data.isEpicsStudent,
            }"
          >
            <div class="identity-section">
              <button
                type="button"
                class="avatar-button"
                :aria-label="`View ${data.name}'s profile photo`"
                @click="avatarPreviewOpen = true"
              >
                <span class="profile-avatar">
                  <img
                    v-if="data.imageUrl"
                    :src="data.imageUrl"
                    :alt="`${data.name}'s profile picture`"
                  />

                  <span v-else>
                    {{ initials }}
                  </span>
                </span>
              </button>

              <div class="identity-copy">
                <h1>
                  {{ data.name }}
                </h1>

                <!--
                  Student/alumni academic information remains
                  visible even when this person is currently
                  categorized as a Mentor.
                -->
                <template v-if="data.isEpicsStudent">
                  <p v-if="data.major" class="student-major">
                    {{ data.major }}
                  </p>

                  <p v-if="data.graduationYear" class="class-year">
                    Class of {{ data.graduationYear }}
                  </p>
                </template>
              </div>
            </div>

            <div class="header-actions">
              <button type="button" class="contact-button" @click="contactOpen = true">
                Contact
              </button>
            </div>
          </header>

          <!-- DETAIL BOXES -->
          <section v-if="detailCards.length" class="profile-details">
            <div v-for="detail in detailCards" :key="detail.label" class="detail-card">
              <span class="detail-label">
                {{ detail.label }}
              </span>

              <strong class="detail-value">
                {{ detail.value }}
              </strong>
            </div>
          </section>

          <!-- BIOGRAPHY -->
          <section v-if="data.biography" class="bio-section">
            <p class="biography">
              {{ data.biography }}
            </p>
          </section>

          <!-- PROJECTS -->
          <!--
            Projects are based on actual returned project history,
            not only isEpicsStudent.

            This allows:
              Student -> student projects
              Alumni -> old student projects
              Alumni + Mentor -> both roles
              Mentor-only -> mentor projects
          -->
          <section v-if="data.projects?.length" class="projects-section">
            <h2>Projects</h2>

            <div class="project-grid">
              <button
                v-for="project in data.projects"
                :key="`${project.id}-${project.participationRole}`"
                type="button"
                class="project-card"
                :aria-label="`View ${project.projectTitle} project details`"
                @click="openProject(project.id)"
              >
                <div class="project-meta">
                  <span class="project-term"> {{ project.term }} {{ project.year }} </span>

                  <span
                    class="project-role"
                    :class="{
                      'student-role': project.participationRole === 'student',
                      'mentor-role': project.participationRole === 'mentor',
                    }"
                  >
                    {{ participationRoleLabel(project.participationRole) }}
                  </span>
                </div>

                <h3>
                  {{ project.projectTitle }}
                </h3>

                <p v-if="project.organization" class="project-organization">
                  {{ project.organization }}
                </p>

                <p class="project-description">
                  {{ project.description }}
                </p>
              </button>
            </div>
          </section>
        </article>
      </div>
    </AppShell>

    <!-- LARGE AVATAR PREVIEW -->
    <ProfileAvatarModal
      v-if="data && avatarPreviewOpen"
      :name="data.name"
      :image-url="data.imageUrl"
      @close="avatarPreviewOpen = false"
    />

    <!-- CONTACT POPUP -->
    <Teleport to="body">
      <div
        v-if="data && contactOpen"
        class="contact-overlay"
        role="presentation"
        @click.self="contactOpen = false"
      >
        <section
          class="contact-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
        >
          <div class="contact-modal-header">
            <div>
              <h2 id="contact-modal-title">Contact {{ data.name }}</h2>

              <p>Available contact information</p>
            </div>

            <button
              type="button"
              class="contact-close"
              aria-label="Close contact information"
              @click="contactOpen = false"
            >
              ×
            </button>
          </div>

          <div v-if="hasContactInformation" class="contact-list">
            <a v-if="data.contactEmail" :href="`mailto:${data.contactEmail}`" class="contact-item">
              <span class="material-symbols-outlined" aria-hidden="true"> mail </span>

              <div>
                <span class="contact-label"> Extra Work / Contact Email </span>

                <strong>
                  {{ data.contactEmail }}
                </strong>
              </div>
            </a>

            <a
              v-if="contactLinks.linkedinUrl"
              :href="contactLinks.linkedinUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="contact-item"
            >
              <span class="material-symbols-outlined" aria-hidden="true"> work </span>

              <div>
                <span class="contact-label"> LinkedIn </span>

                <strong> View profile </strong>
              </div>

              <span class="material-symbols-outlined external-icon" aria-hidden="true">
                open_in_new
              </span>
            </a>

            <a v-if="data.phoneNumber" :href="`tel:${data.phoneNumber}`" class="contact-item">
              <span class="material-symbols-outlined" aria-hidden="true"> call </span>

              <div>
                <span class="contact-label"> Phone number </span>

                <strong>
                  {{ data.phoneNumber }}
                </strong>
              </div>
            </a>

            <a
              v-if="contactLinks.githubUrl"
              :href="contactLinks.githubUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="contact-item"
            >
              <span class="material-symbols-outlined" aria-hidden="true"> code </span>

              <div>
                <span class="contact-label"> GitHub </span>

                <strong> View profile </strong>
              </div>

              <span class="material-symbols-outlined external-icon" aria-hidden="true">
                open_in_new
              </span>
            </a>

            <div v-if="data.discord" class="contact-item">
              <span class="material-symbols-outlined" aria-hidden="true"> forum </span>

              <div>
                <span class="contact-label"> Discord </span>

                <strong>
                  {{ data.discord }}
                </strong>
              </div>
            </div>

            <div v-if="data.otherContact?.trim()" class="contact-item other-contact-item">
              <span class="material-symbols-outlined" aria-hidden="true"> contact_page </span>

              <div>
                <span class="contact-label"> Other form of contact </span>

                <strong>{{ data.otherContact }}</strong>
              </div>
            </div>

            <a
              v-if="contactLinks.websiteUrl"
              :href="contactLinks.websiteUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="contact-item"
            >
              <span class="material-symbols-outlined" aria-hidden="true"> language </span>

              <div>
                <span class="contact-label"> Website </span>

                <strong> Visit website </strong>
              </div>

              <span class="material-symbols-outlined external-icon" aria-hidden="true">
                open_in_new
              </span>
            </a>
          </div>

          <div v-else class="contact-empty">
            This user has not added public contact information.
          </div>
        </section>
      </div>
    </Teleport>

    <!-- PROJECT DETAIL POPUP -->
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
          aria-labelledby="profile-project-modal-title"
        >
          <header class="project-modal-header">
            <div class="project-modal-heading">
              <h2 id="profile-project-modal-title">
                {{ selectedProject.projectTitle }}
              </h2>

              <div v-if="selectedProject.semester" class="project-modal-meta">
                <span v-if="selectedProject.projectCategory">
                  {{ selectedProject.projectCategory }}
                </span>

                <span v-if="selectedProject.projectCategory" aria-hidden="true"> · </span>

                <span>
                  {{ selectedProject.semester }}
                </span>

                <template v-if="visibleProjectStatus(selectedProject.status)">
                  <span aria-hidden="true"> · </span>

                  <span>
                    {{ visibleProjectStatus(selectedProject.status) }}
                  </span>
                </template>
              </div>
            </div>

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
            <div v-if="selectedProjectLoading" class="project-modal-state">
              Loading project details...
            </div>

            <div v-else-if="selectedProjectError" class="project-modal-state project-modal-error">
              {{ selectedProjectError }}
            </div>

            <template v-else>
              <section v-if="selectedProject.organization" class="project-detail-section">
                <h3>Partner / Organization</h3>

                <p>
                  {{ selectedProject.organization }}
                </p>
              </section>

              <section class="project-detail-section">
                <h3>Description</h3>

                <p class="project-detail-description">
                  {{ selectedProject.description }}
                </p>
              </section>

              <section v-if="selectedProject.semesterGoals.length" class="project-detail-section">
                <h3>Semester goals</h3>

                <ul class="project-detail-list">
                  <li v-for="goal in selectedProject.semesterGoals" :key="goal">
                    {{ goal }}
                  </li>
                </ul>
              </section>

              <section v-if="selectedProject.skills.length" class="project-detail-section">
                <h3>Skills</h3>

                <div class="project-skill-list">
                  <span
                    v-for="skill in selectedProject.skills"
                    :key="skill"
                    class="project-skill-chip"
                  >
                    {{ skill }}
                  </span>
                </div>
              </section>

              <section class="project-detail-section">
                <h3>Student contributors</h3>

                <ul v-if="selectedProject.students.length" class="project-participant-list">
                  <li v-for="student in selectedProject.students" :key="student.id">
                    <NuxtLink
                      v-if="student.profileId"
                      :to="`/people/${encodeURIComponent(student.profileId)}`"
                      class="project-profile-link"
                      @click="closeProject"
                    >
                      {{ student.name }}
                    </NuxtLink>

                    <span v-else>
                      {{ student.name }}
                    </span>
                  </li>
                </ul>

                <p v-else class="project-empty-detail">
                  No students are currently listed for this project.
                </p>
              </section>

              <section
                v-if="selectedProject.mentors.length"
                class="project-detail-section project-mentor-section"
              >
                <h3>Mentors</h3>

                <ul class="project-participant-list">
                  <li v-for="mentor in selectedProject.mentors" :key="mentor.id">
                    <NuxtLink
                      v-if="mentor.profileId"
                      :to="`/people/${encodeURIComponent(mentor.profileId)}`"
                      class="project-profile-link"
                      @click="closeProject"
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
  @import url('https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;700&display=swap');

  .public-profile-page {
    min-height: 100vh;

    background: #ffffff;
    color: #17211d;

    font-family: 'Public Sans', sans-serif;
  }

  .public-profile-content {
    width: 100%;
    max-width: 960px;

    margin-right: auto;
    margin-left: auto;

    padding-top: 28px;
    padding-bottom: 48px;
  }

  /* ---------------- BACK LINK ---------------- */

  .back-row {
    margin-bottom: 20px;
  }

  .back-link {
    display: inline-flex;

    align-items: center;

    gap: 6px;

    color: #154734;

    font-size: 14px;
    font-weight: 700;

    text-decoration: none !important;
  }

  .back-link span {
    text-decoration: none !important;
  }

  .back-link:hover {
    color: #0e3527;

    text-decoration: none !important;
  }

  .back-link .material-symbols-outlined {
    font-size: 19px;

    text-decoration: none !important;
  }

  /* ---------------- MAIN CARD ---------------- */

  .profile-card,
  .loading-card,
  .error-card {
    width: 100%;

    border: 1px solid #1f2925;
    border-radius: 25px;

    background: #ffffff;
  }

  .profile-card {
    overflow: hidden;
  }

  .loading-card,
  .error-card {
    padding: 48px;
  }

  .loading-row {
    display: flex;

    align-items: center;

    gap: 32px;
  }

  .error-card h1 {
    margin: 0 0 8px;

    font-size: 24px;
  }

  .error-card p {
    margin: 0;

    color: #65716b;
  }

  .retry-button {
    margin-top: 14px;

    padding: 10px 16px;

    border: 0;
    border-radius: 10px;

    background: #154734;

    color: #ffffff;

    cursor: pointer;

    font-weight: 700;
  }

  /* ---------------- HEADER ---------------- */

  .profile-header {
    display: flex;

    align-items: center;
    justify-content: space-between;

    gap: 32px;

    padding: 44px 48px 28px;
  }

  .identity-section {
    display: flex;

    min-width: 0;

    align-items: center;

    gap: 28px;
  }

  .avatar-button {
    flex: 0 0 auto;

    padding: 0;

    border: 0;
    border-radius: 50%;

    background: transparent;

    cursor: pointer;
  }

  .profile-avatar {
    display: grid;

    width: 138px;
    height: 138px;

    place-items: center;

    overflow: hidden;

    border: 4px solid #ffffff;
    border-radius: 50%;

    background: #eeeeee;

    color: #17211d;

    font-size: 40px;
    font-weight: 700;
  }

  .profile-avatar img {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  .identity-copy {
    min-width: 0;
  }

  .identity-copy h1 {
    margin: 0;

    color: #17211d;

    font-size: 32px;
    font-weight: 500;
    line-height: 1.2;
  }

  .student-major {
    margin: 9px 0 0;

    color: #505c56;

    font-size: 17px;
    font-weight: 500;
  }

  .class-year {
    margin: 4px 0 0;

    color: #7a847f;

    font-size: 16px;
  }

  .header-actions {
    flex: 0 0 auto;
  }

  .contact-button {
    min-width: 135px;

    padding: 12px 22px;

    border: 0;
    border-radius: 11px;

    background: #154734;

    color: #ffffff;

    cursor: pointer;

    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
  }

  .contact-button:hover {
    background: #0f3829;
  }

  /* ---------------- DETAILS ---------------- */

  .profile-details {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));

    gap: 16px;

    padding: 0 48px 28px;
  }

  .detail-card {
    min-width: 0;

    padding: 16px 18px;

    border: 1px solid #dfe4e1;
    border-radius: 10px;

    background: #f7f8f7;
  }

  .detail-label {
    display: block;

    margin-bottom: 6px;

    color: #7c8681;

    font-size: 12px;
    font-weight: 600;
  }

  .detail-value {
    display: block;

    overflow: hidden;

    color: #17211d;

    font-size: 15px;
    font-weight: 700;

    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* ---------------- BIO ---------------- */

  .bio-section {
    padding: 0 48px 32px;
  }

  .biography {
    margin: 0;

    color: #29332e;

    font-size: 16px;
    line-height: 1.65;

    white-space: pre-wrap;
  }

  /* ---------------- PROJECTS ---------------- */

  .projects-section {
    margin: 0 48px 30px;

    padding: 26px;

    border-radius: 18px;

    background: #f3f4f3;
  }

  .projects-section h2 {
    margin: 0 0 18px;

    color: #17211d;

    font-size: 21px;
    font-weight: 700;
  }

  .project-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));

    gap: 14px;
  }

  .project-card {
    width: 100%;
    min-width: 0;

    padding: 20px;

    border: 1px solid #d8ddda;
    border-radius: 12px;

    background: #ffffff;
    color: inherit;

    cursor: pointer;

    font: inherit;
    text-align: left;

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

  .project-card:focus-visible {
    outline: 3px solid rgb(21 71 52 / 20%);
    outline-offset: 2px;
  }

  .project-meta {
    display: flex;

    align-items: center;
    justify-content: space-between;

    gap: 10px;

    margin-bottom: 9px;
  }

  .project-term {
    color: #7d8782;

    font-size: 12px;
    font-weight: 600;
  }

  .project-role {
    flex: 0 0 auto;

    padding: 4px 9px;

    border-radius: 999px;

    font-size: 11px;
    font-weight: 700;
    line-height: 1.2;
  }

  .student-role {
    background: #e8f2ed;
    color: #154734;
  }

  .mentor-role {
    background: #e8edf5;
    color: #344c6b;
  }

  .project-card h3 {
    margin: 0;

    color: #17211d;

    font-size: 17px;
    font-weight: 700;
  }

  .project-organization {
    margin: 5px 0 0;

    color: #59655f;

    font-size: 13px;
    font-weight: 600;
  }

  .project-description {
    margin: 12px 0 0;

    color: #606c66;

    font-size: 14px;
    line-height: 1.55;
  }

  /* ---------------- PROJECT DETAIL MODAL ---------------- */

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

    padding: 0;

    border: 0;
    border-radius: 50%;

    background: transparent;

    color: #56615b;

    cursor: pointer;

    font-family: inherit;
    font-size: 27px;
    font-weight: 300;
    line-height: 1;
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

  .project-detail-section {
    padding: 19px 0 0;
  }

  .project-detail-section + .project-detail-section {
    margin-top: 2px;
  }

  .project-detail-section h3 {
    margin: 0 0 12px;

    padding-bottom: 10px;

    border-bottom: 1px solid #e1e5e3;

    color: #27312c;

    font-size: 15px;
    font-weight: 700;
  }

  .project-detail-section p {
    margin: 0;

    color: #626d67;

    font-size: 14px;
    line-height: 1.6;
  }

  .project-detail-description {
    white-space: pre-wrap;
  }

  .project-detail-list {
    display: grid;

    gap: 8px;

    margin: 0;

    padding-left: 22px;

    color: #46524c;

    font-size: 14px;
    line-height: 1.5;

    list-style-type: disc;
  }

  .project-detail-list li {
    padding-left: 2px;
  }

  .project-skill-list {
    display: flex;
    flex-wrap: wrap;

    gap: 8px;
  }

  .project-skill-chip {
    display: inline-flex;

    min-height: 30px;

    align-items: center;

    padding: 6px 11px;

    border-radius: 999px;

    background: #f0f4f1;

    color: #3c5146;

    font-size: 12px;
    font-weight: 600;
  }

  .project-participant-list {
    display: grid;

    gap: 9px;

    margin: 0;

    padding: 0 0 0 22px;

    color: #4a554f;

    font-size: 14px;
    line-height: 1.5;

    list-style: none;
  }

  .project-profile-link {
    color: #235b40;

    font-weight: 700;

    text-decoration: none;
  }

  .project-profile-link:hover {
    text-decoration: underline;
  }

  .project-empty-detail {
    color: #858e89 !important;

    font-style: italic;
  }

  .project-mentor-section {
    padding-bottom: 10px;
  }

  .project-modal-state {
    padding: 44px 0;

    color: #69756f;

    text-align: center;
  }

  .project-modal-error {
    color: #a34242;
  }

  /* ---------------- CONTACT MODAL ---------------- */

  .contact-overlay {
    position: fixed;
    z-index: 1000;

    inset: 0;

    display: grid;

    place-items: center;

    padding: 24px;

    background: rgb(0 0 0 / 48%);
  }

  .contact-modal {
    width: min(480px, 100%);
    max-height: calc(100dvh - 48px);

    overflow-y: auto;

    border-radius: 18px;

    background: #ffffff;

    box-shadow: 0 24px 70px rgb(0 0 0 / 22%);
  }

  .contact-modal-header {
    display: flex;

    align-items: flex-start;
    justify-content: space-between;

    gap: 20px;

    padding: 24px;

    border-bottom: 1px solid #e3e7e5;
  }

  .contact-modal-header h2 {
    margin: 0;

    color: #17211d;

    font-size: 21px;
    font-weight: 700;
  }

  .contact-modal-header p {
    margin: 5px 0 0;

    color: #7a847f;

    font-size: 13px;
  }

  .contact-close {
    display: grid;

    width: 32px;
    height: 32px;

    flex: 0 0 auto;

    place-items: center;

    padding: 0;

    border: 0;
    border-radius: 50%;

    background: transparent;

    color: #46514b;

    cursor: pointer;

    font-size: 25px;
    line-height: 1;
  }

  .contact-close:hover {
    background: #f1f3f2;
  }

  .contact-list {
    display: grid;

    padding: 10px 24px 24px;
  }

  .contact-item {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr) auto;

    align-items: center;

    gap: 10px;

    padding: 14px 0;

    border-bottom: 1px solid #edf0ee;

    color: #17211d;

    text-decoration: none;
  }

  .contact-item:last-child {
    border-bottom: 0;
  }

  .contact-item > .material-symbols-outlined {
    color: #154734;

    font-size: 21px;
  }

  .contact-item div {
    min-width: 0;
  }

  .contact-label {
    display: block;

    margin-bottom: 2px;

    color: #818a85;

    font-size: 11px;
    font-weight: 600;
  }

  .contact-item strong {
    display: block;

    overflow: hidden;

    color: #17211d;

    font-size: 14px;
    font-weight: 600;

    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .other-contact-item strong {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .external-icon {
    color: #89928d !important;

    font-size: 17px !important;
  }

  .contact-empty {
    padding: 30px 24px;

    color: #6e7973;

    font-size: 14px;
    text-align: center;
  }

  /* ---------------- MOBILE ---------------- */

  @media (max-width: 760px) {
    .public-profile-content {
      padding-top: 16px;
      padding-bottom: 88px;
    }

    .profile-card,
    .loading-card,
    .error-card {
      border-radius: 16px;
    }

    .loading-card,
    .error-card {
      padding: 26px 20px;
    }

    .loading-row {
      align-items: flex-start;

      flex-direction: column;
    }

    .profile-header {
      align-items: flex-start;

      flex-direction: column;

      padding: 30px 22px 24px;
    }

    .identity-section {
      align-items: center;
    }

    .profile-avatar {
      width: 108px;
      height: 108px;

      font-size: 32px;
    }

    .identity-copy h1 {
      font-size: 27px;
    }

    .student-major {
      font-size: 15px;
    }

    .class-year {
      font-size: 14px;
    }

    .header-actions,
    .contact-button {
      width: 100%;
    }

    .profile-details {
      grid-template-columns: 1fr;

      padding: 0 22px 24px;
    }

    .bio-section {
      padding: 0 22px 26px;
    }

    .projects-section {
      margin: 0 16px 20px;

      padding: 20px;
    }

    .project-grid {
      grid-template-columns: 1fr;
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

  @media (max-width: 480px) {
    .identity-section {
      align-items: flex-start;

      flex-direction: column;
    }

    .project-meta {
      align-items: flex-start;

      flex-direction: column;
    }
  }
</style>
