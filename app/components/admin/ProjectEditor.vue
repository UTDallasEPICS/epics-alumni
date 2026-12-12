<script setup lang="ts">
  interface Person {
    id: string
    name: string
    profileId: string | null
  }
  interface Detail {
    id: string
    projectTitle: string
    organization: string | null
    projectCategory: string
    semester: string
    status: string
    description: string
    semesterGoals: string[]
    skills: string[]
    students: Person[]
    mentors: Person[]
  }
  interface Candidate {
    id: string
    firstName: string
    lastName: string
    email: string | null
  }
  const props = defineProps<{
    project: Detail
    mode?: 'edit' | 'create' | 'semester'
    canonicalId?: string
  }>()
  const emit = defineEmits<{
    saved: []
    created: [result: { id: string; semester: string }]
    cancel: []
  }>()
  const creating = computed(() => props.mode === 'create' || props.mode === 'semester')
  const term = ref('Fall')
  const year = ref(new Date().getFullYear())
  const form = reactive({
    projectTitle: props.project.projectTitle,
    organization: props.project.organization ?? '',
    projectCategory: props.project.projectCategory,
    status: props.project.status,
    description: props.project.description,
    goals: props.project.semesterGoals.join('\n'),
    skills: props.project.skills.join('\n'),
    studentIds: props.project.students.map((p) => p.id),
    mentorIds: props.project.mentors.map((p) => p.id),
  })
  const { data, status: loadingStatus } = useFetch<{ students: Candidate[]; mentors: Candidate[] }>(
    '/api/admin/projects/participants',
    { cache: 'no-store' }
  )
  const studentSearch = ref('')
  const mentorSearch = ref('')
  const saving = ref(false)
  const error = ref('')
  const acknowledged = ref(false)
  function filterPeople(people: Candidate[], query: string, selected: string[]) {
    const q = query.trim().toLowerCase()
    return people.filter(
      (p) =>
        selected.includes(p.id) ||
        (q && `${p.firstName} ${p.lastName} ${p.email ?? ''}`.toLowerCase().includes(q))
    )
  }
  const students = computed(() =>
    filterPeople(data.value?.students ?? [], studentSearch.value, form.studentIds)
  )
  const mentors = computed(() =>
    filterPeople(data.value?.mentors ?? [], mentorSearch.value, form.mentorIds)
  )
  const lines = (value: string) =>
    value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
  async function save() {
    if (saving.value || !acknowledged.value || loadingStatus.value !== 'success') return
    saving.value = true
    error.value = ''
    try {
      const body = {
        projectTitle: form.projectTitle,
        organization: form.organization,
        projectCategory: form.projectCategory,
        status: form.status,
        description: form.description,
        semesterGoals: lines(form.goals),
        skills: lines(form.skills),
        studentIds: form.studentIds,
        mentorIds: form.mentorIds,
      }
      if (creating.value) {
        const result = await $fetch<{ id: string; semester: string }>('/api/admin/projects', {
          method: 'POST',
          body: {
            ...body,
            term: term.value,
            year: year.value,
            projectId: props.canonicalId ?? null,
          },
        })
        emit('created', result)
      } else {
        await $fetch(`/api/admin/projects/${encodeURIComponent(props.project.id)}`, {
          method: 'PATCH',
          body,
        })
        emit('saved')
      }
    } catch (e: unknown) {
      error.value =
        (e as { data?: { statusMessage?: string } }).data?.statusMessage ??
        'Unable to save project.'
    } finally {
      saving.value = false
    }
  }
</script>
<template>
  <form class="editor" @submit.prevent="save">
    <fieldset :disabled="saving">
      <h3>General information</h3>
      <p>
        {{
          mode === 'semester'
            ? 'General information is inherited from the existing project.'
            : 'Changes apply to all semesters of this project.'
        }}
      </p>
      <label
        >Project title<input
          v-model="form.projectTitle"
          :readonly="mode === 'semester'"
          required
          maxlength="300"
      /></label>
      <label
        >Organization<input
          v-model="form.organization"
          :readonly="mode === 'semester'"
          maxlength="300"
      /></label>
      <label
        >Engineering category<input
          v-model="form.projectCategory"
          :readonly="mode === 'semester'"
          required
          maxlength="300"
      /></label>
      <h3>{{ creating ? 'New semester' : project.semester + ' information' }}</h3>
      <template v-if="creating"
        ><label
          >Term<select v-model="term">
            <option>Spring</option>
            <option>Summer</option>
            <option>Fall</option>
          </select></label
        ><label
          >Year<input v-model.number="year" type="number" min="2000" max="2100" required /></label
      ></template>
      <p>Changes below apply only to this semester.</p>
      <label
        >Status<select v-model="form.status">
          <option>New Project</option>
          <option>Continuing Project</option>
          <option>Cancelled</option>
        </select></label
      >
      <label>Description<textarea v-model="form.description" required rows="5" /></label>
      <label>Semester goals (one per line)<textarea v-model="form.goals" rows="4" /></label>
      <label>Skills (one per line)<textarea v-model="form.skills" rows="3" /></label>
      <h3>Student contributors</h3>
      <p>Search existing roster identities; uncheck to remove this semester's assignment only.</p>
      <input
        v-model="studentSearch"
        placeholder="Search students by name or email"
        aria-label="Search students"
      />
      <div class="people">
        <label v-for="p in students" :key="p.id" class="check"
          ><input v-model="form.studentIds" type="checkbox" :value="p.id" />{{ p.firstName }}
          {{ p.lastName }} — {{ p.email }}</label
        >
      </div>
      <h3>Mentors</h3>
      <p>Search existing mentor identities.</p>
      <input v-model="mentorSearch" placeholder="Search mentors" aria-label="Search mentors" />
      <div class="people">
        <label v-for="p in mentors" :key="p.id" class="check"
          ><input v-model="form.mentorIds" type="checkbox" :value="p.id" />{{ p.firstName }}
          {{ p.lastName }} {{ p.email ?? '' }}</label
        >
      </div>
      <p v-if="loadingStatus === 'pending'">Loading identities...</p>
      <p v-if="loadingStatus === 'error'" role="alert">
        Unable to load identities. Close and reopen the editor.
      </p>
      <label class="check"
        ><input v-model="acknowledged" type="checkbox" />I reviewed the changes, including
        contributor assignments.</label
      >
    </fieldset>
    <p v-if="error" role="alert" class="error">{{ error }}</p>
    <div class="actions">
      <button type="button" :disabled="saving" @click="emit('cancel')">Cancel</button
      ><button class="save" :disabled="saving || !acknowledged || loadingStatus !== 'success'">
        {{ saving ? 'Saving...' : creating ? 'Create' : 'Save Changes' }}
      </button>
    </div>
  </form>
</template>
<style scoped>
  .editor,
  fieldset {
    display: grid;
    gap: 12px;
    min-width: 0;
  }
  h3 {
    font-weight: 700;
    color: #154734;
    margin-top: 12px;
  }
  p {
    font-size: 13px;
    color: #667085;
  }
  label {
    display: grid;
    gap: 5px;
    font-weight: 600;
    font-size: 14px;
  }
  input:not([type='checkbox']),
  textarea,
  select {
    width: 100%;
    border: 1px solid #cbd5ce;
    border-radius: 7px;
    padding: 9px;
    background: white;
    font-weight: 400;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 400;
    overflow-wrap: anywhere;
  }
  .check input {
    accent-color: #154734;
  }
  .people {
    max-height: 200px;
    overflow: auto;
    display: grid;
    gap: 10px;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }
  button {
    border: 1px solid #aebdb4;
    border-radius: 7px;
    padding: 9px 14px;
    color: #154734;
  }
  .save {
    background: #154734;
    color: white;
  }
  button:disabled {
    opacity: 0.5;
  }
  .error {
    color: #a52323;
  }

  /* The project modal is a light surface, even when the app theme is dark. */
  .editor {
    color: #17211d;
    color-scheme: light;
  }
  .editor label {
    color: #26352e;
  }
  .editor input:not([type='checkbox']),
  .editor textarea,
  .editor select {
    color: #17211d !important;
    background-color: #ffffff !important;
    border-color: #cbd5ce;
    -webkit-text-fill-color: #17211d;
  }
  .editor input::placeholder,
  .editor textarea::placeholder {
    color: #667085;
    -webkit-text-fill-color: #667085;
    opacity: 1;
  }
  .editor select option {
    color: #17211d;
    background-color: #ffffff;
  }
  .editor input:focus-visible,
  .editor textarea:focus-visible,
  .editor select:focus-visible,
  .editor button:focus-visible {
    outline: 2px solid #28734d;
    outline-offset: 2px;
  }
  .editor .actions button {
    background-color: #ffffff;
    color: #154734;
  }
  .editor .actions button.save {
    background-color: #154734;
    color: #ffffff;
  }
  .editor .actions button.save:not(:disabled):hover {
    background-color: #103b2b;
  }
  .editor .actions button:disabled {
    cursor: not-allowed;
  }
</style>
