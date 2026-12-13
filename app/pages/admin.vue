<script setup lang="ts">
  import ImportExamples from '~/components/admin/ImportExamples.vue'
  import AppShell from '~/components/layout/AppShell.vue'
  import AdminAccounts from '~/components/admin/AdminAccounts.vue'

  import type {
    ImportResult,
    ImportIssue,
    ImportPreviewSummary,
    ImportValidationResult,
  } from '../../server/db/import/types'

  definePageMeta({
    middleware: 'admin',
  })

  interface PreviewProject {
    projectTitle: string
    organization: string
    term: string
    year: number
    status: string
    mentorCount: number
    studentCount: number
  }

  interface AdminImportPreview {
    fingerprint: string
    summary: ImportPreviewSummary
    validation: ImportValidationResult
    projects: PreviewProject[]
  }

  const extractionPrompt = `Read the attached SKILL.md and follow its instructions to process the attached EPICS Project Profile Export PDF.

Generate the standardized projects.xlsx, projects.csv, and extraction-review.md files using the exact required columns and formatting rules.

Verify all extracted information against the original PDF. Do not invent missing information or omit any project records.`

  const promptCopied = ref(false)
  const promptError = ref('')

  const projectFile = shallowRef<File | null>(null)
  const studentFile = shallowRef<File | null>(null)

  const preview = ref<AdminImportPreview | null>(null)
  const result = ref<ImportResult | null>(null)

  const loading = ref(false)
  const importing = ref(false)
  const acceptWarnings = ref(false)

  const errorMessage = ref('')
  const showIssues = ref(false)
  const showProjects = ref(false)

  const activeTab = ref<'import' | 'accounts'>('import')

  const canPreview = computed(
    () =>
      projectFile.value !== null && studentFile.value !== null && !loading.value && !importing.value
  )

  const canImport = computed(
    () =>
      preview.value?.validation.valid === true &&
      !result.value &&
      !loading.value &&
      !importing.value &&
      (preview.value.validation.warnings.length === 0 || acceptWarnings.value)
  )

  const issues = computed<ImportIssue[]>(() => [
    ...(preview.value?.validation.errors ?? []),
    ...(preview.value?.validation.warnings ?? []),
  ])

  const issueGroups = computed(() => {
    const groups = new Map<
      string,
      {
        code: string
        severity: string
        count: number
      }
    >()

    for (const issue of issues.value) {
      const key = `${issue.severity}:${issue.code}`
      const current = groups.get(key)

      if (current) {
        current.count++
      } else {
        groups.set(key, {
          code: issue.code,
          severity: issue.severity,
          count: 1,
        })
      }
    }

    return [...groups.values()]
  })

  const summaryRows = computed(() => {
    if (!preview.value) return []

    const summary = preview.value.summary

    return [
      { label: 'Projects', value: summary.projects },
      { label: 'Students', value: summary.students },
      {
        label: 'Matched assignments',
        value: summary.matchedStudentAssignments,
      },
      {
        label: 'Mentor assignments',
        value: summary.mentorAssignments,
      },
      {
        label: 'Skipped assignments',
        value: summary.unmatchedStudentAssignments,
      },
      { label: 'Validation errors', value: summary.errors },
      { label: 'Warnings', value: summary.warnings },
    ]
  })

  const resultRows = computed(() => {
    if (!result.value) return []

    return [
      {
        label: 'Projects',
        ...result.value.projects,
      },
      {
        label: 'Project semesters',
        ...result.value.projectSemesters,
      },
      {
        label: 'Student identities',
        ...result.value.rosterPeople,
      },
      {
        label: 'Student memberships',
        ...result.value.rosterMemberships,
      },
      {
        label: 'Mentor identities',
        ...result.value.mentorPeople,
      },
      {
        label: 'Mentor assignments',
        ...result.value.mentorAssignments,
      },
    ]
  })

  async function copyExtractionPrompt() {
    promptError.value = ''

    try {
      await navigator.clipboard.writeText(extractionPrompt)
      promptCopied.value = true
    } catch {
      promptError.value =
        'Unable to copy automatically. Expand the prompt below to copy it manually.'
    }
  }

  function resetPreview() {
    preview.value = null
    result.value = null
    errorMessage.value = ''
    acceptWarnings.value = false
    showIssues.value = false
    showProjects.value = false
  }

  function selectFile(event: Event, type: 'projects' | 'students') {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0] ?? null

    resetPreview()

    if (type === 'projects') {
      projectFile.value = file
    } else {
      studentFile.value = file
    }

    if (!file) return

    const validExtension = /\.(csv|xlsx)$/i.test(file.name)

    if (!validExtension || !file.size || file.size > 10 * 1024 * 1024) {
      errorMessage.value = 'Please select a CSV or XLSX file no larger than 10 MB.'

      input.value = ''

      if (type === 'projects') {
        projectFile.value = null
      } else {
        studentFile.value = null
      }
    }
  }

  function createFormData() {
    if (!projectFile.value || !studentFile.value) {
      throw new Error('Both spreadsheets are required.')
    }

    const form = new FormData()

    form.append('projects', projectFile.value)
    form.append('students', studentFile.value)
    form.append('acceptWarnings', String(acceptWarnings.value))

    return form
  }

  function getErrorMessage(error: unknown): string {
    const requestError = error as {
      data?: {
        statusMessage?: string
      }
      statusMessage?: string
    }

    return (
      requestError.data?.statusMessage ??
      requestError.statusMessage ??
      'Something went wrong. Please try again.'
    )
  }

  async function generatePreview() {
    if (!canPreview.value) return

    resetPreview()
    loading.value = true

    try {
      preview.value = await $fetch<AdminImportPreview>('/api/admin/import/preview', {
        method: 'POST',
        body: createFormData(),
      })
    } catch (error: unknown) {
      errorMessage.value = getErrorMessage(error)
    } finally {
      loading.value = false
    }
  }

  async function confirmImport() {
    if (!canImport.value || !preview.value) return

    importing.value = true
    errorMessage.value = ''

    try {
      result.value = await $fetch<ImportResult>('/api/admin/import/execute', {
        method: 'POST',

        headers: {
          'x-import-fingerprint': preview.value.fingerprint,
        },

        body: createFormData(),
      })
    } catch (error: unknown) {
      errorMessage.value = getErrorMessage(error)
    } finally {
      importing.value = false
    }
  }
</script>

<template>
  <AppShell>
    <div class="admin-page">
      <header class="admin-header">
        <div>
          <p class="eyebrow">EPICS Administration</p>

          <h1>Admin Dashboard</h1>

          <p>Manage official EPICS records and administrative access.</p>
        </div>

        <span class="material-symbols-outlined admin-icon"> admin_panel_settings </span>
      </header>

      <!-- Administration navigation -->
      <nav class="admin-tabs" aria-label="Administration tools">
        <button
          type="button"
          class="tab-button"
          :class="{ selected: activeTab === 'import' }"
          :aria-pressed="activeTab === 'import'"
          @click="activeTab = 'import'"
        >
          <span class="material-symbols-outlined"> upload_file </span>

          Semester Import
        </button>

        <button
          type="button"
          class="tab-button"
          :class="{ selected: activeTab === 'accounts' }"
          :aria-pressed="activeTab === 'accounts'"
          @click="activeTab = 'accounts'"
        >
          <span class="material-symbols-outlined"> manage_accounts </span>

          Manage Administrators
        </button>
      </nav>

      <!-- Administrator management -->
      <AdminAccounts v-if="activeTab === 'accounts'" />

      <!-- Semester data management -->
      <div v-show="activeTab === 'import'" class="import-content">
        <section class="admin-card">
          <h2>Semester Data Import</h2>

          <p class="muted">
            Import official project information and student participation records from EduSourced.
          </p>

          <div class="instructions">
            <h3>Step 1 — Prepare your files</h3>

            <ol>
              <li>Export the Project Profile PDF from EduSourced.</li>

              <li>Export the official Student Report.</li>

              <li>Download the extraction skill and copy the extraction prompt below.</li>

              <li>
                Provide the skill, prompt and Project Profile PDF to an institutionally approved AI
                service.
              </li>

              <li>Review the generated extraction-review.md report against the original PDF.</li>

              <li>
                Upload either projects.xlsx or projects.csv along with the original Student Report.
              </li>
            </ol>

            <div class="button-row">
              <a href="/api/admin/skill" download="SKILL.md" class="secondary-button">
                <span class="material-symbols-outlined"> download </span>

                Download Extraction Skill
              </a>

              <button type="button" class="secondary-button" @click="copyExtractionPrompt">
                <span class="material-symbols-outlined">
                  {{ promptCopied ? 'check' : 'content_copy' }}
                </span>

                {{ promptCopied ? 'Prompt Copied!' : 'Copy Extraction Prompt' }}
              </button>
            </div>

            <p v-if="promptError" class="error-message" role="alert">
              {{ promptError }}
            </p>

            <details class="prompt-details">
              <summary>View Extraction Prompt</summary>

              <pre>{{ extractionPrompt }}</pre>
            </details>

            <p class="muted privacy-note">
              The original Student Report does not need AI processing. Upload it directly below. Do
              not send official student information to an unauthorized AI service.
            </p>
          </div>

          <ImportExamples />

          <h3>Step 2 — Upload spreadsheets</h3>

          <div class="upload-grid">
            <div class="upload-panel">
              <span class="material-symbols-outlined upload-icon"> folder_open </span>

              <h3>Project Information</h3>

              <p class="muted">
                Standardized project spreadsheet generated using the extraction skill.
              </p>

              <input
                type="file"
                accept=".csv,.xlsx"
                aria-label="Project information file"
                :disabled="loading || importing"
                @change="selectFile($event, 'projects')"
              />
            </div>

            <div class="upload-panel">
              <span class="material-symbols-outlined upload-icon"> groups </span>

              <h3>Official Student Report</h3>

              <p class="muted">Original Student Report exported directly from EduSourced.</p>

              <input
                type="file"
                accept=".csv,.xlsx"
                aria-label="Official student report"
                :disabled="loading || importing"
                @change="selectFile($event, 'students')"
              />
            </div>
          </div>

          <p class="muted file-help">Supported formats: CSV and XLSX. Maximum 10 MB per file.</p>

          <button
            type="button"
            class="primary-button"
            :disabled="!canPreview"
            @click="generatePreview"
          >
            {{ loading ? 'Validating files...' : 'Validate and Preview Import' }}
          </button>

          <p v-if="errorMessage && !preview" class="error-message" role="alert">
            {{ errorMessage }}
          </p>
        </section>

        <!-- Import preview -->
        <section v-if="preview" class="admin-card">
          <h2>Step 3 — Review Import</h2>

          <div class="summary-grid">
            <div v-for="item in summaryRows" :key="item.label" class="summary-item">
              <span>{{ item.label }}</span>
              <strong>{{ item.value }}</strong>
            </div>
          </div>

          <div v-if="preview.validation.valid" class="success-message">
            Validation passed. Review warnings before importing.
          </div>

          <div v-else class="error-message">
            Validation failed. Correct the errors and upload again.
          </div>

          <div v-if="issueGroups.length" class="warning-panel">
            <h3>Validation Issues</h3>

            <div
              v-for="group in issueGroups"
              :key="`${group.severity}:${group.code}`"
              class="issue-group"
            >
              <span>
                {{ group.severity.toUpperCase() }}:
                {{ group.code.replaceAll('_', ' ') }}
              </span>

              <strong>{{ group.count }}</strong>
            </div>

            <button type="button" class="text-button" @click="showIssues = !showIssues">
              {{ showIssues ? 'Hide issue details' : 'Show issue details' }}
            </button>

            <div v-if="showIssues" class="issue-list">
              <div v-for="(issue, index) in issues" :key="index" class="issue">
                <strong>{{ issue.code }}</strong>

                <p v-if="issue.row">Source row: {{ issue.row }}</p>

                <p>{{ issue.message }}</p>
              </div>
            </div>
          </div>

          <button type="button" class="text-button" @click="showProjects = !showProjects">
            {{ showProjects ? 'Hide project records' : 'Review project records' }}
          </button>

          <div v-if="showProjects" class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Semester</th>
                  <th>Status</th>
                  <th>Students</th>
                  <th>Mentors</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="(project, index) in preview.projects" :key="index">
                  <td>
                    <strong>{{ project.projectTitle }}</strong>

                    <small>{{ project.organization }}</small>
                  </td>

                  <td>{{ project.term }} {{ project.year }}</td>
                  <td>{{ project.status }}</td>
                  <td>{{ project.studentCount }}</td>
                  <td>{{ project.mentorCount }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <label v-if="preview.summary.warnings > 0" class="confirmation">
            <input v-model="acceptWarnings" type="checkbox" :disabled="importing || !!result" />

            <span>
              I have reviewed the warnings and understand that unmatched project assignments will be
              skipped.
            </span>
          </label>

          <button
            type="button"
            class="primary-button"
            :disabled="!canImport"
            @click="confirmImport"
          >
            {{ importing ? 'Importing records...' : result ? 'Import Complete' : 'Confirm Import' }}
          </button>

          <p v-if="errorMessage" class="error-message" role="alert">
            {{ errorMessage }}
          </p>
        </section>

        <!-- Import results -->
        <section v-if="result" class="admin-card">
          <h2>Import Results</h2>

          <div class="success-message">Import completed successfully.</div>

          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Record type</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th>Unchanged</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="row in resultRows" :key="row.label">
                  <td>{{ row.label }}</td>
                  <td>{{ row.created }}</td>
                  <td>{{ row.updated }}</td>
                  <td>{{ row.unchanged }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p class="muted file-help">
            Skipped assignments:
            {{ result.skippedAssignments }}
          </p>

          <NuxtLink to="/projects" class="secondary-button"> View Projects </NuxtLink>
        </section>
      </div>
    </div>
  </AppShell>
</template>

<style scoped>
  .admin-page,
  .import-content {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .admin-page {
    padding: 28px 0 60px;
  }

  .admin-header {
    background: #154734;
    color: white;
    border-radius: 14px;
    padding: 28px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;
  }

  .admin-header h1 {
    font-size: 30px;
    font-weight: 700;
    margin: 5px 0 8px;
  }

  .admin-header p {
    color: #dce8e1;
  }

  .eyebrow {
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  .admin-icon {
    font-size: 54px;
  }

  .admin-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    border-bottom: 1px solid #d6ded8;
    padding-bottom: 12px;
  }

  .tab-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: 8px;
    background: white;
    border: 1px solid #cbd5ce;
    color: #154734;
    padding: 12px 18px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }

  .tab-button.selected {
    background: #154734;
    color: white;
    border-color: #154734;
  }

  .admin-card {
    border: 1px solid #dedede;
    border-radius: 12px;
    padding: 24px;
    background: white;
  }

  h2 {
    font-size: 22px;
    font-weight: 700;
    margin-bottom: 10px;
    color: #154734;
  }

  h3 {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 8px;
  }

  .muted {
    color: #667085;
    font-size: 14px;
    line-height: 1.6;
  }

  .instructions {
    background: #f3f7f4;
    border-radius: 10px;
    padding: 20px;
    margin: 22px 0;
  }

  ol {
    padding-left: 20px;
    list-style: decimal;
    margin-bottom: 20px;
  }

  li {
    padding: 4px 0;
    font-size: 14px;
    line-height: 1.6;
  }

  .button-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }

  .prompt-details {
    margin-top: 16px;
    font-size: 14px;
  }

  .prompt-details summary {
    color: #154734;
    cursor: pointer;
    font-weight: 600;
  }

  .prompt-details pre {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: white;
    padding: 16px;
    border-radius: 8px;
    margin-top: 12px;
    font-size: 13px;
    line-height: 1.6;
    border: 1px solid #dce5de;
  }

  .privacy-note {
    margin-top: 16px;
  }

  .upload-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
    margin-top: 16px;
  }

  .upload-panel {
    border: 1px dashed #aebdb4;
    border-radius: 10px;
    padding: 22px;
    min-width: 0;
  }

  .upload-icon {
    font-size: 34px;
    color: #154734;
    margin-bottom: 12px;
  }

  input[type='file'] {
    display: block;
    width: 100%;
    font-size: 13px;
    margin-top: 18px;
  }

  input[type='file']::file-selector-button {
    border: 1px solid #cbd5ce;
    background: #f5f7f5;
    color: #154734;
    border-radius: 6px;
    padding: 8px 12px;
    margin-right: 10px;
    cursor: pointer;
  }

  .file-help {
    margin: 14px 0 20px;
  }

  .primary-button,
  .secondary-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 11px 18px;
    border-radius: 7px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
  }

  .primary-button {
    background: #154734;
    color: white;
  }

  .secondary-button {
    background: white;
    color: #154734;
    border: 1px solid #aebdb4;
  }

  .primary-button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .summary-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin: 20px 0;
  }

  .summary-item {
    background: #f5f7f5;
    border-radius: 8px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .summary-item span {
    color: #667085;
    font-size: 13px;
  }

  .summary-item strong {
    color: #154734;
    font-size: 26px;
  }

  .success-message,
  .error-message,
  .warning-panel {
    border-radius: 8px;
    padding: 14px;
    margin: 16px 0;
    font-size: 14px;
  }

  .success-message {
    background: #edf7ef;
    color: #176033;
  }

  .error-message {
    background: #fff0f0;
    color: #a52323;
  }

  .warning-panel {
    background: #fff8e9;
    color: #825611;
  }

  .issue-group {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    gap: 12px;
  }

  .text-button {
    background: transparent;
    color: #154734;
    text-decoration: underline;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    margin: 12px 0;
  }

  .issue-list {
    max-height: 300px;
    overflow-y: auto;
    background: white;
    border-radius: 6px;
    padding: 12px;
  }

  .issue {
    padding: 10px 0;
    border-bottom: 1px solid #eee;
    overflow-wrap: anywhere;
  }

  .issue p {
    margin-top: 4px;
    font-size: 12px;
  }

  .confirmation {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 20px 0;
    font-size: 14px;
  }

  .confirmation input {
    accent-color: #154734;
    margin-top: 4px;
  }

  .table-wrapper {
    overflow-x: auto;
    margin: 16px 0;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 14px;
  }

  th,
  td {
    padding: 12px;
    border-bottom: 1px solid #e4e7e5;
  }

  th {
    color: #154734;
    background: #f5f7f5;
    font-weight: 600;
  }

  td small {
    display: block;
    color: #667085;
    margin-top: 4px;
  }

  @media (max-width: 700px) {
    .upload-grid {
      grid-template-columns: 1fr;
    }

    .summary-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .admin-card,
    .admin-header {
      padding: 18px;
    }

    .admin-header h1 {
      font-size: 24px;
    }

    .admin-tabs {
      flex-direction: column;
    }

    .button-row {
      align-items: stretch;
      flex-direction: column;
    }
  }
</style>
