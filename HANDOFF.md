# EPICS Alumni Tracker — Technical Handoff

**University:** University of Texas at Dallas  
**Program:** Engineering Projects in Community Service (EPICS)  
**Semester:** Fall 2026  
**Project:** EPICS Alumni Tracker  
**Status:** Development implementation complete; testing and stabilization in progress.

---

## 1. Purpose of This Document

This document provides technical guidance for future EPICS teams responsible for maintaining and extending the Alumni Tracker.

It explains the current implementation, architecture, database structure, administrative functionality, data import process, development practices, known limitations, and recommended future work.

For installation and application setup, refer to [README.md](README.md).

For administrator operations, refer to [Administrator Guide](docs/admin-guide.md).

## 2. Project Overview

The EPICS Alumni Tracker is intended to maintain long-term connections between current students, alumni, mentors, sponsors, and other members of the EPICS community.

The application provides a centralized location for:

- Maintaining professional and educational profiles.
- Connecting EPICS participants.
- Preserving historical project information.
- Browsing current and previous semester projects.
- Sharing community updates.
- Receiving application notifications.
- Managing official semester data through administrator tools.

The application is designed to remain useful across multiple semesters without requiring future teams to manually recreate historical project and participant information.

## 3. Current Implementation

| Feature                              | Implementation Status |
| ------------------------------------ | --------------------- |
| Email OTP authentication             | Implemented           |
| Student account creation             | Implemented           |
| Non-student account creation         | Implemented           |
| Student roster matching              | Implemented           |
| Account email recovery assistance    | Implemented           |
| Community feed                       | Implemented           |
| Community image attachments          | Implemented           |
| People directory                     | Implemented           |
| Profile search and filtering         | Implemented           |
| Public member profiles               | Implemented           |
| Profile editing                      | Implemented           |
| Profile picture cropping             | Implemented           |
| Contact information                  | Implemented           |
| Project browsing                     | Implemented           |
| Historical project associations      | Implemented           |
| Notification center                  | Implemented           |
| Administrator authorization          | Implemented           |
| Administrator account management     | Implemented           |
| Semester data import                 | Implemented           |
| Import preview and validation        | Implemented           |
| Manual project creation              | Implemented           |
| Manual semester creation             | Implemented           |
| Project and participant editing      | Implemented           |
| Local demo accounts                  | Implemented           |
| Direct messaging                     | Future work           |
| Expanded email notifications         | Future work           |
| Production deployment verification   | Pending               |
| Complete automated test verification | Pending               |

Implementation does not imply that every feature has completed production-level security or regression testing.

## 4. Technology Stack

The project uses:

- Nuxt 4
- Vue 3
- TypeScript
- Nuxt UI
- Better Auth
- Drizzle ORM
- SQLite
- better-sqlite3
- Zod
- Nodemailer
- csv-parse
- read-excel-file
- Vitest
- pnpm

Nuxt provides both the frontend application and backend API infrastructure.

The application does not require a separate Express backend.

## 5. System Architecture

The application follows a full-stack Nuxt architecture.

```text
Browser
   |
   | Vue pages and components
   |
Nuxt Application
   |
   | HTTP API requests
   |
Nitro Server
   |
   | Authentication and authorization
   | Request validation
   | Business logic
   |
Drizzle ORM
   |
SQLite Database
```

Additional services include:

```text
Authentication
   |
Better Auth
   |
Nodemailer / SMTP

Profile and Community Images
   |
Protected Server Endpoints
   |
Private Upload Storage

Semester Import
   |
CSV / XLSX Parsing
   |
Validation and Matching
   |
Database Transaction
```

### Architectural Principles

- Keep authentication and authorization on the server.
- Treat all client-submitted data as untrusted.
- Separate reusable UI components from page-level logic.
- Use database migrations to track schema changes.
- Preserve existing historical records during semester imports.
- Keep real user data separate from fictional demonstration data.
- Avoid placing private uploaded files in public directories.

## 6. Repository Organization

```text
app/
├── assets/
├── components/
│   ├── admin/
│   ├── people/
│   ├── profile/
│   └── other feature components
├── composables/
├── middleware/
└── pages/

server/
├── api/
│   ├── admin/
│   ├── alumni/
│   ├── auth/
│   ├── create-account/
│   ├── notifications/
│   ├── people/
│   ├── posts/
│   ├── profile/
│   ├── projects/
│   └── users/
├── db/
│   ├── import/
│   ├── seed/
│   └── schema.ts
├── middleware/
└── utils/

shared/
drizzle/
public/
scripts/
tests/
docs/
```

### Frontend

The `app/` directory contains page layouts, Vue components, route middleware, and shared frontend composables.

### Backend

The `server/` directory contains HTTP endpoints, database operations, authentication, authorization, and file processing.

### Shared Code

The `shared/` directory contains TypeScript types, validation schemas, and data contracts used across the frontend and backend.

### Migrations

The `drizzle/` directory contains committed database migration files and migration metadata.

### Documentation

The `docs/` directory contains implementation references, architecture decisions, testing documentation, and semester import instructions.

## 7. Main Application Pages

| Route             | Purpose                             |
| ----------------- | ----------------------------------- |
| `/`               | Community feed and landing page     |
| `/login`          | Existing account authentication     |
| `/create-account` | New account registration            |
| `/people`         | Community member directory          |
| `/people/[id]`    | Member profile details              |
| `/projects`       | Project browsing and administration |
| `/notifications`  | Notification center                 |
| `/profile`        | Current user's profile              |
| `/admin`          | Administrator dashboard             |

The Admin navigation item is conditionally displayed for authorized administrators.

Hiding the navigation item is not a substitute for backend authorization. Protected endpoints must independently verify administrator permissions.

## 8. Database Architecture

The primary database schema is located at:

```text
server/db/schema.ts
```

The current schema defines the following 15 tables.

| Table                         | Purpose                                            |
| ----------------------------- | -------------------------------------------------- |
| `user`                        | Registered user identities and administrator roles |
| `account`                     | Better Auth account information                    |
| `session`                     | Authenticated user sessions                        |
| `verification`                | Authentication verification records                |
| `pending_signup_verification` | Pending account creation verification              |
| `profile`                     | Professional and educational profile information   |
| `announcements`               | Community and announcement records                 |
| `announcement_subscription`   | Announcement subscription preferences              |
| `notification`                | User notification records                          |
| `project`                     | Canonical EPICS project information                |
| `project_semester`            | Semester-specific project information              |
| `epics_roster_person`         | Official EPICS student roster identities           |
| `epics_roster_membership`     | Student-to-project-semester associations           |
| `mentor_person`               | Mentor identities                                  |
| `project_mentor_assignment`   | Mentor-to-project-semester associations            |

Refer to the schema for exact field definitions, indexes, constraints, and foreign keys.

### 8.1 User and Profile Relationship

Authentication information is separated from professional profile information.

```text
user
  |
  | 1-to-1
  |
profile
```

The user record contains account identity and authentication-related information.

The profile record contains professional, educational, biographical, and contact information.

Keeping these responsibilities separate makes authentication and profile management easier to maintain.

### 8.2 Project and Semester Relationship

A project may continue across multiple academic semesters.

Instead of creating an entirely unrelated project record each semester, the database separates canonical project information from semester-specific information.

```text
project
  |
  | 1-to-many
  |
project_semester
```

Canonical project information includes identifying details such as the project title, organization, and category.

Semester-specific information includes:

- Academic term.
- Academic year.
- Project status.
- Description.
- Semester goals.
- Skills.
- External source identifiers when available.

This structure allows the application to preserve historical information while displaying current projects.

### 8.3 Student Roster Relationships

Official EPICS roster identities are separate from registered user accounts.

```text
user
  |
  | Optional claimed identity
  |
epics_roster_person
  |
  | 1-to-many
  |
epics_roster_membership
  |
  |
project_semester
```

Students do not need to create accounts before their official project history can be imported.

When an eligible student creates an account, the existing roster identity can be associated with that account.

This prevents historical project records from depending entirely on user registration.

### 8.4 Mentor Relationships

Mentor identities are also stored separately from registered accounts.

```text
mentor_person
  |
  | 1-to-many
  |
project_mentor_assignment
  |
  |
project_semester
```

A mentor may participate in multiple projects across multiple semesters.

The mentor model supports associations with registered user accounts, although a complete mentor identity claiming and reconciliation workflow remains future work.

### 8.5 Recent Database Migrations

Migration 0017:

```text
drizzle/0017_cloudy_tombstone.sql
```

Adds the following source information to project semester records:

- Source project ID.
- Source project name.
- Source URL.

These fields support matching imported records to their original source.

Migration 0018:

```text
drizzle/0018_flowery_shen.sql
```

Adds a role field to user accounts.

Supported roles are:

- `user`
- `admin`

Existing accounts default to regular user permissions.

### 8.6 Database Maintenance

Always use committed migrations when setting up a new environment.

```bash
pnpm run db:migrate
```

When changing the schema:

```bash
pnpm run db:generate
pnpm run db:migrate
```

Review migration SQL before applying it.

Back up databases containing valuable information before performing migrations.

Do not use development seeds or destructive schema operations against official EPICS databases.

## 9. Authentication and Account Creation

Authentication is implemented with Better Auth and email verification codes.

Important source files include:

```text
server/utils/auth.ts
server/utils/session.ts
server/middleware/auth.ts
server/api/auth/
server/api/create-account/
app/pages/login.vue
app/pages/create-account.vue
```

### 9.1 Returning Users

Returning users provide their registered email address and receive a verification code.

After successful verification, an authenticated session is established.

Real verification email delivery requires correctly configured SMTP credentials.

### 9.2 Student Registration

The student registration workflow supports:

- Identifying the user as an EPICS student.
- Looking up existing roster information.
- Associating historical EPICS project memberships.
- Collecting profile information.
- Verifying the account email.
- Creating the registered account.

Student identity matching is important because historical project participation should originate from official roster information rather than unrestricted self-reported assignments.

### 9.3 Non-Student Registration

Non-student registration supports mentors, sponsors, and other community members.

Non-students do not require an EPICS student roster match.

They also do not require student-specific educational fields such as graduation year.

### 9.4 Authentication Maintenance

When modifying authentication, verify:

- Email delivery.
- OTP verification.
- Expired and invalid verification codes.
- Duplicate account prevention.
- Session persistence.
- Logout and session revocation.
- Protected endpoint access.
- Demo authentication restrictions.

Authentication changes must receive regression and security testing.

## 10. People Directory and Profile Classification

The People directory organizes registered community members into the following categories:

- Alumni.
- Current Students.
- Mentors.
- Sponsors.
- Other Community Members.

Important files include:

```text
shared/people.ts
app/pages/people/index.vue
app/pages/people/[id].vue
app/components/people/
server/api/people/
```

### Classification Rules

Classification is derived from stored profile and relationship information.

- Mentor classification uses mentor associations.
- Student and alumni classification uses EPICS student history and graduation information.
- Sponsor classification uses the recorded connection to EPICS.
- Remaining members are categorized as community members.

Mentor classification takes precedence when applicable.

The displayed profile category is separate from the administrator authorization role.

For example, an alumnus may also be an administrator. Being classified as a mentor or sponsor does not automatically grant administrator permissions.

### Directory Interface

The directory supports searching, category filtering, profile cards, and individual member profiles.

The final Fall 2026 interface includes:

- Color-coded profile category pills.
- Category icons.
- Grouped profile information.
- Persistent category headings when filtering.

These improvements were implemented in response to mentor feedback.

## 11. User Profile Management

The profile feature supports different layouts for student and non-student users.

Important files include:

```text
shared/profile.ts
app/pages/profile.vue
app/components/profile/
server/api/profile/index.get.ts
server/api/profile/index.put.ts
server/utils/publication.ts
```

Supported information includes:

- Name.
- Educational information.
- Graduation year.
- Major.
- Company or organization.
- Job title.
- Biography.
- Connection to EPICS.
- Account email.
- Additional contact email.
- Phone number.
- LinkedIn.
- GitHub.
- Website.
- Discord.
- Other contact information.
- Associated EPICS projects.

Project history is associated through database relationships rather than unrestricted personal project editing.

### 11.1 Profile Images

Profile image functionality supports uploading, cropping, replacing, and removing profile pictures.

Relevant files include:

```text
server/api/users/upload.post.ts
server/api/users/profile-photo.delete.ts
server/api/users/[id]/profile.get.ts
server/api/users/[id]/profile/original.get.ts
server/utils/avatar-storage.ts
server/middleware/private-assets.ts
server/utils/private-assets.ts
```

Uploaded images should remain in private storage.

The server should control access to both cropped and original images.

The original image should not become publicly accessible merely because the cropped profile image is visible.

### 11.2 Profile Visibility

The current profile implementation contains directory publication logic.

The intended visibility and consent policy must be reviewed with EPICS stakeholders before deployment.

Several older automated tests expect explicit opt-in consent and the ability to withdraw publication. Some currently fail against the latest profile implementation.

Do not assume these failures are harmless or change the tests merely to accept broader profile visibility.

Review the intended policy, implement consistent behavior, and verify directory searches, individual profiles, and image endpoints accordingly.

## 12. Community Feed

The landing page functions as the EPICS community feed.

Relevant files include:

```text
app/pages/index.vue
shared/community.ts
server/api/posts/
```

The feed allows authenticated community members to:

- View community posts.
- Create posts.
- Include images.
- Delete their own posts.

Future work may include reactions, comments, moderation tools, and expanded announcement functionality.

Any future moderation functionality should include appropriate authorization checks.

## 13. Notifications

The notification system provides a centralized location for application updates.

Relevant files include:

```text
app/pages/notifications.vue
server/api/notifications/
```

The current implementation supports notification retrieval, read status, and available subscription preferences.

Expanded notification delivery may include:

- Email notifications.
- Project-related updates.
- Administrative announcements.
- Community engagement notifications.
- Additional notification categories.

These enhancements should preserve user notification preferences.

## 14. Administrator Authorization

Administrator functionality was introduced during the final Fall 2026 development phase.

Administrator permissions are stored on the user account.

The primary authorization utility is:

```text
server/utils/admin.ts
```

Other important files include:

```text
app/middleware/admin.ts
app/composables/useAdminAccess.ts
app/components/AppNavbar.vue
server/api/admin/status.get.ts
```

### Authorization Design

The application checks administrator permissions at multiple levels:

1. Navigation visibility.
2. Frontend route middleware.
3. Server-side API authorization.
4. Database-backed role verification.

Server-side authorization is the authoritative security boundary.

Do not rely solely on client state or the visibility of administrator buttons.

### Initial Administrator Setup

An authorized developer or database maintainer can promote an existing verified account:

```bash
pnpm exec tsx server/db/manage-role.ts admin@example.com admin
```

Replace the email with the intended administrator account.

To revoke administrator privileges using the CLI:

```bash
pnpm exec tsx server/db/manage-role.ts admin@example.com user
```

The CLI operates directly against the configured database.

Use caution when modifying administrator roles through the CLI because it is a trusted maintenance tool and does not necessarily enforce every safeguard used by the administrator dashboard.

### Administrator Management

The administrator dashboard supports promoting and revoking permissions for registered accounts.

Relevant files include:

```text
app/components/admin/AdminAccounts.vue
server/api/admin/accounts/index.get.ts
server/api/admin/accounts/[id].patch.ts
```

The dashboard includes safeguards involving verified accounts, protected demo accounts, self-modification, and preservation of administrator access.

Role changes are logged by the server. A dedicated persistent administrative audit history has not yet been implemented.

## 15. Semester Data Import System

The semester import system is one of the major Fall 2026 deliverables.

Its purpose is to make future semester updates repeatable and reduce manual data entry.

### 15.1 Input Reports

The import workflow uses:

1. The official EPICS Project Profile Export.
2. The official EPICS Students Report.

The project report is originally provided as a PDF.

The student report is provided in spreadsheet format.

The application processes standardized project spreadsheets and original student spreadsheets.

The application does not directly perform AI-based extraction of project PDFs.

### 15.2 Project PDF Extraction

The extraction instructions are maintained in:

```text
docs/import/SKILL.md
public/downloads/SKILL.md
```

The administrator downloads the instructions and provides them to an institution-approved AI environment together with the authorized project PDF.

The expected outputs are:

```text
projects.xlsx
projects.csv
extraction-review.md
```

The administrator reviews these outputs before importing them.

The original Students Report should be processed directly by the application rather than uploaded to an external AI service.

### 15.3 Standardized Project Format

The required project spreadsheet columns are:

```text
source_project_name
source_project_id
source_url
project_title
organization
term
year
project_type
disciplines
description
semester_goals
skills
mentors
students
source_pages
```

List fields follow the formatting rules documented in `SKILL.md`.

The import engine expects the standardized structure. Changes to these columns require corresponding updates to the extraction instructions, parsing logic, validation logic, and tests.

### 15.4 Import Engine Organization

The import engine is located in:

```text
server/db/import/
```

| File              | Responsibility                            |
| ----------------- | ----------------------------------------- |
| `types.ts`        | Import data structures and shared types   |
| `spreadsheet.ts`  | CSV and XLSX parsing                      |
| `projects.ts`     | Project record processing                 |
| `students.ts`     | Student report processing                 |
| `matching.ts`     | Participant and project matching          |
| `validate.ts`     | Import validation and preview preparation |
| `import.ts`       | Transactional database import             |
| `test-preview.ts` | Command-line import preview verification  |
| `test-import.ts`  | Command-line database import verification |

### 15.5 Administrator Import Endpoints

```text
server/api/admin/import/preview.post.ts
server/api/admin/import/execute.post.ts
server/utils/import-upload.ts
```

The preview endpoint prepares validation results without executing the database import.

The execution endpoint processes the uploaded files again, verifies the preview fingerprint and confirmation requirements, and performs the import.

The fingerprint helps detect differences between previewed and submitted input. It should not be treated as a cryptographic authorization token or substitute for administrator authentication.

### 15.6 Import Workflow

```text
Official Project Profile PDF
          |
Approved Extraction Process
          |
Standardized Project Spreadsheet
          |
          +-------------------------+
                                    |
Official Students Report -----------+
                                    |
                           Import Preview
                                    |
                         Validation and Matching
                                    |
                         Administrator Confirmation
                                    |
                           Database Transaction
                                    |
                           Imported Semester Data
```

Administrators review validation results before executing the import.

Errors must be resolved before importing.

Warnings require administrator review and acknowledgement where applicable.

### 15.7 Matching Strategy

The current matching strategy emphasizes predictable and reviewable behavior.

- Project references use normalized source information.
- Students are associated using official roster identifiers.
- Conflicting student identities are not silently merged.
- Mentor identities currently use normalized name matching.
- Historical student assignments outside the import scope may be skipped.
- Missing or unrecognized information is reported.

Fuzzy or AI-generated identity matching is not used to automatically merge ambiguous records.

### 15.8 Duplicate Prevention

The importer attempts to reuse existing records when the same data is imported again.

Repeated imports should not create duplicate projects, semesters, students, memberships, mentors, or mentor assignments.

Existing claimed student accounts must remain associated with their roster identities.

Imports execute within a transaction so that a failure can roll back database changes.

The importer does not automatically delete historical records merely because they are missing from a later report.

### 15.9 Import Verification Results

The import engine was tested using Fall 2026 source report formats.

The official report verification produced:

| Metric                      | Result |
| --------------------------- | -----: |
| Projects                    |     30 |
| Students                    |    155 |
| Matched student memberships |    155 |
| Mentor assignments          |     41 |
| Distinct mentor identities  |     27 |
| Validation errors           |      0 |
| Validation warnings         |    143 |

The warning results included historical assignments outside the selected import scope, unclassified entries, and missing skills information.

The isolated database import verification created 438 records across the six project and participant tables.

Re-importing the same data produced no additional records and no unnecessary updates in the tested scenario.

The dedicated verification also exercised transaction rollback, foreign key consistency, and preservation of claimed user accounts.

Official source reports and confidential participant information must not be included in the repository.

### 15.10 Fictional Import Examples

The repository includes fictional example files under:

```text
public/downloads/examples/
```

These allow future teams to demonstrate the import workflow without using real EPICS records.

The fictional browser-based import test created:

| Record Type         | Count |
| ------------------- | ----: |
| Projects            |     2 |
| Project semesters   |     2 |
| Students            |     3 |
| Student memberships |     4 |
| Mentors             |     1 |
| Mentor assignments  |     2 |
| Total               |    14 |

Re-importing the same fictional files produced no additional records.

### 15.11 Import Limitations

Future teams should be aware of the following limitations:

- Mentor name matching may be ambiguous when multiple mentors share the same name.
- External source identifiers may not always be available.
- Historical assignments outside the selected scope may require a separate import.
- Changes to EduSourced report formatting may require updates to parsing or extraction instructions.
- AI-extracted data requires human review.
- Manual project changes may conflict with later official imports.
- Reconciliation of renamed projects requires further consideration.
- Additional malformed-file and resource-exhaustion testing is needed.
- A persistent import history and audit interface has not been implemented.
- Complete browser-based coverage of every supported file combination remains pending.

## 16. Manual Project Administration

Administrators can manage projects directly from the Projects page.

Important files include:

```text
app/pages/projects.vue
app/components/admin/ProjectEditor.vue
server/api/admin/projects/index.post.ts
server/api/admin/projects/[id].patch.ts
server/api/admin/projects/participants.get.ts
```

### Supported Operations

- Create a new project.
- Add a semester to an existing project.
- Edit canonical project information.
- Edit semester-specific information.
- Change project status.
- Edit descriptions, goals, and skills.
- Add or remove student assignments.
- Add or remove mentor assignments.

Creating a new semester preserves the existing project's canonical identity.

Participant associations for the new semester are maintained separately from previous semesters.

### Project Status

Supported project statuses include:

- New Project.
- Continuing Project.
- Cancelled.

The interface distinguishes statuses using different badge colors.

These visual changes were implemented following mentor feedback.

### Important Maintenance Consideration

Administrators should understand the difference between canonical project information and semester-specific information.

Changing canonical project information may affect the way multiple semesters of the same project are displayed.

Later semester imports may also conflict with or overwrite certain manually edited information.

A more advanced source reconciliation workflow is recommended for future development.

## 17. Development Seeds and Demonstration Accounts

Development seed files are located in:

```text
server/db/seed/
server/db/seed.ts
server/db/seed-demo.ts
```

The regular development seed generates fictional application data.

```bash
pnpm run db:seed
```

The demo account seed creates reserved fictional login accounts.

```bash
NODE_ENV=development pnpm run db:seed:demo
```

Demo account configuration is maintained in:

```text
server/utils/demo-auth.ts
server/db/seed/demo-accounts.ts
```

Demo authentication requires:

```dotenv
ENABLE_DEMO_ACCOUNTS=true
```

and a development runtime environment.

See the README for the reserved demonstration account credentials.

### Safety Requirements

- Use demo accounts only in local development.
- Never enable demo authentication in production.
- Never use official student data in a demo authentication environment.
- Do not transfer development databases into production.
- Do not use a development seed to initialize official production records.
- Verify that existing demo sessions cannot access protected functionality after demo authentication is disabled.

The last requirement must be included in final production security testing.

## 18. Testing and Verification

### 18.1 Standard Commands

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

### 18.2 Current Automated Test Status

At the December 2026 development checkpoint, the automated test suite reported:

| Result             | Count |
| ------------------ | ----: |
| Passing tests      |   244 |
| Failing tests      |    64 |
| Total tests        |   308 |
| Passing test files |     3 |
| Failing test files |    10 |
| Unhandled errors   |     2 |

The existing test suite was written across multiple stages of application development.

Some tests still reference older interfaces, earlier profile schemas, and previous account creation requirements.

However, failures must be investigated individually or by related groups before determining whether they represent outdated tests or genuine application regressions.

### 18.3 Known Test Failure Groups

| Test Area          | Issue                                                        |
| ------------------ | ------------------------------------------------------------ |
| Navigation         | Expectations for removed or deferred navigation items        |
| Authentication     | Older OTP workflow and mock expectations                     |
| Profile API        | Changed response schema and possible omitted-field data loss |
| Profile onboarding | Older graduation and completion requirements                 |
| Directory privacy  | Publication and withdrawal behavior                          |
| Profile editing    | Older component and button selectors                         |
| Avatar storage     | Updated upload responses and Windows symlink permissions     |
| People directory   | Older response fixtures and missing project arrays           |
| Database seeds     | Earlier seed behavior and database naming assumptions        |
| HTTP integration   | Changed account and profile lifecycle expectations           |

### 18.4 Required Regression Investigations

The following issues should receive priority:

1. Confirm that partial profile updates do not unintentionally clear previously saved fields.
2. Review directory publication and withdrawal requirements.
3. Confirm that unpublished information cannot be accessed through alternate endpoints.
4. Verify OTP authentication and session behavior.
5. Prevent profile rendering failures when project information is unavailable.
6. Verify authorization on every administrator mutation endpoint.
7. Verify demo authentication restrictions in a production runtime.
8. Expand malformed import file and rollback testing.

Do not remove failing tests merely to achieve a passing test count.

### 18.5 Manual Verification Completed

Development testing included:

- Student and administrator demo login.
- Administrator navigation visibility.
- Administrator promotion and revocation.
- Administrator participant endpoint rejection for a regular user.
- Semester import preview and execution.
- Repeated import duplicate prevention.
- Viewing imported projects and their participants.
- Editing project information.
- Updating student and mentor assignments.
- Creating new projects.
- Adding project semesters.
- Profile directory visual improvements.
- Project status visual improvements.

These manual checks do not replace automated regression testing.

## 19. Production Build

The production build completed successfully on the Windows development environment after resolving a Nitro module resolution issue.

The original error involved a generated server bundle failing to resolve:

```text
shared/profile.ts
```

A targeted module resolution workaround was added to:

```text
nuxt.config.ts
```

The profile edit component was also updated to use the shared module alias.

Future teams should:

- Preserve the workaround until it is no longer required.
- Investigate whether later Nuxt versions resolve the underlying issue.
- Test both development and production builds after modifying configuration.
- Avoid unnecessary broad changes to bundler settings.

Build the application using:

```bash
pnpm build
```

Run the generated server using:

```bash
node .output/server/index.mjs
```

A successful production build does not establish deployment readiness.

Runtime configuration, database persistence, authorization, storage, and security must also be verified.

Native dependencies may require building on the intended operating system and architecture.

## 20. Deployment Considerations

Production deployment requires:

- A secure authentication secret.
- Correct application base URL.
- HTTPS.
- Working SMTP configuration.
- Persistent database storage.
- Persistent private upload storage.
- Database backups.
- Secure administrator initialization.
- Demo authentication disabled.
- Restricted access to database management tools.
- Appropriate monitoring and error handling.

The repository includes existing AWS-related deployment configuration.

Future deployment maintainers should review the deployment workflow, container configuration, cloud permissions, and persistent storage strategy.

SQLite is appropriate for the current development architecture, but future teams should evaluate its suitability before introducing multiple concurrent application instances.

Do not deploy with a fictional development database or use demo credentials as production administrator credentials.

## 21. Security and Data Privacy

The application manages information relating to EPICS participants.

Future teams must handle that information according to university requirements and applicable privacy policies.

### Required Practices

- Never commit real student reports.
- Never commit confidential project reports.
- Never commit database files or backups.
- Never commit authentication secrets or SMTP credentials.
- Never place private user images in public directories.
- Use institution-approved services when processing official information.
- Review administrator privileges regularly.
- Validate all uploaded files and request data.
- Protect all privileged API operations.
- Maintain database backups.
- Avoid logging unnecessary personal information.

### Outstanding Security Verification

Before deployment, verify:

- Profile publication and access control.
- Administrator authorization.
- Session revocation.
- Demo account restrictions.
- Private image access.
- Upload validation and resource limits.
- Import transaction integrity.
- Administrator activity auditing requirements.

Persistent administrative audit logging and expanded security testing are recommended future improvements.

## 22. Git and Development Workflow

The repository uses the following branching strategy:

```text
main
  |
  dev
   |
   +-- feature/*
   |
   +-- fix/*
```

### Branch Responsibilities

- `main`: Stable, verified release.
- `dev`: Development and integration.
- `feature/*`: New functionality.
- `fix/*`: Bug fixes and stabilization.

### Recommended Workflow

Create a branch from the latest development branch:

```bash
git switch dev
git pull --ff-only origin dev
git switch -c feature/example-feature
```

After implementing a change:

```bash
pnpm typecheck
pnpm test
pnpm build
```

Review and commit the affected files.

Submit a pull request into `dev`.

Avoid pushing unreviewed changes directly into `main`.

### Fall 2026 Integration Checkpoint

The implementation checkpoint includes:

- `a97f4ad`: Validated EPICS semester data import engine.
- `638b9e7`: Administrator management, semester import, project editing, and UI improvements.

The feature implementation is being prepared for initial integration into `dev`.

Remaining testing and bug fixes should be performed on a separate stabilization branch after the initial integration.

The initial development integration must not be treated as a production release.

## 23. Recommended Future Work

### Priority 1 — Stabilization and Security

- Investigate the remaining automated test failures.
- Resolve profile data preservation issues.
- Confirm and enforce directory privacy requirements.
- Expand administrator authorization coverage.
- Verify production demo account restrictions.
- Complete deployment testing.

### Priority 2 — Administrative Improvements

- Persistent administrator audit history.
- Persistent semester import history.
- Improved import reconciliation.
- Support for renamed and merged project identities.
- Mentor identity claiming.
- Duplicate mentor resolution.
- Administrative data correction tools.

### Priority 3 — Community Features

- Direct messaging.
- Community post reactions.
- Comments.
- Expanded moderation tools.
- Newsletter functionality.
- Expanded notification delivery.

### Priority 4 — User Experience

- Additional responsive design improvements.
- Accessibility testing.
- Improved empty and error states.
- More consistent loading indicators.
- Expanded search and filtering.
- Improved mobile experience.

### Priority 5 — Long-Term Data Management

- Improved semester history visualization.
- Project accomplishment tracking.
- Alumni engagement reporting.
- Longitudinal participation records.
- Approved administrative exports.
- Database scalability evaluation.

## 24. Starting Guide for the Next Team

Future developers should begin by:

1. Reading the README.
2. Cloning the repository.
3. Switching to the appropriate development branch.
4. Installing dependencies using pnpm.
5. Creating a local environment file.
6. Applying existing database migrations.
7. Creating a disposable fictional development database.
8. Optionally enabling local demo accounts.
9. Running the application.
10. Exploring student and administrator functionality.
11. Reviewing the current schema and source files.
12. Running the automated test suite.
13. Reviewing known issues before implementing new features.

Do not begin by deleting existing data or regenerating all database migrations.

Use the fictional import examples to understand the semester import process before handling official reports.

## 25. Supporting Documentation

| Document                                                   | Purpose                             |
| ---------------------------------------------------------- | ----------------------------------- |
| [README.md](README.md)                                     | Installation and general usage      |
| [Administrator Guide](docs/admin-guide.md)                 | Administrative operations           |
| [Extraction Skill](docs/import/SKILL.md)                   | Standardized project PDF extraction |
| [Testing Guide](docs/testing.md)                           | Existing testing documentation      |
| [Better Auth Guide](docs/better_auth.md)                   | Authentication references           |
| [File Storage Guide](docs/file_upload_and_serve.md)        | Upload and storage implementation   |
| [Nuxt and Drizzle Research](docs/nuxt-drizzle-research.md) | Framework and database research     |
| [Architecture Decision Records](docs/adr/)                 | Historical architectural decisions  |

Older documentation may describe previous implementation stages.

When discrepancies exist, review the current source code, committed migrations, and latest verified application behavior.

## 26. Final Handoff Statement

The Fall 2026 EPICS team established the foundation of a centralized Alumni Tracker application with account registration, professional profiles, community functionality, project history, notifications, and administrative tools.

The semester import system was introduced to support repeatable future data updates while preserving historical project and participant relationships.

The application also includes fictional demonstration accounts and example import files to support future development without requiring confidential EPICS information.

The production build has been verified successfully in the Windows development environment.

Remaining automated test failures, potential privacy regressions, and deployment verification must be addressed before a stable production release.

Future teams should prioritize maintaining data integrity, security, usability, and continuity across academic semesters.

---

University of Texas at Dallas

Engineering Projects in Community Service (EPICS)

Fall 2026 Alumni Tracker Team
