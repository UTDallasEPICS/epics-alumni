interface AdminStatus {
  role: 'user' | 'admin'
  isAdmin: boolean
}

export function useAdminAccess() {
  const { data, refresh, status } = useFetch<AdminStatus>('/api/admin/status', {
    key: 'admin-access',
  })

  const isAdmin = computed(() => status.value === 'success' && data.value?.isAdmin === true)

  return {
    isAdmin,
    refreshAdminAccess: refresh,
  }
}
