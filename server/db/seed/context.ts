import 'dotenv/config'

import path from 'node:path'
import { fileURLToPath } from 'node:url'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'

import * as schema from '../schema'

const databasePathEnv = process.env.DATABASE_URL?.replace(/^file:/, '')

if (!databasePathEnv) {
  throw new Error('DATABASE_URL is required to run the seed script.')
}

export const databasePath: string = databasePathEnv

if (process.env.NODE_ENV !== 'development') {
  throw new Error('Database seeding is only allowed in development.')
}

if (path.basename(databasePath) !== 'dev.db') {
  throw new Error('Development seed requires DATABASE_URL to point to dev.db.')
}

/*
 * This resolves to:
 *
 * server/db/
 *
 * We use it to find files such as:
 * udesign_epics_mock_projects.csv
 */
export const dbDirectory = fileURLToPath(new URL('..', import.meta.url))

export const sqlite = new Database(databasePath)

export const db = drizzle(sqlite, {
  schema,
})
