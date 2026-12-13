CREATE TABLE `mentor_person` (
	`id` text PRIMARY KEY NOT NULL,
	`firstName` text NOT NULL,
	`lastName` text NOT NULL,
	`email` text,
	`claimedUserId` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`claimedUserId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint

CREATE UNIQUE INDEX `mentor_person_email_unique`
ON `mentor_person` (`email`);
--> statement-breakpoint

CREATE UNIQUE INDEX `mentor_person_claimedUserId_unique`
ON `mentor_person` (`claimedUserId`);
--> statement-breakpoint

CREATE INDEX `mentorPerson_claimedUserId_idx`
ON `mentor_person` (`claimedUserId`);
--> statement-breakpoint

CREATE INDEX `mentorPerson_email_idx`
ON `mentor_person` (`email`);
--> statement-breakpoint

/*
 * Convert every existing mentor account into a mentor_person row.
 *
 * Old model:
 *   project_mentor_assignment.mentorUserId -> user.id
 *
 * New model:
 *   project_mentor_assignment.mentorPersonId -> mentor_person.id
 *   mentor_person.claimedUserId -> user.id
 *
 * We use deterministic IDs so the assignments below can reference
 * the matching mentor identity.
 */
INSERT INTO `mentor_person` (
	`id`,
	`firstName`,
	`lastName`,
	`email`,
	`claimedUserId`,
	`createdAt`,
	`updatedAt`
)
SELECT DISTINCT
	'migrated-mentor-' || `user`.`id`,

	CASE
		WHEN instr(trim(`user`.`name`), ' ') > 0
			THEN substr(
				trim(`user`.`name`),
				1,
				instr(trim(`user`.`name`), ' ') - 1
			)
		ELSE trim(`user`.`name`)
	END,

	CASE
		WHEN instr(trim(`user`.`name`), ' ') > 0
			THEN substr(
				trim(`user`.`name`),
				instr(trim(`user`.`name`), ' ') + 1
			)
		ELSE ''
	END,

	`user`.`email`,

	`user`.`id`,

	CAST(strftime('%s', 'now') AS integer),

	CAST(strftime('%s', 'now') AS integer)

FROM `project_mentor_assignment`

INNER JOIN `user`
	ON `user`.`id`
		= `project_mentor_assignment`.`mentorUserId`;
--> statement-breakpoint

PRAGMA foreign_keys=OFF;
--> statement-breakpoint

CREATE TABLE `__new_project_mentor_assignment` (
	`id` text PRIMARY KEY NOT NULL,
	`mentorPersonId` text NOT NULL,
	`projectSemesterId` text NOT NULL,
	`assignedByUserId` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`mentorPersonId`) REFERENCES `mentor_person`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`projectSemesterId`) REFERENCES `project_semester`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignedByUserId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint

/*
 * Preserve every existing mentor assignment.
 *
 * The old mentorUserId is converted into the deterministic
 * mentor_person ID created above.
 */
INSERT INTO `__new_project_mentor_assignment` (
	`id`,
	`mentorPersonId`,
	`projectSemesterId`,
	`assignedByUserId`,
	`createdAt`,
	`updatedAt`
)
SELECT
	`id`,
	'migrated-mentor-' || `mentorUserId`,
	`projectSemesterId`,
	`assignedByUserId`,
	`createdAt`,
	`updatedAt`
FROM `project_mentor_assignment`;
--> statement-breakpoint

DROP TABLE `project_mentor_assignment`;
--> statement-breakpoint

ALTER TABLE `__new_project_mentor_assignment`
RENAME TO `project_mentor_assignment`;
--> statement-breakpoint

PRAGMA foreign_keys=ON;
--> statement-breakpoint

CREATE INDEX `projectMentorAssignment_mentorPerson_idx`
ON `project_mentor_assignment` (`mentorPersonId`);
--> statement-breakpoint

CREATE INDEX `projectMentorAssignment_projectSemester_idx`
ON `project_mentor_assignment` (`projectSemesterId`);
--> statement-breakpoint

CREATE INDEX `projectMentorAssignment_assignedByUser_idx`
ON `project_mentor_assignment` (`assignedByUserId`);
--> statement-breakpoint

CREATE UNIQUE INDEX `projectMentorAssignment_mentor_projectSemester_unique`
ON `project_mentor_assignment` (`mentorPersonId`,`projectSemesterId`);