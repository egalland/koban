CREATE TABLE `scores` (
	`owner` text PRIMARY KEY NOT NULL,
	`played` integer DEFAULT 0 NOT NULL,
	`wins` integer DEFAULT 0 NOT NULL,
	`total` integer DEFAULT 0 NOT NULL,
	`best` integer DEFAULT 0 NOT NULL,
	`alias` text
);
--> statement-breakpoint
CREATE INDEX `score_rank` ON `scores` (`wins`,`total`);