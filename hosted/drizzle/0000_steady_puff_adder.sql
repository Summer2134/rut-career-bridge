CREATE TABLE `applications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`job` integer NOT NULL,
	`student` integer NOT NULL,
	`text` text NOT NULL,
	`email` text NOT NULL,
	FOREIGN KEY (`job`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_application` ON `applications` (`job`,`student`);--> statement-breakpoint
CREATE TABLE `posts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`owner` integer NOT NULL,
	`student` integer,
	`title` text,
	`salary` text,
	`city` text,
	`type` text,
	`format` text,
	`exp` text,
	`text` text NOT NULL,
	`status` text NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`identity` text NOT NULL,
	`role` text NOT NULL,
	`name` text NOT NULL,
	`info` text NOT NULL,
	`status` text NOT NULL,
	`file` integer DEFAULT 0
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_identity_unique` ON `users` (`identity`);