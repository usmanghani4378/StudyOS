CREATE TABLE `app_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_study_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`subject_id` text,
	`topic_id` text,
	`task_id` text,
	`status` text DEFAULT 'active' NOT NULL,
	`objective` text,
	`planned_minutes` integer,
	`scheduled_at` integer,
	`started_at` integer,
	`ended_at` integer,
	`paused_ms` integer DEFAULT 0 NOT NULL,
	`last_paused_at` integer,
	`note` text,
	`notes` text,
	`understanding` integer,
	`confidence` integer,
	`difficulty` text,
	`needs_revision` integer,
	`mistake` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE set null
);--> statement-breakpoint
INSERT INTO `__new_study_sessions` (`id`, `subject_id`, `topic_id`, `task_id`, `started_at`, `ended_at`, `planned_minutes`, `note`, `created_at`) SELECT `id`, `subject_id`, `topic_id`, `task_id`, `started_at`, `ended_at`, `planned_minutes`, `note`, `created_at` FROM `study_sessions`;--> statement-breakpoint
DROP TABLE `study_sessions`;--> statement-breakpoint
ALTER TABLE `__new_study_sessions` RENAME TO `study_sessions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
UPDATE `study_sessions` SET `status` = 'completed' WHERE `ended_at` IS NOT NULL AND `started_at` IS NOT NULL;--> statement-breakpoint
CREATE INDEX `study_sessions_status_idx` ON `study_sessions` (`status`);--> statement-breakpoint
CREATE INDEX `study_sessions_scheduled_idx` ON `study_sessions` (`scheduled_at`);--> statement-breakpoint
CREATE INDEX `study_sessions_started_idx` ON `study_sessions` (`started_at`);--> statement-breakpoint
CREATE INDEX `study_sessions_subject_idx` ON `study_sessions` (`subject_id`);
