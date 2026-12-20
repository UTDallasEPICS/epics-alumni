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
import { queryPeople } from '../../server/api/people/index.get'
import { peopleQuerySchema } from '../../shared/people'
import { queryAlumni } from '../../server/api/alumni/index.get'
import { publicationEligibility } from '../../server/utils/publication'
import { alumniQuerySchema } from '../../shared/alumni'

// queryAlumni receives this suite's database explicitly; never load the app DB.
vi.mock('../../server/utils/db', () => ({ db: undefined }))

let temporary: string
let sqlite: InstanceType<typeof Database>

beforeEach(async () => {
  temporary = await mkdtemp(path.join(tmpdir(), 'epics-migration-'))
  sqlite = new Database(path.join(temporary, 'dev.db'))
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

    sqlite = new Database(path.join(temporary, 'dev.db'))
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

async function seed(
  overrides: Record<string, string | undefined> = {},
  script = 'server/db/seed.ts'
) {
  return promisify(execFile)(process.execPath, ['--import', 'tsx', script], {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'development',
      ENABLE_DEMO_ACCOUNTS: 'false',
      DATABASE_URL: `file:${path.join(temporary, 'dev.db')}`,
      DOTENV_CONFIG_PATH: '/dev/null',
      BETTER_AUTH_SECRET: 'isolated-seed-test-secret-at-least-32-characters',
      BETTER_AUTH_URL: 'http://localhost:3000',
      EMAIL_HOST: 'smtp.example.invalid',
      EMAIL_USER: 'test',
      EMAIL_PASS: 'test',
      EMAIL_FROM: 'epics@example.invalid',
      ...overrides,
    },
  })
}

describe('development seed', () => {
  it('recreates generated examples without duplicating them or overwriting unrelated accounts', async () => {
    const db = drizzle(sqlite, { schema })
    migrate(db, { migrationsFolder: 'drizzle' })
    db.insert(schema.user).values({
      id: 'existing-owner',
      name: 'Existing Owner',
      email: 'existing@example.test',
    }).run()
    db.insert(schema.profile).values({
      userId: 'existing-owner',
      company: 'Keep this edit',
      directoryPublished: true,
    }).run()

    await seed()

    const generated = () => db.select().from(schema.user).all()
      .filter((person) => person.id.startsWith('demo-user-'))
    expect(generated()).toHaveLength(60)
    const directory = queryPeople(db, peopleQuerySchema.parse({ limit: '100' }), publicationEligibility)
    expect(directory.data.filter((person) => person.id.startsWith('demo-user-'))).toHaveLength(60)
    expect(db.select().from(schema.announcements).all()).toHaveLength(8)
    expect(db.select().from(schema.projectSemester).all().length).toBeGreaterThan(0)
    const unclaimed = db.select().from(schema.epicsRosterPerson)
      .where(eq(schema.epicsRosterPerson.ssoId, 'testepics001')).get()
    expect(unclaimed).toMatchObject({ claimedUserId: null })
    expect(db.select().from(schema.epicsRosterMembership)
      .where(eq(schema.epicsRosterMembership.rosterPersonId, unclaimed!.id)).all()).toHaveLength(2)

    const initialUsers = db.select().from(schema.user).all().length
    await seed()
    expect(generated()).toHaveLength(60)
    expect(db.select().from(schema.user).all()).toHaveLength(initialUsers)
    expect(db.select().from(schema.announcements).all()).toHaveLength(8)
    expect(db.select().from(schema.profile)
      .where(eq(schema.profile.userId, 'existing-owner')).get()).toMatchObject({
      directoryPublished: true,
      company: 'Keep this edit',
    })
    expect(db.select().from(schema.user).all()
      .filter((person) => person.id.startsWith('local-demo-'))).toHaveLength(0)
    expect(sqlite.pragma('foreign_key_check')).toEqual([])
  }, 30000)

  it('refuses database seeding outside development', async () => {
    await expect(seed({ NODE_ENV: 'production' })).rejects.toThrow(
      'Database seeding is only allowed in development.'
    )
    expect(sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()).toEqual([])
  })

  it('refuses the development seed on a non-dev database', async () => {
    await expect(seed({
      DATABASE_URL: `file:${path.join(temporary, 'wrong.sqlite')}`,
    })).rejects.toThrow('Development seed requires DATABASE_URL to point to dev.db.')
  })
})

describe('opt-in local demo accounts', () => {
  const demoScript = 'server/db/seed-demo.ts'

  it('creates exactly the three demo roles and preserves existing profile edits on rerun', async () => {
    const db = drizzle(sqlite, { schema })
    migrate(db, { migrationsFolder: 'drizzle' })

    await seed({ ENABLE_DEMO_ACCOUNTS: 'true' }, demoScript)
    const users = db.select().from(schema.user).all()
    expect(users).toHaveLength(3)
    expect(users).toEqual(expect.arrayContaining([
      expect.objectContaining({ email: 'student@example.com', role: 'user', emailVerified: true }),
      expect.objectContaining({ email: 'sponsor@example.com', role: 'user', emailVerified: true }),
      expect.objectContaining({ email: 'admin@example.com', role: 'admin', emailVerified: true }),
    ]))
    expect(db.select().from(schema.profile).all()).toHaveLength(3)
    expect(queryPeople(db, peopleQuerySchema.parse({}), publicationEligibility).pagination.total).toBe(3)
    db.update(schema.profile).set({ company: 'Keep this edit' })
      .where(eq(schema.profile.userId, 'local-demo-sponsor')).run()
    await seed({ ENABLE_DEMO_ACCOUNTS: 'true' }, demoScript)
    expect(db.select().from(schema.user).all()).toHaveLength(3)
    expect(db.select().from(schema.profile)
      .where(eq(schema.profile.userId, 'local-demo-sponsor')).get()?.company).toBe('Keep this edit')
    expect(sqlite.pragma('foreign_key_check')).toEqual([])
  }, 30000)

  it.each([
    { ENABLE_DEMO_ACCOUNTS: 'false', NODE_ENV: 'development' },
    { ENABLE_DEMO_ACCOUNTS: 'true', NODE_ENV: 'production' },
  ])('refuses demo accounts unless explicitly enabled in development: %j', async (overrides) => {
    const db = drizzle(sqlite, { schema })
    migrate(db, { migrationsFolder: 'drizzle' })
    await expect(seed(overrides, demoScript)).rejects.toThrow(
      'Demo accounts require development mode and ENABLE_DEMO_ACCOUNTS=true.'
    )
    expect(db.select().from(schema.user).all()).toHaveLength(0)
  })

  it('refuses demo accounts on a non-dev database', async () => {
    await expect(seed({
      ENABLE_DEMO_ACCOUNTS: 'true',
      DATABASE_URL: `file:${path.join(temporary, 'wrong.sqlite')}`,
    }, demoScript)).rejects.toThrow('Demo accounts can only be created in a dev.db database.')
  })
})
