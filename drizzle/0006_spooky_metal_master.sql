CREATE TABLE `pending_signup_verification` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`otpHash` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`expiresAt` integer NOT NULL,
	`verifiedAt` integer,
	`verificationToken` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pending_signup_verification_email_unique` ON `pending_signup_verification` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `pending_signup_verification_verificationToken_unique` ON `pending_signup_verification` (`verificationToken`);