CREATE TABLE `admin_audit` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`actor_user_id` text,
	`actor_email` text,
	`action` text NOT NULL,
	`target_type` text,
	`target_id` text,
	`detail` text,
	`tenant_id` integer,
	`prev_hash` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `admin_audit_created_at_idx` ON `admin_audit` (`created_at`);--> statement-breakpoint
CREATE INDEX `admin_audit_action_idx` ON `admin_audit` (`action`);--> statement-breakpoint
CREATE INDEX `admin_audit_actor_idx` ON `admin_audit` (`actor_user_id`);--> statement-breakpoint
CREATE INDEX `admin_audit_tenant_created_idx` ON `admin_audit` (`tenant_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `admin_audit_dedupe_idx` ON `admin_audit` (`actor_user_id`,`action`,`target_type`,`target_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `document_collections` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`owner_plugin_id` text DEFAULT '' NOT NULL,
	`schema_json` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_collections_name_idx` ON `document_collections` (`name`);--> statement-breakpoint
CREATE TABLE `document_records` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`collection_id` integer NOT NULL,
	`data` text NOT NULL,
	`schema_version` integer DEFAULT 1 NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`owner_id` text DEFAULT '' NOT NULL,
	`tenant_id` integer,
	`idempotency_key` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`collection_id`) REFERENCES `document_collections`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tenant_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `document_records_collection_idx` ON `document_records` (`collection_id`);--> statement-breakpoint
CREATE INDEX `document_records_collection_owner_idx` ON `document_records` (`collection_id`,`owner_id`);--> statement-breakpoint
CREATE INDEX `document_records_collection_tenant_idx` ON `document_records` (`collection_id`,`tenant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `document_records_idempotency_idx` ON `document_records` (`collection_id`,`idempotency_key`);--> statement-breakpoint
CREATE TABLE `font_families` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`provider_id` integer NOT NULL,
	`family` text NOT NULL,
	`weights` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`meta` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`provider_id`) REFERENCES `font_providers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `font_families_provider_family_idx` ON `font_families` (`provider_id`,`family`);--> statement-breakpoint
CREATE TABLE `font_providers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`config` text,
	`enabled` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer
);
--> statement-breakpoint
CREATE TABLE `group_members` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`group_id` integer NOT NULL,
	`member_kind` text NOT NULL,
	`member_id` text NOT NULL,
	`role` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`group_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `group_members_group_member_idx` ON `group_members` (`group_id`,`member_kind`,`member_id`);--> statement-breakpoint
CREATE TABLE `groups` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`kind` text NOT NULL,
	`meta` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`zk` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `groups_slug_unique` ON `groups` (`slug`);--> statement-breakpoint
CREATE TABLE `i18n_crdt_updates` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`namespace` text NOT NULL,
	`key` text NOT NULL,
	`locale` text NOT NULL,
	`scope` text NOT NULL,
	`scope_id` text DEFAULT '' NOT NULL,
	`update` blob NOT NULL,
	`actor_id` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `i18n_crdt_msg_idx` ON `i18n_crdt_updates` (`namespace`,`key`,`locale`,`scope`,`scope_id`);--> statement-breakpoint
CREATE TABLE `i18n_locales` (
	`code` text PRIMARY KEY NOT NULL,
	`endonym` text NOT NULL,
	`fallbacks` text NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `i18n_messages` (
	`namespace` text NOT NULL,
	`key` text NOT NULL,
	`locale` text NOT NULL,
	`scope` text NOT NULL,
	`scope_id` text DEFAULT '' NOT NULL,
	`kind` text DEFAULT 'text' NOT NULL,
	`value` text NOT NULL,
	`draft_value` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`params` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`namespace`, `key`, `locale`, `scope`, `scope_id`)
);
--> statement-breakpoint
CREATE INDEX `i18n_messages_ns_locale_idx` ON `i18n_messages` (`namespace`,`locale`);--> statement-breakpoint
CREATE TABLE `i18n_namespaces` (
	`namespace` text PRIMARY KEY NOT NULL,
	`plugin_id` text DEFAULT '' NOT NULL,
	`manifest_hash` text DEFAULT '' NOT NULL,
	`default_locale` text DEFAULT 'en' NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `i18n_revision` (
	`id` integer PRIMARY KEY NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL
);
