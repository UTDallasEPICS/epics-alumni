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

  role: text('role', {
    enum: ['user', 'admin'],
  })
    .notNull()
    .default('user'),

  email: text('email').notNull().unique(),

  emailVerified: integer('emailVerified', {
    mode: 'boolean',
  })
    .notNull()
    .default(false),

  image: text('image'),

  createdAt: integer('createdAt', {
    mode: 'timestamp',
  })
    .notNull()
    .$defaultFn(() => new Date()),

  updatedAt: integer('updatedAt', {
    mode: 'timestamp',
  })
    .notNull()
    .$defaultFn(() => new Date()),
})

/* -------------------------------------------------------------------------- */
/*                                  Profile                                   */
/* -------------------------------------------------------------------------- */

export const profile = sqliteTable('profile', {
  userId: text('userId')
    .primaryKey()
    .references(() => user.id, {
      onDelete: 'cascade',
    }),

  /*
   * Source of truth for the profile layout.
   *
   * true:
   *   The person is currently or was previously an EPICS student.
   *
   * false:
   *   The person was never an EPICS student.
   */
  isEpicsStudent: integer('isEpicsStudent', {
    mode: 'boolean',
  })
    .notNull()
    .default(false),

  major: text('major'),

  graduationYear: integer('graduationYear'),

  contactEmail: text('contactEmail'),

  company: text('company'),

  jobTitle: text('jobTitle'),

  /*
   * General connection information.
   *
   * Examples:
   * Student
   * Alumni
   * Sponsor
   * Community Member
   *
   * Mentor status is determined from
   * projectMentorAssignment through mentorPerson.
   */
  epicsConnection: text('epicsConnection'),

  bio: text('bio'),

  linkedinUrl: text('linkedinUrl'),

  phoneNumber: text('phoneNumber'),

  discord: text('discord'),

  otherContact: text('otherContact'),

  githubUrl: text('githubUrl'),

  websiteUrl: text('websiteUrl'),

  originalImage: text('originalImage'),

  directoryPublished: integer('directoryPublished', {
    mode: 'boolean',
  })
    .notNull()
    .default(false),

  createdAt: integer('createdAt', {
    mode: 'timestamp',
  })
    .notNull()
    .$defaultFn(() => new Date()),

  updatedAt: integer('updatedAt', {
    mode: 'timestamp',
  })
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

    expiresAt: integer('expiresAt', {
      mode: 'timestamp',
    }).notNull(),

    token: text('token').notNull().unique(),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    ipAddress: text('ipAddress'),

    userAgent: text('userAgent'),

    userId: text('userId')
      .notNull()
      .references(() => user.id, {
        onDelete: 'cascade',
      }),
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
      .references(() => user.id, {
        onDelete: 'cascade',
      }),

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

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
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

    expiresAt: integer('expiresAt', {
      mode: 'timestamp',
    }).notNull(),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [index('verification_identifier_idx').on(table.identifier)]
)

/* -------------------------------------------------------------------------- */
/*                               Announcements                                */
/* -------------------------------------------------------------------------- */

export const announcements = sqliteTable(
  'announcements',

  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    createdBy: text('createdBy')
      .notNull()
      .references(() => user.id, {
        onDelete: 'cascade',
      }),

    message: text('message').notNull(),

    image: text('image'),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),
  }
)

/*
 * Subscription preference for EPICS-wide announcement notifications.
 *
 * No row means subscribed by default.
 * A row is only needed after the user explicitly changes the preference.
 */
export const announcementSubscription = sqliteTable(
  'announcement_subscription',

  {
    userId: text('userId')
      .primaryKey()
      .references(() => user.id, {
        onDelete: 'cascade',
      }),

    subscribed: integer('subscribed', {
      mode: 'boolean',
    })
      .notNull()
      .default(true),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),
  }
)

/*
 * One row is one user's notification for one announcement post.
 *
 * seenAt is set when that recipient visits the Notifications page.
 */
export const notification = sqliteTable(
  'notification',

  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    recipientUserId: text('recipientUserId')
      .notNull()
      .references(() => user.id, {
        onDelete: 'cascade',
      }),

    announcementId: text('announcementId')
      .notNull()
      .references(() => announcements.id, {
        onDelete: 'cascade',
      }),

    seenAt: integer('seenAt', {
      mode: 'timestamp',
    }),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [
    index('notification_recipientUser_idx').on(table.recipientUserId),

    index('notification_announcement_idx').on(table.announcementId),

    uniqueIndex('notification_recipient_announcement_unique').on(
      table.recipientUserId,
      table.announcementId
    ),
  ]
)

/* -------------------------------------------------------------------------- */
/*                                  Projects                                  */
/* -------------------------------------------------------------------------- */

/*
 * One row represents one long-term/canonical EPICS project.
 *
 * Example:
 *
 *   EPICS Alumni Tracker
 *
 * Semester-specific information belongs in projectSemester.
 */
export const project = sqliteTable('project', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),

  projectTitle: text('projectTitle').notNull(),

  organization: text('organization'),

  projectCategory: text('projectCategory').notNull(),

  createdAt: integer('createdAt', {
    mode: 'timestamp',
  })
    .notNull()
    .$defaultFn(() => new Date()),

  updatedAt: integer('updatedAt', {
    mode: 'timestamp',
  })
    .notNull()
    .$defaultFn(() => new Date()),
})

/*
 * One row represents one semester/version of a project.
 *
 * Example:
 *
 *   EPICS Alumni Tracker
 *   Fall 2026
 *
 * This allows a continuing project to have different descriptions,
 * goals, skills, participants, and mentors in different semesters.
 */
export const projectSemester = sqliteTable(
  'project_semester',

  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    projectId: text('projectId')
      .notNull()
      .references(() => project.id, {
        onDelete: 'cascade',
      }),

    term: text('term').notNull(),

    year: integer('year').notNull(),

    sourceProjectId: text('sourceProjectId'),

    sourceProjectName: text('sourceProjectName'),

    sourceUrl: text('sourceUrl'),

    status: text('status').notNull(),

    description: text('description').notNull(),

    /*
     * Stored as JSON text for now.
     */
    semesterGoals: text('semesterGoals'),

    skills: text('skills'),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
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
 * A person imported from the official EPICS student roster.
 *
 * This is deliberately separate from the Alumni Tracker user account.
 *
 * A roster person can exist before they ever register for the app.
 * Once they claim their identity, claimedUserId links the imported
 * EPICS history to the real application account.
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
     * AccountCreationDate from the imported EPICS report.
     *
     * This is NOT the Alumni Tracker account creation date.
     */
    epicsAccountCreatedAt: integer('epicsAccountCreatedAt', {
      mode: 'timestamp',
    }),

    /*
     * null:
     *   Imported EPICS person has not claimed an Alumni Tracker
     *   account yet.
     *
     * populated:
     *   This imported identity belongs to that app user.
     *
     * SET NULL preserves official EPICS history if an app account
     * is ever removed.
     */
    claimedUserId: text('claimedUserId')
      .unique()
      .references(() => user.id, {
        onDelete: 'set null',
      }),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [index('epicsRosterPerson_claimedUserId_idx').on(table.claimedUserId)]
)

/*
 * OFFICIAL STUDENT PROJECT HISTORY
 * --------------------------------------------------------------------------
 *
 * This table comes from the imported EPICS student roster.
 *
 * Example:
 *
 *   Avery Chen
 *     -> EPICS Alumni Tracker
 *     -> Fall 2026
 *
 * It represents student participation recorded through the normal
 * EPICS class/roster workflow.
 *
 * We intentionally do NOT store mentor assignments here because
 * mentoring can happen later and outside normal student enrollment.
 */
export const epicsRosterMembership = sqliteTable(
  'epics_roster_membership',

  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    rosterPersonId: text('rosterPersonId')
      .notNull()
      .references(() => epicsRosterPerson.id, {
        onDelete: 'cascade',
      }),

    projectSemesterId: text('projectSemesterId')
      .notNull()
      .references(() => projectSemester.id, {
        onDelete: 'cascade',
      }),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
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
/*                               Mentor People                                */
/* -------------------------------------------------------------------------- */

/*
 * A mentor identity exists independently from an Alumni Tracker account.
 *
 * This mirrors the same basic idea as epicsRosterPerson:
 *
 * mentor exists, no linked account:
 *   claimedUserId = null
 *   project popup shows a plain/gray mentor name
 *
 * mentor exists and admin links an account:
 *   claimedUserId = user.id
 *   the same mentor assignment becomes clickable automatically
 *
 * A mentor does NOT have to be a former EPICS student.
 *
 * A former EPICS student can also be a mentor:
 *   epicsRosterPerson.claimedUserId -> same user
 *   mentorPerson.claimedUserId      -> same user
 *
 * That lets one account retain student history AND mentor history.
 */
export const mentorPerson = sqliteTable(
  'mentor_person',

  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    firstName: text('firstName').notNull(),

    lastName: text('lastName').notNull(),

    /*
     * Optional because an admin may initially know only the mentor's name.
     *
     * If an email is available, it helps admins identify/link the correct
     * Alumni Tracker account later.
     */
    email: text('email').unique(),

    /*
     * null:
     *   Mentor has no linked Alumni Tracker account yet.
     *
     * populated:
     *   Mentor has been linked to an existing app account.
     *
     * SET NULL preserves mentor/project history if an app account
     * is ever removed.
     */
    claimedUserId: text('claimedUserId')
      .unique()
      .references(() => user.id, {
        onDelete: 'set null',
      }),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [
    index('mentorPerson_claimedUserId_idx').on(table.claimedUserId),

    index('mentorPerson_email_idx').on(table.email),
  ]
)

/* -------------------------------------------------------------------------- */
/*                          Project Mentor Assignments                        */
/* -------------------------------------------------------------------------- */

/*
 * ADMIN-MANAGED MENTOR HISTORY
 * --------------------------------------------------------------------------
 *
 * This is intentionally separate from epicsRosterMembership.
 *
 * epicsRosterMembership:
 *   Official/imported student participation.
 *
 * mentorPerson:
 *   Identity of a mentor, whether or not they have an app account.
 *
 * projectMentorAssignment:
 *   Links a mentor identity to one exact project semester.
 *
 * This supports three project states:
 *
 * 1. No mentor assignment
 *      -> no Mentors section shown in the project popup
 *
 * 2. Mentor assigned but claimedUserId is null
 *      -> mentor name shown as plain/gray text
 *
 * 3. Mentor assigned and claimedUserId points to a published account
 *      -> mentor name shown as clickable profile link
 *
 * A mentor may mentor multiple project semesters.
 *
 * A project semester may have multiple mentors.
 */
export const projectMentorAssignment = sqliteTable(
  'project_mentor_assignment',

  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    /*
     * Mentor identity.
     *
     * This no longer points directly to user.id because a mentor
     * may exist before they create or link an Alumni Tracker account.
     */
    mentorPersonId: text('mentorPersonId')
      .notNull()
      .references(() => mentorPerson.id, {
        onDelete: 'cascade',
      }),

    /*
     * Exact project semester being mentored.
     */
    projectSemesterId: text('projectSemesterId')
      .notNull()
      .references(() => projectSemester.id, {
        onDelete: 'cascade',
      }),

    /*
     * Optional audit field.
     *
     * Later this records which admin/account created the assignment.
     */
    assignedByUserId: text('assignedByUserId').references(() => user.id, {
      onDelete: 'set null',
    }),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    })
      .notNull()
      .$defaultFn(() => new Date()),
  },

  (table) => [
    index('projectMentorAssignment_mentorPerson_idx').on(table.mentorPersonId),

    index('projectMentorAssignment_projectSemester_idx').on(table.projectSemesterId),
    index('projectMentorAssignment_assignedByUser_idx').on(table.assignedByUserId),

    /*
     * Prevent the same mentor identity from being assigned twice
     * to the exact same project semester.
     */
    uniqueIndex('projectMentorAssignment_mentor_projectSemester_unique').on(
      table.mentorPersonId,
      table.projectSemesterId
    ),
  ]
)

/* -------------------------------------------------------------------------- */
/*                                 Relations                                  */
/* -------------------------------------------------------------------------- */

export const userRelations = relations(
  user,

  ({ many, one }) => ({
    sessions: many(session),

    accounts: many(account),

    profile: one(profile),

    announcements: many(announcements),

    announcementSubscription: one(announcementSubscription, {
      fields: [user.id],
      references: [announcementSubscription.userId],
    }),

    notifications: many(notification, {
      relationName: 'notificationRecipient',
    }),

    epicsRosterPerson: one(epicsRosterPerson, {
      fields: [user.id],
      references: [epicsRosterPerson.claimedUserId],
    }),

    /*
     * If this account is linked to a mentor identity.
     */
    mentorPerson: one(mentorPerson, {
      fields: [user.id],
      references: [mentorPerson.claimedUserId],
    }),

    /*
     * Mentor assignments this account created as an admin.
     */
    mentorAssignmentsCreated: many(projectMentorAssignment, {
      relationName: 'projectMentorAssignedBy',
    }),
  })
)

export const profileRelations = relations(
  profile,

  ({ one }) => ({
    user: one(user, {
      fields: [profile.userId],
      references: [user.id],
    }),
  })
)

export const sessionRelations = relations(
  session,

  ({ one }) => ({
    user: one(user, {
      fields: [session.userId],
      references: [user.id],
    }),
  })
)

export const accountRelations = relations(
  account,

  ({ one }) => ({
    user: one(user, {
      fields: [account.userId],
      references: [user.id],
    }),
  })
)

export const announcementRelations = relations(
  announcements,

  ({ one, many }) => ({
    creator: one(user, {
      fields: [announcements.createdBy],
      references: [user.id],
    }),

    notifications: many(notification),
  })
)

export const announcementSubscriptionRelations = relations(
  announcementSubscription,

  ({ one }) => ({
    user: one(user, {
      fields: [announcementSubscription.userId],
      references: [user.id],
    }),
  })
)

export const notificationRelations = relations(
  notification,

  ({ one }) => ({
    recipient: one(user, {
      fields: [notification.recipientUserId],
      references: [user.id],
      relationName: 'notificationRecipient',
    }),

    announcement: one(announcements, {
      fields: [notification.announcementId],
      references: [announcements.id],
    }),
  })
)

export const projectRelations = relations(
  project,

  ({ many }) => ({
    semesters: many(projectSemester),
  })
)

export const projectSemesterRelations = relations(
  projectSemester,

  ({ one, many }) => ({
    project: one(project, {
      fields: [projectSemester.projectId],
      references: [project.id],
    }),

    /*
     * Imported student participants.
     */
    rosterMemberships: many(epicsRosterMembership),

    /*
     * Admin-managed mentors.
     */
    mentorAssignments: many(projectMentorAssignment),
  })
)

export const epicsRosterPersonRelations = relations(
  epicsRosterPerson,

  ({ one, many }) => ({
    claimedUser: one(user, {
      fields: [epicsRosterPerson.claimedUserId],

      references: [user.id],
    }),

    memberships: many(epicsRosterMembership),
  })
)

export const epicsRosterMembershipRelations = relations(
  epicsRosterMembership,

  ({ one }) => ({
    rosterPerson: one(epicsRosterPerson, {
      fields: [epicsRosterMembership.rosterPersonId],

      references: [epicsRosterPerson.id],
    }),

    projectSemester: one(projectSemester, {
      fields: [epicsRosterMembership.projectSemesterId],

      references: [projectSemester.id],
    }),
  })
)

export const mentorPersonRelations = relations(
  mentorPerson,

  ({ one, many }) => ({
    /*
     * Optional Alumni Tracker account linked to this mentor identity.
     */
    claimedUser: one(user, {
      fields: [mentorPerson.claimedUserId],

      references: [user.id],
    }),

    /*
     * All project semesters this mentor has been assigned to.
     */
    assignments: many(projectMentorAssignment),
  })
)

export const projectMentorAssignmentRelations = relations(
  projectMentorAssignment,

  ({ one }) => ({
    /*
     * Mentor identity.
     *
     * This identity may or may not have a linked user account.
     */
    mentorPerson: one(mentorPerson, {
      fields: [projectMentorAssignment.mentorPersonId],

      references: [mentorPerson.id],
    }),

    /*
     * Exact project semester being mentored.
     */
    projectSemester: one(projectSemester, {
      fields: [projectMentorAssignment.projectSemesterId],

      references: [projectSemester.id],
    }),

    /*
     * Admin/account that created this assignment.
     */
    assignedBy: one(user, {
      fields: [projectMentorAssignment.assignedByUserId],

      references: [user.id],

      relationName: 'projectMentorAssignedBy',
    }),
  })
)

/* -------------------------------------------------------------------------- */
/*                      Pending Signup Verification                           */
/* -------------------------------------------------------------------------- */

export const pendingSignupVerification = sqliteTable(
  'pending_signup_verification',

  {
    id: text('id').primaryKey(),

    email: text('email').notNull().unique(),

    otpHash: text('otpHash').notNull(),

    attempts: integer('attempts').notNull().default(0),

    expiresAt: integer('expiresAt', {
      mode: 'timestamp',
    }).notNull(),

    verifiedAt: integer('verifiedAt', {
      mode: 'timestamp',
    }),

    verificationTokenHash: text('verificationTokenHash').unique(),

    createdAt: integer('createdAt', {
      mode: 'timestamp',
    }).notNull(),

    updatedAt: integer('updatedAt', {
      mode: 'timestamp',
    }).notNull(),
  }
)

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

export const selectAnnouncementSubscriptionSchema = createSelectSchema(announcementSubscription)

export const insertAnnouncementSubscriptionSchema = createInsertSchema(announcementSubscription)

export const selectNotificationSchema = createSelectSchema(notification)

export const insertNotificationSchema = createInsertSchema(notification)

export const selectProjectSchema = createSelectSchema(project)

export const insertProjectSchema = createInsertSchema(project)

export const selectProjectSemesterSchema = createSelectSchema(projectSemester)

export const insertProjectSemesterSchema = createInsertSchema(projectSemester)

export const selectEpicsRosterPersonSchema = createSelectSchema(epicsRosterPerson)

export const insertEpicsRosterPersonSchema = createInsertSchema(epicsRosterPerson)

export const selectEpicsRosterMembershipSchema = createSelectSchema(epicsRosterMembership)

export const insertEpicsRosterMembershipSchema = createInsertSchema(epicsRosterMembership)

export const selectMentorPersonSchema = createSelectSchema(mentorPerson)

export const insertMentorPersonSchema = createInsertSchema(mentorPerson)

export const selectProjectMentorAssignmentSchema = createSelectSchema(projectMentorAssignment)

export const insertProjectMentorAssignmentSchema = createInsertSchema(projectMentorAssignment)
