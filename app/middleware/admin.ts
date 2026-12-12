export default defineNuxtRouteMiddleware(async () => {
  const request = useRequestFetch()

  try {
    const status = await request<{
      role: 'user' | 'admin'
      isAdmin: boolean
    }>('/api/admin/status')

    if (!status.isAdmin) {
      return navigateTo('/', {
        replace: true,
      })
    }
  } catch {
    return navigateTo('/', {
      replace: true,
    })
  }
})
