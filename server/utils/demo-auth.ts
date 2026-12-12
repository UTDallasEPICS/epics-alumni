import { eq } from 'drizzle-orm'

import { db } from './db'
import { user } from '../db/schema'

export const DEMO_ACCOUNTS = [
  {
    id: 'local-demo-student',
    email: 'student@example.com',
    name: 'Demo Student',
    role: 'user',
    code: '000000',
  },
  {
    id: 'local-demo-sponsor',
    email: 'sponsor@example.com',
    name: 'Demo Sponsor',
    role: 'user',
    code: '000000',
  },
  {
    id: 'local-demo-admin',
    email: 'admin@example.com',
    name: 'Demo Administrator',
    role: 'admin',
    code: '111111',
  },
] as const

export function demoAccountsEnabled(): boolean {
  return process.env.NODE_ENV === 'development' && process.env.ENABLE_DEMO_ACCOUNTS === 'true'
}

export function getDemoLoginCode(email: string, type: string): string | undefined {
  if (!demoAccountsEnabled() || type !== 'sign-in') {
    return undefined
  }

  const demo = DEMO_ACCOUNTS.find((account) => account.email === email.trim().toLowerCase())

  if (!demo) {
    return undefined
  }

  const existing = db.select().from(user).where(eq(user.email, demo.email)).get()

  if (
    !existing ||
    existing.id !== demo.id ||
    existing.role !== demo.role ||
    !existing.emailVerified
  ) {
    return undefined
  }

  return demo.code
}
