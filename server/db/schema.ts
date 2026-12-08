import { relations } from 'drizzle-orm'
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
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

/*
 * One row represents one long-term/canonical EPICS project.
 *
 * Example:
 *   EPICS Alumni Tracker
 *
 * Semester-specific information is stored separately in projectSemester.
 */
export const project = sqliteTable('project', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),

  projectTitle: text('projectTitle').notNull(),

  organization: text('organization'),

  projectCategory: text('projectCategory').notNull(),

  createdAt: integer('createdAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  updatedAt: integer('updatedAt', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/*
 * One row represents one semester/version of a project.
 *
 * Example:
 *   projectId = Alumni Tracker
 *   term = Fall
 *   year = 2026
 *
 * This lets a continuing project keep different descriptions/goals
 * for different semesters without creating unrelated duplicate projects.
 */
export const projectSemester = sqliteTable(
  'project_semester',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    projectId: text('projectId')
      .notNull()
      .references(() => project.id, { onDelete: 'cascade' }),

    term: text('term').notNull(),

    year: integer('year').notNull(),

    status: text('status').notNull(),

    description: text('description').notNull(),

    /*
     * Stored as text for now.
     *
     * The importer/seed can store a JSON string or another consistent
     * format. We can introduce a stricter structure later if needed.
     */
    semesterGoals: text('semesterGoals'),

    skills: text('skills'),

    createdAt: integer('createdAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [
    index('projectSemester_projectId_idx').on(table.projectId),

    uniqueIndex('projectSemester_project_term_year_unique').on(
      table.projectId,
      table.term,
      table.year
    ),
  ]
)

/* -------------------------------------------------------------------------- */
/*                             EPICS Roster Data                              */
/* -------------------------------------------------------------------------- */

/*
 * This represents a person imported from the official EPICS student report.
 *
 * It is intentionally separate from "user".
 *
 * A roster person may exist before they ever create an Alumni Tracker
 * account. Once they create/verify an account, claimedUserId links the
 * imported EPICS history to their real account.
 */
export const epicsRosterPerson = sqliteTable(
  'epics_roster_person',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    ssoId: text('ssoId').notNull().unique(),

    firstName: text('firstName').notNull(),

    lastName: text('lastName').notNull(),

    utdEmail: text('utdEmail').notNull().unique(),

    /*
     * This is the AccountCreationDate coming from the official EPICS report,
     * NOT the Alumni Tracker account creation date.
     */
    epicsAccountCreatedAt: integer('epicsAccountCreatedAt', {
      mode: 'timestamp',
    }),

    /*
     * Null = this imported EPICS person has not claimed an Alumni Tracker
     * account yet.
     *
     * Once matched/verified, this points to the real Better Auth user.
     *
     * We use SET NULL so deleting an app account does not erase official
     * imported EPICS history.
     */
    claimedUserId: text('claimedUserId')
      .unique()
      .references(() => user.id, { onDelete: 'set null' }),

    createdAt: integer('createdAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [index('epicsRosterPerson_claimedUserId_idx').on(table.claimedUserId)]
)

/*
 * Official project history imported from the EPICS roster.
 *
 * Example:
 *
 *   Demo Student
 *     -> EPICS Alumni Tracker
 *     -> Fall 2026
 *
 * We do not need a second user_projects table because once the roster
 * person is claimed, this same membership history belongs to that user.
 */
export const epicsRosterMembership = sqliteTable(
  'epics_roster_membership',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    rosterPersonId: text('rosterPersonId')
      .notNull()
      .references(() => epicsRosterPerson.id, { onDelete: 'cascade' }),

    projectSemesterId: text('projectSemesterId')
      .notNull()
      .references(() => projectSemester.id, { onDelete: 'cascade' }),

    createdAt: integer('createdAt', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [
    index('epicsRosterMembership_person_idx').on(table.rosterPersonId),

    index('epicsRosterMembership_projectSemester_idx').on(table.projectSemesterId),

    uniqueIndex('epicsRosterMembership_person_projectSemester_unique').on(
      table.rosterPersonId,
      table.projectSemesterId
    ),
  ]
)

/* -------------------------------------------------------------------------- */
/*                                 Relations                                  */
/* -------------------------------------------------------------------------- */

export const userRelations = relations(user, ({ many, one }) => ({
  sessions: many(session),
  accounts: many(account),
  profile: one(profile),
  announcements: many(announcements),

  epicsRosterPerson: one(epicsRosterPerson, {
    fields: [user.id],
    references: [epicsRosterPerson.claimedUserId],
  }),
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

export const projectRelations = relations(project, ({ many }) => ({
  semesters: many(projectSemester),
}))

export const projectSemesterRelations = relations(projectSemester, ({ one, many }) => ({
  project: one(project, {
    fields: [projectSemester.projectId],
    references: [project.id],
  }),

  rosterMemberships: many(epicsRosterMembership),
}))

export const epicsRosterPersonRelations = relations(epicsRosterPerson, ({ one, many }) => ({
  claimedUser: one(user, {
    fields: [epicsRosterPerson.claimedUserId],
    references: [user.id],
  }),

  memberships: many(epicsRosterMembership),
}))

export const epicsRosterMembershipRelations = relations(epicsRosterMembership, ({ one }) => ({
  rosterPerson: one(epicsRosterPerson, {
    fields: [epicsRosterMembership.rosterPersonId],
    references: [epicsRosterPerson.id],
  }),

  projectSemester: one(projectSemester, {
    fields: [epicsRosterMembership.projectSemesterId],
    references: [projectSemester.id],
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

export const selectProjectSemesterSchema = createSelectSchema(projectSemester)
export const insertProjectSemesterSchema = createInsertSchema(projectSemester)

export const selectEpicsRosterPersonSchema = createSelectSchema(epicsRosterPerson)
export const insertEpicsRosterPersonSchema = createInsertSchema(epicsRosterPerson)

export const selectEpicsRosterMembershipSchema = createSelectSchema(epicsRosterMembership)
export const insertEpicsRosterMembershipSchema = createInsertSchema(epicsRosterMembership)
