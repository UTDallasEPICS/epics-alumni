CREATE TABLE `epics_roster_person` (
  `id` text PRIMARY KEY NOT NULL,
  `ssoId` text NOT NULL,
  `firstName` text NOT NULL,
  `lastName` text NOT NULL,
  `utdEmail` text NOT NULL,
  `epicsAccountCreatedAt` integer,
  `claimedUserId` text,
  `createdAt` integer NOT NULL,
  `updatedAt` integer NOT NULL,
  FOREIGN KEY (`claimedUserId`)
    REFERENCES `user`(`id`)
    ON UPDATE no action
    ON DELETE set null
);
--> statement-breakpoint

CREATE UNIQUE INDEX `epics_roster_person_ssoId_unique`
  ON `epics_roster_person` (`ssoId`);
--> statement-breakpoint

CREATE UNIQUE INDEX `epics_roster_person_utdEmail_unique`
  ON `epics_roster_person` (`utdEmail`);
--> statement-breakpoint

CREATE UNIQUE INDEX `epics_roster_person_claimedUserId_unique`
  ON `epics_roster_person` (`claimedUserId`);
--> statement-breakpoint

CREATE INDEX `epicsRosterPerson_claimedUserId_idx`
  ON `epics_roster_person` (`claimedUserId`);
--> statement-breakpoint


CREATE TABLE `project_semester` (
  `id` text PRIMARY KEY NOT NULL,
  `projectId` text NOT NULL,
  `term` text NOT NULL,
  `year` integer NOT NULL,
  `status` text NOT NULL,
  `description` text NOT NULL,
  `semesterGoals` text,
  `skills` text,
  `createdAt` integer NOT NULL,
  `updatedAt` integer NOT NULL,
  FOREIGN KEY (`projectId`)
    REFERENCES `project`(`id`)
    ON UPDATE no action
    ON DELETE cascade
);
--> statement-breakpoint

CREATE INDEX `projectSemester_projectId_idx`
  ON `project_semester` (`projectId`);
--> statement-breakpoint

CREATE UNIQUE INDEX `projectSemester_project_term_year_unique`
  ON `project_semester` (`projectId`, `term`, `year`);
--> statement-breakpoint


CREATE TABLE `epics_roster_membership` (
  `id` text PRIMARY KEY NOT NULL,
  `rosterPersonId` text NOT NULL,
  `projectSemesterId` text NOT NULL,
  `createdAt` integer NOT NULL,
  FOREIGN KEY (`rosterPersonId`)
    REFERENCES `epics_roster_person`(`id`)
    ON UPDATE no action
    ON DELETE cascade,
  FOREIGN KEY (`projectSemesterId`)
    REFERENCES `project_semester`(`id`)
    ON UPDATE no action
    ON DELETE cascade
);
--> statement-breakpoint

CREATE INDEX `epicsRosterMembership_person_idx`
  ON `epics_roster_membership` (`rosterPersonId`);
--> statement-breakpoint

CREATE INDEX `epicsRosterMembership_projectSemester_idx`
  ON `epics_roster_membership` (`projectSemesterId`);
--> statement-breakpoint

CREATE UNIQUE INDEX `epicsRosterMembership_person_projectSemester_unique`
  ON `epics_roster_membership` (`rosterPersonId`, `projectSemesterId`);
--> statement-breakpoint


ALTER TABLE `project`
  ADD `organization` text;
--> statement-breakpoint


INSERT INTO `project_semester` (
  `id`,
  `projectId`,
  `term`,
  `year`,
  `status`,
  `description`,
  `createdAt`,
  `updatedAt`
)
SELECT
  `id` || '-semester',
  `id`,
  CASE
    WHEN `semester` LIKE 'Fall %' THEN 'Fall'
    WHEN `semester` LIKE 'Spring %' THEN 'Spring'
    WHEN `semester` LIKE 'Summer %' THEN 'Summer'
    ELSE `semester`
  END,
  CAST(substr(`semester`, -4) AS integer),
  `status`,
  `description`,
  `createdAt`,
  `updatedAt`
FROM `project`;
--> statement-breakpoint


ALTER TABLE `project`
  DROP COLUMN `semester`;
--> statement-breakpoint

ALTER TABLE `project`
  DROP COLUMN `status`;
--> statement-breakpoint

ALTER TABLE `project`
  DROP COLUMN `description`;