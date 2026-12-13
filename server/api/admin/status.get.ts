import { requireUser } from '../../utils/session'
import { getUserRole } from '../../utils/admin'

export default defineEventHandler((event) => {
  const currentUser = requireUser(event)

  const role = getUserRole(currentUser.id)

  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  return {
    role,
    isAdmin: role === 'admin',
  }
})
