import { relations } from 'drizzle-orm'
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'

/* -------------------------------------------------------------------------- */
/*                                   Users                                    */
/* -------------------------------------------------------------------------- */

export const user = sqliteTable('user', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),

  name: text('name').notNull(),

  email: text('email').notNull().unique(),

  emailVerified: integer('emailVerified', { mode: 'boolean' }).notNull().default(false),

  image: text('image'),

  createdAt: integer('createdAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  updatedAt: integer('updatedAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/* -------------------------------------------------------------------------- */
/*                                  Profile                                   */
/* -------------------------------------------------------------------------- */

export const profile = sqliteTable('profile', {
  userId: text('userId')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),

  major: text('major'),

  graduationYear: integer('graduationYear'),

  company: text('company'),

  jobTitle: text('jobTitle'),

  bio: text('bio'),

  linkedinUrl: text('linkedinUrl'),

  phoneNumber: text('phoneNumber'),

  discord: text('discord'),

  githubUrl: text('githubUrl'),

  websiteUrl: text('websiteUrl'),

  directoryPublished: integer('directoryPublished', {
    mode: 'boolean',
  })
    .notNull()
    .default(false),

  createdAt: integer('createdAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  updatedAt: integer('updatedAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/* -------------------------------------------------------------------------- */
/*                               Authentication                               */
/* -------------------------------------------------------------------------- */

export const session = sqliteTable(
  'session',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    expiresAt: integer('expiresAt', { mode: 'timestamp' }).notNull(),

    token: text('token').notNull().unique(),

    createdAt: integer('createdAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),

    ipAddress: text('ipAddress'),

    userAgent: text('userAgent'),

    userId: text('userId')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },

  (table) => [index('session_userId_idx').on(table.userId)]
)

export const account = sqliteTable(
  'account',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    accountId: text('accountId').notNull(),

    providerId: text('providerId').notNull(),

    userId: text('userId')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    accessToken: text('accessToken'),

    refreshToken: text('refreshToken'),

    idToken: text('idToken'),

    accessTokenExpiresAt: integer('accessTokenExpiresAt', {
      mode: 'timestamp',
    }),

    refreshTokenExpiresAt: integer('refreshTokenExpiresAt', {
      mode: 'timestamp',
    }),

    scope: text('scope'),

    password: text('password'),

    createdAt: integer('createdAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [index('account_userId_idx').on(table.userId)]
)

export const verification = sqliteTable(
  'verification',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    identifier: text('identifier').notNull(),

    value: text('value').notNull(),

    expiresAt: integer('expiresAt', { mode: 'timestamp' }).notNull(),

    createdAt: integer('createdAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [index('verification_identifier_idx').on(table.identifier)]
)

/* -------------------------------------------------------------------------- */
/*                               Announcements                                */
/* -------------------------------------------------------------------------- */

export const announcements = sqliteTable('announcements', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),

  createdBy: text('createdBy')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),

  message: text('message').notNull(),

  image: text('image'),

  createdAt: integer('createdAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  updatedAt: integer('updatedAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/* -------------------------------------------------------------------------- */
/*                                  Projects                                  */
/* -------------------------------------------------------------------------- */

export const project = sqliteTable('project', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),

  projectTitle: text('projectTitle').notNull(),

  semester: text('semester').notNull(),

  projectCategory: text('projectCategory').notNull(),

  status: text('status').notNull(),

  description: text('description').notNull(),

  createdAt: integer('createdAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  updatedAt: integer('updatedAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/* -------------------------------------------------------------------------- */
/*                                 Relations                                  */
/* -------------------------------------------------------------------------- */

export const userRelations = relations(user, ({ many, one }) => ({
  sessions: many(session),
  accounts: many(account),
  profile: one(profile),
  announcements: many(announcements),
}))

export const profileRelations = relations(profile, ({ one }) => ({
  user: one(user, {
    fields: [profile.userId],
    references: [user.id],
  }),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}))

export const announcementRelations = relations(announcements, ({ one }) => ({
  creator: one(user, {
    fields: [announcements.createdBy],
    references: [user.id],
  }),
}))

/* -------------------------------------------------------------------------- */
/*                                Zod Schemas                                 */
/* -------------------------------------------------------------------------- */

export const selectUserSchema = createSelectSchema(user)
export const insertUserSchema = createInsertSchema(user)

export const selectProfileSchema = createSelectSchema(profile)
export const insertProfileSchema = createInsertSchema(profile)

export const selectSessionSchema = createSelectSchema(session)
export const insertSessionSchema = createInsertSchema(session)

export const selectAccountSchema = createSelectSchema(account)
export const insertAccountSchema = createInsertSchema(account)

export const selectVerificationSchema = createSelectSchema(verification)
export const insertVerificationSchema = createInsertSchema(verification)

export const selectAnnouncementSchema = createSelectSchema(announcements)
export const insertAnnouncementSchema = createInsertSchema(announcements)

export const selectProjectSchema = createSelectSchema(project)
export const insertProjectSchema = createInsertSchema(project)
