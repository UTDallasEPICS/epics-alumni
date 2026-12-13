import 'dotenv/config'

import { seedDemoAccounts } from './seed/demo-accounts'

try {
  seedDemoAccounts()
} catch (error: unknown) {
  console.error(error)
  process.exitCode = 1
}
