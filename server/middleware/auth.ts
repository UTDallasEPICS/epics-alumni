import { createError, defineEventHandler } from 'h3'
import { auth } from '../utils/auth'

import { DEMO_ACCOUNTS, demoAccountsEnabled } from '../utils/demo-auth'

const PUBLIC_PREFIXES = [
  '/api/auth',
  '/api/health',
  '/api/create-account/epics-history',
  '/api/create-account/send-otp',
  '/api/create-account/verify-otp',
  '/api/create-account',
]

declare module 'h3' {
  interface H3EventContext {
    user?: typeof auth.$Infer.Session.user
    session?: typeof auth.$Infer.Session.session
  }
}

export default defineEventHandler(async (event) => {
  if (!event.path.startsWith('/api/')) {
    return
  }

  const pathname = event.path.split('?')[0] ?? event.path

  if (PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return
  }

  const session = await auth.api.getSession({
    headers: event.headers,
  })

  if (!session) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
    })
  }

  const isDemoAccount = DEMO_ACCOUNTS.some((account) => account.id === session.user.id)

  if (isDemoAccount && !demoAccountsEnabled()) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Demo authentication is disabled.',
    })
  }

  event.context.user = session.user
  event.context.session = session.session
})
