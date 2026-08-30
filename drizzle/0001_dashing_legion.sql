ALTER TABLE `subjects` ADD `position` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `topics` ADD `kind` text DEFAULT 'topic' NOT NULL;--> statement-breakpoint
ALTER TABLE `topics` ADD `status` text DEFAULT 'not_started' NOT NULL;--> statement-breakpoint
ALTER TABLE `topics` ADD `notes` text;