CREATE TABLE `sessions` (
	`token` text PRIMARY KEY NOT NULL,
	`uid` integer NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`uid`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `throttle` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `users` ADD `login` text;--> statement-breakpoint
ALTER TABLE `users` ADD `salt` text;--> statement-breakpoint
ALTER TABLE `users` ADD `verifier` text;--> statement-breakpoint
CREATE UNIQUE INDEX `login_unique` ON `users` (`login`);