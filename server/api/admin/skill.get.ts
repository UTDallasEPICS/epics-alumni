import { sendRedirect } from 'h3'
import { requireAdmin } from '../../utils/admin'

export default defineEventHandler((event) => {
  requireAdmin(event)

  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  return sendRedirect(event, '/downloads/SKILL.md', 302)
})
