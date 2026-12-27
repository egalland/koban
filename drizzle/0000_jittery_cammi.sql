CREATE TABLE `presence` (
	`room` text NOT NULL,
	`player` text NOT NULL,
	`point` text,
	`seen` integer NOT NULL,
	PRIMARY KEY(`room`, `player`),
	FOREIGN KEY (`room`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`state` text NOT NULL,
	`version` integer NOT NULL,
	`updated` integer NOT NULL,
	`listed` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rooms_code_unique` ON `rooms` (`code`);--> statement-breakpoint
CREATE INDEX `room_activity` ON `rooms` (`listed`,`updated`);