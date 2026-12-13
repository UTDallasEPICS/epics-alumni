# EPICS Alumni Tracker

The EPICS Alumni Tracker is a web application developed for the University of Texas at Dallas EPICS program. It connects current students, alumni, mentors, sponsors, and other members of the EPICS community.

The application provides a centralized platform for maintaining professional profiles, exploring EPICS projects, sharing community updates, and managing historical and current semester data.

## Features

### Authentication and Account Creation

- Email-based one-time password (OTP) authentication.
- Separate account creation workflows for EPICS students and non-students.
- EPICS student roster matching and historical project association.
- Persistent user sessions.
- Account email recovery assistance.

### Community Feed

- Create and view community posts.
- Share text and images.
- Delete personal posts.
- View updates from the EPICS community.

### People Directory

- Search and browse EPICS community members.
- Filter profiles by:
  - Alumni
  - Current Students
  - Mentors
  - Sponsors
  - Other Community Members
- View professional information and project history.
- Color-coded profile categories.

### User Profiles

- Student and non-student profile layouts.
- Professional experience and educational information.
- Contact information and professional links.
- Profile picture uploading, cropping, and editing.
- Historical EPICS project information.

### Projects

- Browse EPICS projects by semester.
- Search and filter projects.
- View project descriptions, goals, skills, students, and mentors.
- Distinguish new, continuing, and cancelled projects.

### Notifications

- View application notifications.
- Track read and unread notifications.
- Manage available notification preferences.

### Administrator Dashboard

- Import semester project and student data.
- Preview and validate data before importing.
- Download the standardized project extraction instructions.
- Download fictional example import files.
- Promote and revoke administrator permissions.
- Create new projects.
- Add semesters to existing projects.
- Edit project information and participant assignments.

## Technology Stack

| Technology      | Purpose                                |
| --------------- | -------------------------------------- |
| Nuxt 4          | Full-stack application framework       |
| Vue 3           | Frontend user interface                |
| TypeScript      | Type-safe application development      |
| Nuxt UI         | UI components and styling              |
| Better Auth     | Authentication and session management  |
| Drizzle ORM     | Database queries and schema management |
| SQLite          | Application database                   |
| Nodemailer      | Email verification delivery            |
| Zod             | Data validation                        |
| csv-parse       | CSV file processing                    |
| read-excel-file | XLSX file processing                   |
| Vitest          | Automated testing                      |
| pnpm            | Package management                     |

## Getting Started

### 1. Prerequisites

Install the following:

- Git
- Node.js
- pnpm
- Visual Studio Code or another code editor

Node.js 24 and pnpm have been used during development.

Check your installed versions:

```bash
node -v
pnpm --version
git --version
```

If pnpm is not installed and Corepack is available:

```bash
corepack enable
corepack prepare pnpm@latest --activate
```

On macOS, if Corepack reports a permission error:

```bash
sudo corepack enable
corepack prepare pnpm@latest --activate
```

Use pnpm instead of npm to maintain consistency with the repository lockfile.

Windows users are recommended to use Git Bash for the commands in this documentation.

### 2. Clone the Repository

```bash
git clone https://github.com/UTDallasEPICS/epics-alumni.git
cd epics-alumni
```

To work on the development branch:

```bash
git switch dev
git pull origin dev
```

### 3. Install Dependencies

```bash
pnpm install --frozen-lockfile
```

If dependencies are intentionally added or updated during development, use:

```bash
pnpm install
```

Commit the updated package.json and pnpm-lock.yaml together.

### 4. Configure Environment Variables

Create a local environment file:

```bash
cp .env.example .env
```

Open `.env` and configure the following variables:

| Variable             | Description                             |
| -------------------- | --------------------------------------- |
| DATABASE_URL         | SQLite database location                |
| BETTER_AUTH_SECRET   | Secure authentication secret            |
| BETTER_AUTH_URL      | Application base URL                    |
| EMAIL_USER           | SMTP account username                   |
| EMAIL_PASS           | SMTP account password or app password   |
| EMAIL_FROM           | Authorized sender email address         |
| EMAIL_HOST           | SMTP server hostname                    |
| UPLOAD_STORAGE_PATH  | Private image storage directory         |
| ENABLE_DEMO_ACCOUNTS | Enables local development demo accounts |

Example development configuration:

```dotenv
DATABASE_URL=file:./dev.db
BETTER_AUTH_SECRET=replace-with-a-secure-random-secret
BETTER_AUTH_URL=http://localhost:3000

EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com
EMAIL_HOST=smtp.gmail.com

UPLOAD_STORAGE_PATH=.data/uploads

ENABLE_DEMO_ACCOUNTS=false
```

Generate a secure authentication secret using:

```bash
openssl rand -hex 32
```

For Gmail SMTP configuration, an application password may be required:

https://support.google.com/accounts/answer/185833

Never commit the actual `.env` file or real authentication credentials.

### 5. Initialize the Database

Apply all committed database migrations:

```bash
pnpm run db:migrate
```

This creates the required tables on a new database or applies pending migrations to an existing database.

Important recent migrations include:

- `0017_cloudy_tombstone.sql`: Adds external project source identifiers, source names, and source URLs to project semester records.
- `0018_flowery_shen.sql`: Adds administrator roles to user accounts.

Existing databases should be backed up before migrations are applied.

Do not delete an existing database simply to apply new migrations.

### 6. Seed Development Data (Optional)

For local development, fictional sample data can be generated using:

```bash
pnpm run db:seed
```

The development seed requires the configured database to be named `dev.db`.

Seed data is intended for development and demonstration only. Use a disposable development database rather than a database containing official EPICS records.

Seeding is not required to start the application.

### 7. Enable Demo Accounts (Optional)

Demo accounts allow developers to demonstrate different user experiences without sending real verification emails.

In `.env`, set:

```dotenv
ENABLE_DEMO_ACCOUNTS=true
```

Make sure the database is a local development database named `dev.db`, then run:

```bash
NODE_ENV=development pnpm run db:seed:demo
```

The following fictional accounts are available:

| Account       | Email               | Verification Code |
| ------------- | ------------------- | ----------------- |
| Student       | student@example.com | 000000            |
| Sponsor       | sponsor@example.com | 000000            |
| Administrator | admin@example.com   | 111111            |

These accounts are intended exclusively for local development.

Demo authentication requires both:

- `NODE_ENV=development`
- `ENABLE_DEMO_ACCOUNTS=true`

Never enable demo accounts on a production deployment or a database containing real EPICS data.

### 8. Start the Development Server

```bash
pnpm dev
```

Open:

http://localhost:3000

For local-only development and demonstration, the server can also be started with:

```bash
pnpm dev --host 127.0.0.1
```

## Account Creation and Login

New users should select Create Account and complete the appropriate registration workflow.

EPICS students can associate their accounts with existing roster records and project history. Non-students can create profiles without requiring student roster matching or graduation information.

Returning users sign in using their registered email address and a verification code.

Real accounts require functioning email delivery. Demo account verification codes are only available when local demo authentication is enabled.

## Administrator Setup

Administrator permissions are stored in the user database table.

An existing account must have a verified email before it can be promoted to administrator.

To initialize the first administrator, run:

```bash
pnpm exec tsx server/db/manage-role.ts admin@example.com admin
```

Replace the example email with the intended administrator's registered email.

To change an account back to a regular user:

```bash
pnpm exec tsx server/db/manage-role.ts admin@example.com user
```

The command operates directly on the configured database and should only be used by authorized maintainers.

After signing in as an administrator, the Admin navigation item becomes available.

The administrator dashboard also supports managing administrator permissions through the application.

Regular users cannot access protected administrator operations.

See [Administrator Guide](docs/admin-guide.md) for additional instructions.

## Semester Data Import

The semester import system is designed to reduce the manual work required to maintain EPICS student, mentor, and project records.

### Required Source Reports

The import workflow uses two reports:

1. EPICS Project Profile Export.
2. EPICS Students Report.

The original project profile PDF must be converted into the standardized project spreadsheet format before importing.

The student report is processed directly by the application.

### Project Report Extraction

The standardized extraction instructions are available in:

- `docs/import/SKILL.md`
- `public/downloads/SKILL.md`
- The administrator dashboard

Using an institution-approved AI environment, provide the extraction instructions and the original Project Profile Export PDF.

Use the following prompt:

```text
Read the attached SKILL.md and follow its instructions to
process the attached EPICS Project Profile Export PDF.

Generate the standardized projects.xlsx, projects.csv,
and extraction-review.md files using the exact required
columns and formatting rules.

Verify all extracted information against the original PDF.
Do not invent missing information or omit any project records.
```

Review the generated files against the original report before uploading.

Do not upload official student reports to an external AI service. The student report is processed directly by the application's import engine.

Only use approved AI services for information that EPICS has authorized for such processing.

### Import Workflow

1. Sign in as an administrator.
2. Open the Admin dashboard.
3. Select the Semester Import section.
4. Download the extraction instructions if needed.
5. Prepare the standardized project spreadsheet.
6. Select the project spreadsheet and original student report.
7. Preview the import.
8. Review validation errors, warnings, and matching results.
9. Confirm the import when the results are correct.
10. Verify the imported projects and participant associations.

The import system supports CSV and XLSX files.

Imports are validated before database changes are performed. The execution process uses a database transaction and attempts to prevent duplicate records when the same semester is imported again.

Existing claimed user accounts are preserved.

### Example Import Files

Fictional demonstration files are available in:

```text
public/downloads/examples/
```

They include:

- Sample project profile PDF
- Sample student report
- Standardized project CSV and XLSX files
- Sample extraction review

These examples can be used to learn and demonstrate the import workflow without using confidential EPICS records.

The sample project PDF is an illustrative report, not an official EduSourced export.

## Project Management

Administrators can manage projects directly from the Projects page.

Supported operations include:

- Creating a project.
- Adding a new semester to an existing project.
- Editing project titles and organizations.
- Editing categories, descriptions, goals, and skills.
- Updating semester status.
- Adding or removing student assignments.
- Adding or removing mentor assignments.

Semester-specific information is stored separately from the canonical project record.

Manual changes should be reviewed before re-importing official semester data because subsequent imports may conflict with or update manually edited information.

## Database Management

The application uses SQLite and Drizzle ORM.

The main schema is located at:

```text
server/db/schema.ts
```

Generated migrations are stored in:

```text
drizzle/
```

### Changing the Database Schema

When modifying the schema:

1. Update `server/db/schema.ts`.
2. Generate a new migration.
3. Review the generated SQL.
4. Apply the migration to a development database.
5. Test the affected functionality.
6. Commit the schema and migration files together.

Commands:

```bash
pnpm run db:generate
pnpm run db:migrate
```

Do not generate a new migration merely because you cloned the repository or pulled existing migrations.

### Inspecting the Database

```bash
pnpm run db:studio
```

Drizzle Studio allows authorized developers to inspect and manage local database records.

Do not expose database administration tools publicly.

### Database Structure

The database includes records for:

- Users and authentication.
- User profiles.
- EPICS student roster information.
- Student project memberships.
- Projects and project semesters.
- Mentors and mentor assignments.
- Community posts and notifications.
- Account verification and notification subscriptions.

Refer to the current schema and migration files for exact table definitions.

## Project Structure

```text
epics-alumni/
├── app/
│   ├── assets/
│   ├── components/
│   │   ├── admin/
│   │   ├── people/
│   │   └── profile/
│   ├── composables/
│   ├── middleware/
│   └── pages/
├── server/
│   ├── api/
│   │   ├── admin/
│   │   ├── create-account/
│   │   ├── people/
│   │   ├── profile/
│   │   └── projects/
│   ├── db/
│   │   ├── import/
│   │   └── seed/
│   ├── middleware/
│   └── utils/
├── shared/
├── drizzle/
├── public/
│   └── downloads/
├── scripts/
├── tests/
├── docs/
├── .env.example
├── nuxt.config.ts
├── package.json
├── pnpm-lock.yaml
├── README.md
└── HANDOFF.md
```

## Development Commands

| Command               | Purpose                            |
| --------------------- | ---------------------------------- |
| pnpm install          | Install dependencies               |
| pnpm dev              | Start development server           |
| pnpm typecheck        | Check TypeScript types             |
| pnpm test             | Run automated tests                |
| pnpm test:watch       | Run tests in watch mode            |
| pnpm lint             | Check code style and lint errors   |
| pnpm build            | Create production build            |
| pnpm preview          | Preview the production build       |
| pnpm run db:generate  | Generate database migrations       |
| pnpm run db:migrate   | Apply database migrations          |
| pnpm run db:studio    | Open Drizzle Studio                |
| pnpm run db:seed      | Generate development sample data   |
| pnpm run db:seed:demo | Generate local demo login accounts |

## Testing

Run the following checks before submitting major changes:

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

The repository includes automated tests for authentication, profiles, onboarding, directory access, avatar storage, migrations, and application components.

Additional import verification scripts are located in:

```text
server/db/import/
```

The semester import engine has also been tested using official source report formats and fictional demonstration files.

### Current Testing Status

At the December 2026 development checkpoint:

- The production build completed successfully on Windows.
- The semester import engine passed its dedicated verification checks.
- Administrator management and project editing were manually tested.
- Repeated semester imports were tested for duplicate prevention.
- The existing automated test suite reported 244 passing tests and 64 failing tests, with two unhandled errors.

Some existing tests reference previous application workflows and data models. However, potential regressions involving profile updates, authentication, and directory privacy still require investigation.

The application should not be considered fully production-ready until the remaining testing and security checks are completed.

## Production Build

Create a production build:

```bash
pnpm build
```

Preview the generated server:

```bash
node .output/server/index.mjs
```

Production deployments require correctly configured runtime environment variables and persistent database and upload storage.

Production builds should be generated on the target deployment platform because native dependencies may be operating-system and architecture-specific.

A Nitro module resolution workaround is included in `nuxt.config.ts` to address the shared profile module bundling issue encountered during development.

Do not remove this workaround without verifying production builds.

## Security and Data Handling

- Never commit `.env` files containing credentials.
- Never commit official student reports or confidential project data.
- Never commit local databases or database backups.
- Keep uploaded user files outside publicly accessible directories.
- Restrict database and administrator tools to authorized personnel.
- Disable demo authentication in production.
- Use secure authentication secrets and HTTPS in production.
- Back up the database before production migrations.
- Review imported data before confirming imports.
- Use only institution-approved services for processing EPICS information.

The `import-data/` directory is intended for local import files and is excluded from Git.

Directory publication, profile visibility, and authorization behavior require final security verification before deployment.

## Git Workflow

The repository uses separate branches for development and stable releases.

- `main`: Stable release branch.
- `dev`: Integration and development branch.
- `feature/*`: Feature development branches.
- `fix/*`: Bug fixes and testing improvements.

Create changes on an appropriate feature or fix branch.

Submit pull requests into `dev` for review and integration. Merge `dev` into `main` only after completing release verification.

Do not commit credentials, local databases, generated build files, or confidential source reports.

## Additional Documentation

- [Technical Handoff](HANDOFF.md)
- [Administrator Guide](docs/admin-guide.md)
- [Project Extraction Instructions](docs/import/SKILL.md)
- [Testing Guide](docs/testing.md)
- [Better Auth Guide](docs/better_auth.md)
- [File Upload and Storage Guide](docs/file_upload_and_serve.md)
- [Nuxt and Drizzle Research](docs/nuxt-drizzle-research.md)
- [MCP Guide](docs/mcp.md)

Some earlier topic guides describe historical implementation decisions and may require updates to reflect the current application.

## Deployment and GitHub Actions

The existing deployment workflow uses AWS-related configuration.

Authorized deployment maintainers should review:

- AWS ECR repository configuration.
- IAM role and GitHub Actions OIDC permissions.
- `ACTIONS_ROLE_ARN` repository secret.
- `REPOSITORY` repository variable.
- AWS region.
- Persistent database and upload storage.
- Production environment variables.

Deployment configuration must be verified with the EPICS project stakeholders before releasing the application.

## License

MIT

## Project

University of Texas at Dallas

Engineering Projects in Community Service (EPICS)

Alumni Tracker
