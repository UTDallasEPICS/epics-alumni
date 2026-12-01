CREATE TABLE `person` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`profileType` text NOT NULL,
	`graduationYear` integer NOT NULL,
	`description` text NOT NULL,
	`photoUrl` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `person_profileType_idx` ON `person` (`profileType`);