// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { eq } from 'drizzle-orm'
import * as schema from '../../server/db/schema'
import { queryAlumni } from '../../server/api/alumni/index.get'
import { publicationEligibility } from '../../server/utils/publication'
import { alumniQuerySchema } from '../../shared/alumni'

// queryAlumni receives this suite's database explicitly; never load the app DB.
vi.mock('../../server/utils/db', () => ({ db: undefined }))

let temporary: string
let sqlite: InstanceType<typeof Database>

beforeEach(async () => {
  temporary = await mkdtemp(path.join(tmpdir(), 'epics-migration-'))
  sqlite = new Database(path.join(temporary, 'epics-demo.sqlite'))
  sqlite.pragma('foreign_keys = ON')
})

afterEach(async () => {
  sqlite?.close()

  if (temporary) {
    await rm(temporary, { recursive: true, force: true })
  }
})

describe('real publication migrations on isolated SQLite files', () => {
  it('creates the current schema, defaults publication to private, and persists explicit consent', async () => {
    const db = drizzle(sqlite, { schema })

    migrate(db, { migrationsFolder: 'drizzle' })

    const columns = sqlite.pragma('table_info(profile)') as {
      name: string
      notnull: number
      dflt_value: string | null
    }[]

    const publicationColumn = columns.find((column) => column.name === 'directoryPublished')

    expect(publicationColumn).toMatchObject({
      notnull: 1,
      dflt_value: 'false',
    })

    db.insert(schema.user)
      .values({
        id: 'owner',
        name: 'Owner',
        email: 'owner@example.test',
      })
      .run()

    db.insert(schema.profile)
      .values({
        userId: 'owner',
        major: 'CS',
        graduationYear: 2026,
      })
      .run()

    expect(db.select().from(schema.profile).get()?.directoryPublished).toBe(false)

    expect(() => {
      sqlite.exec('UPDATE profile SET directoryPublished = NULL')
    }).toThrow()

    expect(() => {
      db.insert(schema.profile).values({ userId: 'missing' }).run()
    }).toThrow()

    db.update(schema.profile)
      .set({ directoryPublished: true })
      .where(eq(schema.profile.userId, 'owner'))
      .run()

    sqlite.close()

    sqlite = new Database(path.join(temporary, 'epics-demo.sqlite'))
    sqlite.pragma('foreign_keys = ON')

    const reopened = drizzle(sqlite, { schema })

    expect(reopened.select().from(schema.profile).get()?.directoryPublished).toBe(true)

    // Running migrations again should be safe.
    migrate(reopened, { migrationsFolder: 'drizzle' })

    const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8'))

    const migrationCount = sqlite
      .prepare('SELECT count(*) AS count FROM __drizzle_migrations')
      .get() as { count: number }

    expect(migrationCount.count).toBe(journal.entries.length)
  })

  it('rerunning current migrations preserves existing users, profiles, and publication consent', () => {
    const db = drizzle(sqlite, { schema })

    migrate(db, { migrationsFolder: 'drizzle' })

    db.insert(schema.user)
      .values([
        {
          id: 'legacy',
          name: 'Legacy Owner',
          email: 'legacy@example.test',
          image: 'users/legacy/images/11111111-1111-4111-8111-111111111111',
        },
        {
          id: 'missing',
          name: 'No Profile',
          email: 'missing@example.test',
        },
      ])
      .run()

    db.insert(schema.profile)
      .values({
        userId: 'legacy',
        major: 'CS',
        graduationYear: 2025,
        company: 'Legacy Co',
        bio: 'Existing biography',
        directoryPublished: false,
      })
      .run()

    const oldProfile = sqlite
      .prepare('SELECT * FROM profile WHERE userId = ?')
      .get('legacy') as Record<string, unknown>

    const oldUsers = sqlite.prepare('SELECT * FROM user ORDER BY id').all()

    // Applying the current migration set again should not alter data.
    migrate(db, { migrationsFolder: 'drizzle' })

    expect(sqlite.prepare('SELECT * FROM profile WHERE userId = ?').get('legacy')).toEqual(
      oldProfile
    )

    expect(sqlite.prepare('SELECT * FROM user ORDER BY id').all()).toEqual(oldUsers)

    // Private profiles should not appear in the public directory.
    expect(queryAlumni(db, alumniQuerySchema.parse({}), publicationEligibility).data).toEqual([])

    db.update(schema.profile)
      .set({
        directoryPublished: true,
        company: 'Updated Co',
      })
      .where(eq(schema.profile.userId, 'legacy'))
      .run()

    expect(
      queryAlumni(db, alumniQuerySchema.parse({}), publicationEligibility).data[0]
    ).toMatchObject({
      id: 'legacy',
      company: 'Updated Co',
      biography: 'Existing biography',
    })
  })

  it('keeps the generated journal and latest snapshot chain consistent', async () => {
    const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8'))

    expect(journal.entries.length).toBeGreaterThanOrEqual(2)

    const previousEntry = journal.entries.at(-2)
    const currentEntry = journal.entries.at(-1)

    expect(previousEntry).toBeDefined()
    expect(currentEntry).toBeDefined()

    const previousNumber = String(previousEntry.idx).padStart(4, '0')
    const currentNumber = String(currentEntry.idx).padStart(4, '0')

    const previous = JSON.parse(
      await readFile(`drizzle/meta/${previousNumber}_snapshot.json`, 'utf8')
    )

    const current = JSON.parse(
      await readFile(`drizzle/meta/${currentNumber}_snapshot.json`, 'utf8')
    )

    expect(currentEntry.idx).toBe(journal.entries.length - 1)

    expect(current.prevId).toBe(previous.id)

    expect(current.tables.profile.columns.directoryPublished).toMatchObject({
      name: 'directoryPublished',
      type: 'integer',
      notNull: true,
      default: false,
    })

    // New migrations may add columns, but should not remove old tables.
    for (const tableName of Object.keys(previous.tables)) {
      expect(current.tables).toHaveProperty(tableName)
    }
  })
})

async function seed(overrides: Record<string, string | undefined> = {}) {
  return promisify(execFile)(process.execPath, ['--import', 'tsx', 'server/db/seed.ts'], {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'development',
      EPICS_SEED_DEMO: '1',
      DATABASE_URL: `file:${path.join(temporary, 'epics-demo.sqlite')}`,
      DOTENV_CONFIG_PATH: '/dev/null',
      ...overrides,
    },
  })
}

describe('opt-in demonstration seed', () => {
  it('creates only isolated examples and preserves withdrawn consent and edits on rerun', async () => {
    const db = drizzle(sqlite, { schema })

    migrate(db, { migrationsFolder: 'drizzle' })

    await seed()

    expect(db.select().from(schema.user).all()).toHaveLength(14)

    expect(
      queryAlumni(db, alumniQuerySchema.parse({}), publicationEligibility).pagination.total
    ).toBe(12)

    db.update(schema.profile)
      .set({
        directoryPublished: false,
        company: 'Keep this edit',
      })
      .where(eq(schema.profile.userId, 'epics-demo-01'))
      .run()

    await seed()

    expect(
      db.select().from(schema.profile).where(eq(schema.profile.userId, 'epics-demo-01')).get()
    ).toMatchObject({
      directoryPublished: false,
      company: 'Keep this edit',
    })

    expect(
      queryAlumni(db, alumniQuerySchema.parse({}), publicationEligibility).pagination.total
    ).toBe(11)
  })

  it('refuses database seeding outside development', async () => {
    await expect(
      seed({
        NODE_ENV: 'production',
      })
    ).rejects.toThrow('Database seeding is only allowed in development.')

    expect(sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()).toEqual([])
  })

  it('does not create demo users when the demo seed flag is disabled', async () => {
    const db = drizzle(sqlite, { schema })

    migrate(db, { migrationsFolder: 'drizzle' })

    await seed({
      EPICS_SEED_DEMO: '0',
    })

    const demoUser = db.select().from(schema.user).where(eq(schema.user.id, 'epics-demo-01')).get()

    expect(demoUser).toBeUndefined()
  })

  it('refuses the demo seed on a non-demo database', async () => {
    const wrongDatabase = path.join(temporary, 'wrong.sqlite')

    await expect(
      seed({
        DATABASE_URL: `file:${wrongDatabase}`,
      })
    ).rejects.toThrow('Demo profile seed requires')
  })
})
