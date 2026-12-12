<script setup lang="ts">
  interface ManagedAccount {
    id: string
    name: string
    email: string
    role: 'user' | 'admin'
    emailVerified: boolean
  }

  interface AccountResponse {
    currentUserId: string
    accounts: ManagedAccount[]
  }

  const search = ref('')
  const errorMessage = ref('')
  const successMessage = ref('')
  const saving = ref(false)

  const selectedAccount = ref<ManagedAccount | null>(null)

  const { data, status, refresh } = useFetch<AccountResponse>('/api/admin/accounts')

  const accounts = computed(() => data.value?.accounts ?? [])

  const administratorCount = computed(
    () => accounts.value.filter((account) => account.role === 'admin').length
  )

  const filteredAccounts = computed(() => {
    const query = search.value.trim().toLowerCase()

    return accounts.value
      .filter((account) => `${account.name} ${account.email}`.toLowerCase().includes(query))
      .sort((a, b) => {
        if (a.role !== b.role) {
          return a.role === 'admin' ? -1 : 1
        }

        return a.name.localeCompare(b.name)
      })
  })

  function isProtected(account: ManagedAccount) {
    return account.id === data.value?.currentUserId || account.id.startsWith('local-demo-')
  }

  function selectAccount(account: ManagedAccount) {
    selectedAccount.value = account
    errorMessage.value = ''
    successMessage.value = ''
  }

  async function confirmRoleChange() {
    const account = selectedAccount.value

    if (!account || saving.value) return

    const role = account.role === 'admin' ? 'user' : 'admin'

    saving.value = true
    errorMessage.value = ''

    try {
      await $fetch(`/api/admin/accounts/${encodeURIComponent(account.id)}`, {
        method: 'PATCH',
        body: { role },
      })

      successMessage.value = `${account.name}'s permissions were updated.`

      selectedAccount.value = null

      await refresh()
    } catch (error: unknown) {
      const requestError = error as {
        data?: {
          statusMessage?: string
        }
      }

      errorMessage.value =
        requestError.data?.statusMessage ?? 'Unable to update account permissions.'
    } finally {
      saving.value = false
    }
  }
</script>

<template>
  <section class="accounts-card">
    <div class="heading">
      <span class="material-symbols-outlined"> admin_panel_settings </span>

      <div>
        <h2>Manage Administrators</h2>
        <p>Grant or revoke administrative access for registered accounts.</p>
      </div>
    </div>

    <input
      v-model="search"
      type="search"
      placeholder="Search by name or email..."
      aria-label="Search registered accounts"
      class="search-input"
    />

    <p class="account-count">
      {{ administratorCount }} administrators · {{ accounts.length }} accounts
    </p>

    <p v-if="status === 'pending'">Loading accounts...</p>

    <p v-else-if="status === 'error'" class="error-message">Unable to load registered accounts.</p>

    <div v-else class="account-list">
      <div v-for="account in filteredAccounts" :key="account.id" class="account-row">
        <span class="material-symbols-outlined avatar-icon"> account_circle </span>

        <div class="account-info">
          <strong>{{ account.name }}</strong>

          <p>{{ account.email }}</p>

          <span class="role-label" :class="{ administrator: account.role === 'admin' }">
            {{ account.role === 'admin' ? 'Administrator' : 'Regular user' }}
          </span>
        </div>

        <button
          type="button"
          class="role-button"
          :disabled="
            saving || isProtected(account) || (account.role === 'user' && !account.emailVerified)
          "
          @click="selectAccount(account)"
        >
          {{
            isProtected(account)
              ? 'Protected'
              : account.role === 'admin'
                ? 'Revoke Admin'
                : 'Grant Admin'
          }}
        </button>
      </div>

      <p v-if="filteredAccounts.length === 0" class="empty-message">No matching accounts.</p>
    </div>

    <div v-if="selectedAccount" class="confirm-panel">
      <h3>
        {{
          selectedAccount.role === 'admin'
            ? 'Revoke administrator access?'
            : 'Grant administrator access?'
        }}
      </h3>

      <p>
        {{ selectedAccount.email }}
      </p>

      <p>
        {{
          selectedAccount.role === 'admin'
            ? 'This account will lose administrative permissions.'
            : 'This account will gain administrative permissions.'
        }}
      </p>

      <div class="confirm-actions">
        <button
          type="button"
          class="role-button"
          :disabled="saving"
          @click="selectedAccount = null"
        >
          Cancel
        </button>

        <button type="button" class="confirm-button" :disabled="saving" @click="confirmRoleChange">
          {{ saving ? 'Saving...' : 'Confirm' }}
        </button>
      </div>
    </div>

    <p v-if="errorMessage" class="error-message" role="alert">
      {{ errorMessage }}
    </p>

    <p v-if="successMessage" class="success-message" role="status">
      {{ successMessage }}
    </p>
  </section>
</template>

<style scoped>
  .accounts-card {
    padding: 24px;
    border: 1px solid #dedede;
    border-radius: 12px;
    background: white;
  }

  .heading {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 20px;
  }

  .heading > span {
    color: #154734;
    font-size: 34px;
  }

  h2 {
    font-size: 22px;
    font-weight: 700;
    color: #154734;
  }

  h3 {
    font-weight: 600;
    margin-bottom: 8px;
  }

  p {
    font-size: 14px;
    color: #667085;
    overflow-wrap: anywhere;
  }

  .search-input {
    width: 100%;
    border: 1px solid #cbd5ce;
    border-radius: 8px;
    padding: 12px;
    font-size: 14px;
  }

  .account-count {
    margin: 14px 0;
  }

  .account-list {
    max-height: 420px;
    overflow-y: auto;
  }

  .account-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 0;
    border-bottom: 1px solid #e4e7e5;
  }

  .avatar-icon {
    font-size: 34px;
    color: #839087;
  }

  .account-info {
    flex: 1;
    min-width: 0;
  }

  .role-label {
    font-size: 12px;
    color: #667085;
  }

  .administrator {
    color: #154734;
    font-weight: 600;
  }

  .role-button,
  .confirm-button {
    border-radius: 7px;
    padding: 9px 12px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .role-button {
    border: 1px solid #aebdb4;
    color: #154734;
    background: white;
  }

  .confirm-button {
    background: #154734;
    color: white;
  }

  button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .confirm-panel {
    border: 1px solid #aebdb4;
    background: #f3f7f4;
    border-radius: 8px;
    padding: 16px;
    margin-top: 16px;
  }

  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 16px;
  }

  .success-message {
    color: #176033;
    background: #edf7ef;
    padding: 12px;
    border-radius: 7px;
    margin-top: 12px;
  }

  .error-message {
    color: #a52323;
    background: #fff0f0;
    padding: 12px;
    border-radius: 7px;
    margin-top: 12px;
  }

  .empty-message {
    text-align: center;
    padding: 24px;
  }
</style>
