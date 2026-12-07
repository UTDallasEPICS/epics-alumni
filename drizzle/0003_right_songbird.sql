CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`authorId` text NOT NULL,
	`caption` text NOT NULL,
	`imageBase64` text NOT NULL,
	`imageMime` text NOT NULL,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`authorId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `posts_createdAt_idx` ON `posts` (`createdAt`);