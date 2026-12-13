# EPICS Alumni Tracker — Administrator Guide

University of Texas at Dallas  
Engineering Projects in Community Service (EPICS)

## 1. Introduction

This guide explains how authorized EPICS administrators can manage the Alumni Tracker application.

Administrator functionality includes:

- Importing official semester data.
- Reviewing project and student information.
- Creating new projects.
- Adding semesters to existing projects.
- Editing project information.
- Managing student and mentor assignments.
- Managing administrator permissions.

Most administrative operations can be completed directly through the application without modifying the database or source code.

## 2. Accessing the Administrator Dashboard

### Signing In

1. Open the EPICS Alumni Tracker.
2. Enter your registered email address.
3. Request a verification code.
4. Enter the verification code received by email.
5. Complete the sign-in process.

If your account has administrator permissions, an Admin navigation item will appear in the navigation bar.

Select Admin to open the administrator dashboard.

The dashboard contains two main sections:

- Semester Import
- Manage Administrators

Project management tools are available directly on the Projects page.

### Administrator Access

Administrator permissions must be granted by an authorized administrator or technical maintainer.

Creating an account does not automatically grant administrator permissions.

If the Admin navigation item is unavailable, contact an existing administrator.

## 3. Semester Data Import

The semester import system allows EPICS administrators to update project, student, and mentor information without manually entering every record.

This process is intended to be completed whenever official semester information becomes available.

### Overview

The complete workflow is:

1. Obtain the official EPICS reports.
2. Download the project extraction instructions.
3. Convert the project PDF into the standardized spreadsheet format.
4. Review the extracted information.
5. Upload the standardized project spreadsheet and original student report.
6. Preview the import.
7. Resolve errors and review warnings.
8. Confirm the import.
9. Verify the imported records.

## 4. Obtaining the Required Reports

Two reports are required from EduSourced or the authorized EPICS data source.

### Report 1: Project Profile Export

The Project Profile Export contains project information, including:

- Project names.
- Partner organizations.
- Academic semesters.
- Project status.
- Project descriptions.
- Semester goals.
- Disciplines.
- Skills.
- Assigned mentors.
- Assigned students.

This report is provided as a PDF.

An example filename is:

    Projects_Profile_Export_20261120.pdf

### Report 2: Students Report

The Students Report contains official student roster information and project associations.

An example filename is:

    Students_Report_20261120.xlsx

The Students Report may contain confidential participant information.

Keep the original report unchanged whenever possible.

Do not upload this report to an external AI service.

### Obtaining Access

Administrators must have appropriate permission to access official EPICS reports.

The exact export navigation may change depending on the EduSourced interface and account permissions.

Contact the EPICS program coordinator if the required reports are unavailable.

## 5. Preparing the Project Spreadsheet

The application does not directly import the original Project Profile Export PDF.

The PDF must first be converted into a standardized spreadsheet.

### Step 1: Download the Extraction Instructions

1. Open the Alumni Tracker.
2. Navigate to Admin.
3. Select Semester Import.
4. Locate the project extraction instructions.
5. Download the SKILL.md file.

This file defines the required spreadsheet structure, extraction rules, and verification requirements.

Always use the latest version of the instructions available in the application.

### Step 2: Open an Approved AI Environment

Use an institution-approved AI service that supports reading documents and generating spreadsheet files.

Only submit information that EPICS has authorized for processing by that service.

Attach the following two files:

- SKILL.md
- The official Project Profile Export PDF

Do not attach the Students Report.

### Step 3: Submit the Extraction Prompt

Copy and paste the following prompt:

> Read the attached SKILL.md and follow its instructions to process the attached EPICS Project Profile Export PDF.
>
> Generate the standardized projects.xlsx, projects.csv, and extraction-review.md files using the exact required columns and formatting rules.
>
> Verify all extracted information against the original PDF. Do not invent missing information or omit any project records.

The administrator dashboard also provides the extraction prompt for convenient copying.

### Step 4: Download the Generated Files

The expected output files are:

| File                 | Purpose                                  |
| -------------------- | ---------------------------------------- |
| projects.xlsx        | Standardized Excel project spreadsheet   |
| projects.csv         | Alternative CSV project spreadsheet      |
| extraction-review.md | Extraction verification and review notes |

Only one of the two project spreadsheets is required for the import.

Both formats contain the same standardized project information.

### Step 5: Review the Extracted Information

Before importing, compare the generated spreadsheet against the original PDF.

Verify:

- The number of projects.
- Project names.
- Partner organizations.
- Academic terms and years.
- Project statuses.
- Project descriptions.
- Semester goals.
- Skills and disciplines.
- Mentor names.
- Student assignments.

Review the extraction-review.md file for missing information, inconsistencies, and other reported issues.

AI-generated information must not be assumed to be accurate without human verification.

Do not invent missing information to make the spreadsheet appear complete.

## 6. Standardized Project Spreadsheet Format

The project spreadsheet must contain the following columns:

| Column              | Description                                 |
| ------------------- | ------------------------------------------- |
| source_project_name | Original project heading                    |
| source_project_id   | External project identifier, when available |
| source_url          | Original source URL, when available         |
| project_title       | Project title                               |
| organization        | Partner organization                        |
| term                | Academic term                               |
| year                | Academic year                               |
| project_type        | Project status or type                      |
| disciplines         | Associated disciplines                      |
| description         | Project description                         |
| semester_goals      | Semester-specific goals                     |
| skills              | Associated skills                           |
| mentors             | Assigned mentors                            |
| students            | Assigned students                           |
| source_pages        | Original PDF page references                |

Do not rename, remove, or rearrange required information unless the extraction instructions explicitly permit it.

List fields must follow the formatting requirements defined in SKILL.md.

If the spreadsheet is manually corrected, preserve the standardized format.

## 7. Previewing a Semester Import

After preparing the project spreadsheet:

1. Sign in as an administrator.
2. Open the Admin dashboard.
3. Select Semester Import.
4. Select the standardized project spreadsheet.
5. Select the original Students Report.
6. Start the import preview.

The application supports CSV and XLSX spreadsheet formats.

The preview processes the files and prepares validation and matching results without importing the records into the database.

### Understanding the Preview

Depending on the uploaded reports, the preview may display:

- Number of projects.
- Number of students.
- Matched student assignments.
- Mentor assignments.
- Skipped records.
- Validation errors.
- Validation warnings.

Review these results before continuing.

### Errors

Errors identify problems that prevent a valid import.

Examples may include:

- Missing required spreadsheet columns.
- Invalid project information.
- Conflicting student identities.
- Duplicate or conflicting source information.
- Unsupported spreadsheet formatting.

Correct the underlying information and generate a new preview.

Do not attempt to bypass validation errors.

### Warnings

Warnings identify information that requires administrator attention but may not prevent an import.

Examples may include:

- Historical project assignments outside the selected import scope.
- Missing optional project information.
- Unrecognized student project references.
- Missing external project identifiers.
- Missing skills information.

Warnings do not automatically mean that the entire report is invalid.

However, every warning should be reviewed before confirmation.

### Skipped Records

Some records may be skipped because they belong to a different semester or cannot be associated with projects included in the current import.

Review skipped records to determine whether a separate historical import or manual correction is needed.

Do not assume that skipped information has been imported.

## 8. Confirming the Import

After reviewing the preview:

1. Confirm that the selected reports are correct.
2. Resolve all blocking validation errors.
3. Review the warnings.
4. Acknowledge warnings where required.
5. Select Confirm Import.
6. Review the import results.

The application validates the uploaded files again before executing database changes.

The import operation uses a database transaction to reduce the risk of partially imported data when an error occurs.

### Import Results

The results may include information about:

- Newly created records.
- Updated existing records.
- Unchanged records.
- Skipped records.
- Import warnings or errors.

Review the results and verify that they are consistent with the source reports.

### Repeated Imports

The import system is designed to recognize previously imported records.

Importing the same unchanged reports again should not create unnecessary duplicate records.

Existing registered student account associations should be preserved.

Nevertheless, repeated imports should not be used as a substitute for reviewing data.

Corrected reports may update existing records or conflict with manually edited information.

## 9. Verifying Imported Information

After completing an import:

1. Open the Projects page.
2. Select the relevant academic semester.
3. Locate the imported projects.
4. Open individual project details.
5. Review the project descriptions, goals, and skills.
6. Verify assigned students.
7. Verify assigned mentors.
8. Confirm that historical project information remains available.

It is recommended to compare several imported projects against the original official reports.

If significant discrepancies are found, stop further imports and contact a technical maintainer.

## 10. Fictional Example Import Files

The administrator dashboard includes downloadable fictional example files.

These are provided to help administrators learn the semester import process without handling confidential EPICS information.

The examples include:

- Sample Project Profile PDF.
- Sample Students Report in Excel format.
- Sample Students Report in CSV format.
- Standardized project Excel spreadsheet.
- Standardized project CSV spreadsheet.
- Sample extraction review.

The example files are also stored in:

    public/downloads/examples/

The sample Project Profile PDF is an illustrative example, not an official EduSourced export.

### Practicing the Import Workflow

Use an isolated development or demonstration environment.

1. Download the fictional example files.
2. Review the sample PDF and standardized spreadsheets.
3. Upload the sample project spreadsheet.
4. Upload the sample Students Report.
5. Preview the import.
6. Review the warnings.
7. Confirm the import.
8. Open the Projects page.
9. Review the imported projects.

The example dataset contains:

| Record              | Count |
| ------------------- | ----: |
| Projects            |     2 |
| Project semesters   |     2 |
| Students            |     3 |
| Student assignments |     4 |
| Mentors             |     1 |
| Mentor assignments  |     2 |

The example import creates 14 records when imported into an appropriate database without those records already present.

Re-importing the unchanged examples should not create additional duplicates.

Do not import fictional examples into the official production database.

## 11. Managing Administrators

Existing administrators can manage administrator permissions from the dashboard.

### Viewing Accounts

1. Open Admin.
2. Select Manage Administrators.
3. Locate the relevant registered account.

The administrator management interface displays account information and current authorization roles.

### Granting Administrator Permissions

1. Locate the intended account.
2. Verify the account owner's identity.
3. Confirm that the person is authorized to administer EPICS data.
4. Select the available promotion action.
5. Review and confirm the change.

The account must satisfy the application's administrator eligibility requirements, including email verification.

After promotion, the user should be able to access administrator functionality.

The user may need to refresh the application or sign in again.

### Revoking Administrator Permissions

1. Locate the administrator account.
2. Select the available revocation action.
3. Review and confirm the change.
4. Verify that the account now has regular user permissions.

Revoking administrator permissions should not delete the person's account or professional profile.

### Administrator Safeguards

The application includes safeguards intended to prevent:

- Promoting unverified accounts.
- Unauthorized administrator modifications.
- Certain changes to reserved demonstration accounts.
- Administrators modifying their own authorization through the dashboard.
- Accidental loss of all administrator access.

Only grant administrator permissions to individuals authorized by the EPICS program.

Periodically review administrator accounts, particularly when development teams or program personnel change.

## 12. Managing Projects

Administrators can manage project information directly from the Projects page.

Regular users can browse projects but cannot use administrator project editing tools.

### Project and Semester Information

The application distinguishes between:

- The project itself.
- Individual academic semesters associated with that project.

For example:

    Accessible Transit Planner
        Fall 2026
        Spring 2027
        Fall 2027

Each semester can have different descriptions, goals, skills, students, mentors, and statuses.

This structure allows continuing projects to retain their historical information.

## 13. Creating a New Project

To create a project that does not already exist:

1. Open the Projects page.
2. Select Create Project.
3. Enter the project title.
4. Enter the partner organization.
5. Enter the project category.
6. Select the academic term and year.
7. Select the project status.
8. Enter the project description.
9. Add semester goals.
10. Add relevant skills.
11. Select existing student and mentor records where appropriate.
12. Review the information.
13. Complete any required confirmation.
14. Save the project.

After saving, locate the new project in the appropriate academic semester.

### Avoiding Duplicate Projects

Before creating a new project, search the existing project directory.

If the project already exists and is continuing into another semester, use Add Semester instead.

Do not create a duplicate canonical project simply because its participant list has changed.

## 14. Adding a Semester to an Existing Project

For an existing project continuing into another academic semester:

1. Open the Projects page.
2. Locate the existing project.
3. Open its project details.
4. Select Add Semester.
5. Choose the new academic term and year.
6. Set the project status.
7. Enter the new semester description.
8. Enter the new semester goals.
9. Add the relevant skills.
10. Select the students and mentors for the new semester.
11. Review and save the information.

The previous semester remains part of the project's history.

Participant assignments for the new semester are maintained separately.

Always verify the participant list rather than assuming that previous semester assignments should carry forward.

## 15. Editing an Existing Project

To correct existing project information:

1. Open the Projects page.
2. Locate the project and relevant semester.
3. Open the project details.
4. Select Edit Project.
5. Update the necessary information.
6. Review the changes.
7. Complete any required confirmation.
8. Save the project.

Administrators can update information such as:

- Project title.
- Partner organization.
- Project category.
- Project status.
- Description.
- Semester goals.
- Skills.
- Assigned students.
- Assigned mentors.

### Important Distinction

Project title, organization, and category may belong to the shared canonical project record.

Changing those values may affect how the project appears across multiple semesters.

Descriptions, goals, skills, status, and participant assignments are maintained as semester-specific information.

Review the selected semester before saving changes.

## 16. Managing Student and Mentor Assignments

The project editor allows administrators to search for and select existing participant records.

### Adding a Participant

1. Open the relevant project semester.
2. Select Edit Project.
3. Locate the student or mentor selection area.
4. Search for the appropriate person.
5. Select the correct record.
6. Review the updated assignments.
7. Save the changes.

### Removing a Participant

1. Open the relevant project semester.
2. Select Edit Project.
3. Locate the assigned participant.
4. Remove or deselect the assignment.
5. Review and save the changes.

Removing a project assignment is not the same as deleting the person's account or roster identity.

### Participant Identity

When multiple participants have similar names, verify their identities before assigning them.

The current import system uses official student identifiers and normalized mentor name matching.

Mentor records with identical names may require technical review.

## 17. Project Statuses

Project statuses help users understand the stage of a project within a particular academic semester.

| Status             | Meaning                                                |
| ------------------ | ------------------------------------------------------ |
| New Project        | A project beginning during the selected semester       |
| Continuing Project | A project continuing from previous semesters           |
| Cancelled          | A project that was cancelled for the selected semester |

The application uses different visual badge colors:

- Green: New Project.
- Blue: Continuing Project.
- Red: Cancelled.

Use the appropriate status based on official EPICS information.

## 18. Correcting Imported Information

Administrators may discover incorrect information after an import.

Small corrections can be made using the project editor when the correct information is known.

For larger data issues:

1. Identify the affected records.
2. Review the original source reports.
3. Determine whether the problem originated from the source report, extraction process, or import matching.
4. Correct the standardized spreadsheet if appropriate.
5. Generate a new import preview.
6. Review the results carefully before executing another import.

Manual changes may conflict with or be updated by later official imports.

Renaming imported projects may also require technical reconciliation.

Do not perform a corrective import without reviewing its potential effect on existing records.

## 19. Recommended Semester Maintenance Schedule

### Beginning of the Semester

- Obtain the current official project reports.
- Import new and continuing projects.
- Review student and mentor assignments.
- Verify semester information.
- Review administrator access.

### During the Semester

- Correct project information as necessary.
- Update participant assignments.
- Review administrator permissions when personnel change.
- Investigate reported data inconsistencies.

### End of the Semester

- Review project and participant information.
- Preserve historical project records.
- Coordinate database backups with technical maintainers.
- Document unresolved data issues.
- Prepare for the next semester's import.
- Review administrator access for departing team members.

## 20. Data Privacy and Security

The Alumni Tracker contains information relating to students, alumni, mentors, sponsors, and other members of the EPICS community.

Administrators must handle this information responsibly.

### Required Practices

- Use official reports obtained through authorized channels.
- Do not share confidential student reports publicly.
- Do not upload official student reports to external AI services.
- Use only institution-approved AI services for authorized project extraction.
- Do not publish verification codes received by email.
- Do not share administrator accounts.
- Do not grant unnecessary administrator privileges.
- Do not distribute database files or backups.
- Do not use fictional demo accounts in production.
- Report suspected unauthorized access to the appropriate EPICS personnel.

Follow university requirements for data retention, storage, and disposal.

## 21. Troubleshooting

### The Admin Navigation Item Is Missing

Possible causes:

- The account does not have administrator permissions.
- Administrator permissions were recently changed.
- The authenticated session has not refreshed.

Refresh the application or sign out and sign in again.

If the problem continues, contact an existing administrator.

### Verification Email Is Not Received

- Confirm that the registered email address is correct.
- Check spam and junk folders.
- Retry the verification request when appropriate.
- Contact a technical maintainer if email delivery continues to fail.

### The Project PDF Cannot Be Uploaded

The original Project Profile Export PDF must first be converted into the standardized project spreadsheet format.

Use the extraction instructions provided in the Admin dashboard.

### The Spreadsheet Is Rejected

- Confirm that the file is CSV or XLSX.
- Confirm that it contains the expected columns.
- Confirm that list fields follow SKILL.md.
- Review the reported validation errors.
- Check whether the report format has changed.

### Students Are Not Matched to Projects

- Verify that both reports correspond to the intended semester.
- Verify the original project names.
- Review unmatched or skipped assignments.
- Confirm that the student report has not been modified incorrectly.

Contact a technical maintainer if the issue cannot be resolved through source verification.

### Imported Projects Are Not Visible

- Open the Projects page.
- Check the selected semester.
- Clear unnecessary search filters.
- Refresh the application.
- Review the import result to confirm successful execution.

### An Existing Project Cannot Be Imported Again

Review whether canonical project information was manually renamed or changed after the original import.

A source identifier or naming conflict may require technical reconciliation.

Do not create a duplicate project to bypass the conflict.

### A Project Already Exists

Use Add Semester if the existing project is continuing into another academic term.

Use Edit Project if only existing information needs correction.

### A Participant Cannot Be Found

The student's or mentor's underlying identity may not yet exist in the database.

Review the official source reports and previous imports.

Contact a technical maintainer if the required identity is missing or ambiguous.

## 22. Local Demonstration Environment

The technical development team has provided fictional demonstration accounts for local testing.

| Account       | Email               | Local Verification Code |
| ------------- | ------------------- | ----------------------- |
| Student       | student@example.com | 000000                  |
| Sponsor       | sponsor@example.com | 000000                  |
| Administrator | admin@example.com   | 111111                  |

These accounts require explicit development configuration.

They are not production credentials and must never be enabled on an official deployment.

Technical maintainers should follow the README instructions to initialize an isolated demonstration environment.

## 23. Known Limitations

The current implementation includes the following limitations:

- Project PDF extraction requires an external approved extraction process.
- Extracted information requires human verification.
- Historical assignments outside an import's scope may require separate processing.
- Mentor name matching may require manual reconciliation.
- Manual project corrections may conflict with future imports.
- Persistent administrator audit history is not yet available.
- Persistent import history and advanced reconciliation tools remain future work.
- Complete automated regression and production security testing are still pending.

The application is currently at a development integration checkpoint.

Official production usage should begin only after the remaining privacy, authorization, regression testing, and deployment requirements have been addressed.

## 24. Technical Support

Contact the EPICS development team or designated technical maintainer for assistance with:

- Initial administrator account setup.
- Database backups and restoration.
- Failed or conflicting imports.
- Duplicate participant identities.
- Missing participant records.
- Authentication and email delivery problems.
- Unexpected application errors.
- Security or privacy concerns.

When reporting a problem, provide:

- A description of the operation.
- The expected result.
- The actual result.
- Relevant error messages.
- The affected semester.
- Screenshots where appropriate.

Remove confidential student information and authentication credentials before sharing screenshots or error reports.

## 25. Additional Documentation

- [Application Setup Guide](../README.md)
- [Technical Handoff](../HANDOFF.md)
- [Project Extraction Instructions](import/SKILL.md)
- [Fictional Import Examples](../public/downloads/examples/README.md)

---

University of Texas at Dallas

Engineering Projects in Community Service (EPICS)

Alumni Tracker — Administrator Guide
