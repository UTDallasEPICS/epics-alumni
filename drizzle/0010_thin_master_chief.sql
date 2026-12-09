CREATE TABLE `project_mentor_assignment` (
	`id` text PRIMARY KEY NOT NULL,
	`mentorUserId` text NOT NULL,
	`projectSemesterId` text NOT NULL,
	`assignedByUserId` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`mentorUserId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`projectSemesterId`) REFERENCES `project_semester`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignedByUserId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `projectMentorAssignment_mentorUser_idx` ON `project_mentor_assignment` (`mentorUserId`);--> statement-breakpoint
CREATE INDEX `projectMentorAssignment_projectSemester_idx` ON `project_mentor_assignment` (`projectSemesterId`);--> statement-breakpoint
CREATE INDEX `projectMentorAssignment_assignedByUser_idx` ON `project_mentor_assignment` (`assignedByUserId`);--> statement-breakpoint
CREATE UNIQUE INDEX `projectMentorAssignment_user_projectSemester_unique` ON `project_mentor_assignment` (`mentorUserId`,`projectSemesterId`);--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `originalImage`;