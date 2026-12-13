CREATE TABLE `announcement_subscription` (
	`userId` text PRIMARY KEY NOT NULL,
	`subscribed` integer DEFAULT true NOT NULL,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `notification` (
	`id` text PRIMARY KEY NOT NULL,
	`recipientUserId` text NOT NULL,
	`announcementId` text NOT NULL,
	`seenAt` integer,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`recipientUserId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`announcementId`) REFERENCES `announcements`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `notification_recipientUser_idx` ON `notification` (`recipientUserId`);--> statement-breakpoint
CREATE INDEX `notification_announcement_idx` ON `notification` (`announcementId`);--> statement-breakpoint
CREATE UNIQUE INDEX `notification_recipient_announcement_unique` ON `notification` (`recipientUserId`,`announcementId`);