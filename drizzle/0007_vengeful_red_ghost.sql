ALTER TABLE `pending_signup_verification` RENAME COLUMN "verificationToken" TO "verificationTokenHash";--> statement-breakpoint
DROP INDEX `pending_signup_verification_verificationToken_unique`;--> statement-breakpoint
CREATE UNIQUE INDEX `pending_signup_verification_verificationTokenHash_unique` ON `pending_signup_verification` (`verificationTokenHash`);