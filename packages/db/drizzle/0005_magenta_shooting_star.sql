CREATE TABLE `ai_model` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`scope` text NOT NULL,
	`tenant_id` integer,
	`endpoint_id` integer,
	`name` text NOT NULL,
	`model_id` text NOT NULL,
	`kind` text DEFAULT 'chat' NOT NULL,
	`capabilities` text,
	`context_tokens` integer,
	`cost_tier` text,
	`is_default` integer DEFAULT false NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer,
	FOREIGN KEY (`tenant_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ai_model_scope_name_idx` ON `ai_model` (`scope`,`name`);--> statement-breakpoint
CREATE INDEX `ai_model_tenant_idx` ON `ai_model` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `ai_model_endpoint_idx` ON `ai_model` (`endpoint_id`);--> statement-breakpoint
CREATE INDEX `ai_model_kind_idx` ON `ai_model` (`kind`);--> statement-breakpoint
CREATE TABLE `ai_prompt` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`scope` text NOT NULL,
	`tenant_id` integer,
	`name` text NOT NULL,
	`version` integer NOT NULL,
	`locale` text DEFAULT '' NOT NULL,
	`template` text NOT NULL,
	`variables` text,
	`model_hint` text,
	`is_system` integer DEFAULT false NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer,
	FOREIGN KEY (`tenant_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ai_prompt_scope_name_version_locale_idx` ON `ai_prompt` (`scope`,`name`,`version`,`locale`);--> statement-breakpoint
CREATE INDEX `ai_prompt_tenant_idx` ON `ai_prompt` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `ai_prompt_name_idx` ON `ai_prompt` (`name`);--> statement-breakpoint
CREATE TABLE `clinic_keys` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`user_id` text NOT NULL,
	`wrap_public_key` text NOT NULL,
	`sign_public_key` text NOT NULL,
	`wrapped_master_key` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`approved_by_user_id` text,
	`approved_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clinic_keys_tenant_wrap_idx` ON `clinic_keys` (`tenant_id`,`wrap_public_key`);--> statement-breakpoint
CREATE INDEX `clinic_keys_tenant_user_idx` ON `clinic_keys` (`tenant_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `clinic_keys_tenant_status_idx` ON `clinic_keys` (`tenant_id`,`status`);--> statement-breakpoint
CREATE TABLE `entity_deks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`reader_kind` text NOT NULL,
	`reader_pubkey` text NOT NULL,
	`reader_id` text,
	`wrapped_dek` text NOT NULL,
	`granted_by_user_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `entity_deks_record_reader_idx` ON `entity_deks` (`tenant_id`,`entity_type`,`entity_id`,`reader_pubkey`);--> statement-breakpoint
CREATE INDEX `entity_deks_tenant_record_idx` ON `entity_deks` (`tenant_id`,`entity_type`,`entity_id`);--> statement-breakpoint
CREATE INDEX `entity_deks_reader_idx` ON `entity_deks` (`reader_pubkey`);--> statement-breakpoint
CREATE TABLE `images` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`alt` text NOT NULL,
	`mime` text NOT NULL,
	`size` integer NOT NULL,
	`storage_key` text NOT NULL,
	`width` integer,
	`height` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `images_created_idx` ON `images` (`created_at`);--> statement-breakpoint
CREATE TABLE `invite_tokens` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`token_hash` text NOT NULL,
	`email` text NOT NULL,
	`kind` text NOT NULL,
	`inviter_name` text NOT NULL,
	`expires_at` integer NOT NULL,
	`consumed_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invite_tokens_token_hash_unique` ON `invite_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `invite_tokens_email_idx` ON `invite_tokens` (`email`);--> statement-breakpoint
CREATE TABLE `kv_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`namespace` text NOT NULL,
	`key` text NOT NULL,
	`tenant_id` integer,
	`owner_id` text,
	`value` text NOT NULL,
	`expires_at` integer,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`tenant_key` integer GENERATED ALWAYS AS (coalesce("tenant_id", -1)) VIRTUAL,
	`owner_key` text GENERATED ALWAYS AS (coalesce("owner_id", '')) VIRTUAL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `kv_entries_uidx` ON `kv_entries` (`namespace`,`key`,`tenant_key`,`owner_key`);--> statement-breakpoint
CREATE INDEX `kv_entries_expiry_idx` ON `kv_entries` (`expires_at`);--> statement-breakpoint
CREATE INDEX `kv_entries_scope_idx` ON `kv_entries` (`namespace`,`tenant_id`,`owner_id`);--> statement-breakpoint
CREATE TABLE `layouts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`config` text NOT NULL,
	`builder_json` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `layouts_name_unique` ON `layouts` (`name`);--> statement-breakpoint
CREATE INDEX `layouts_updated_idx` ON `layouts` (`updated_at`);--> statement-breakpoint
CREATE TABLE `machine` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`scope` text NOT NULL,
	`tenant_id` integer,
	`name` text NOT NULL,
	`kind` text DEFAULT 'other' NOT NULL,
	`host` text NOT NULL,
	`port` integer,
	`capabilities` text,
	`secret_ref` text,
	`health_url` text,
	`status` text DEFAULT 'unknown' NOT NULL,
	`last_seen_at` integer,
	`last_check_at` integer,
	`check_error` text,
	`enabled` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer,
	FOREIGN KEY (`tenant_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `machine_scope_name_idx` ON `machine` (`scope`,`name`);--> statement-breakpoint
CREATE INDEX `machine_tenant_idx` ON `machine` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `machine_status_idx` ON `machine` (`status`);--> statement-breakpoint
CREATE TABLE `pages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`path` text NOT NULL,
	`title` text NOT NULL,
	`rich_text_id` integer,
	`search_schema_id` integer,
	`layout_id` integer,
	`builder_json` text,
	`published` integer DEFAULT false NOT NULL,
	`show_in_nav` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`rich_text_id`) REFERENCES `rich_text`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`search_schema_id`) REFERENCES `schemas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`layout_id`) REFERENCES `layouts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pages_path_idx` ON `pages` (`path`);--> statement-breakpoint
CREATE INDEX `pages_nav_idx` ON `pages` (`published`,`show_in_nav`);--> statement-breakpoint
CREATE TABLE `portal_keys` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`wrap_public_key` text NOT NULL,
	`sign_public_key` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portal_keys_user_wrap_idx` ON `portal_keys` (`user_id`,`wrap_public_key`);--> statement-breakpoint
CREATE INDEX `portal_keys_wrap_idx` ON `portal_keys` (`wrap_public_key`);--> statement-breakpoint
CREATE TABLE `record_versions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`version` integer NOT NULL,
	`content_hash` text NOT NULL,
	`signature` text,
	`prev_hash` text,
	`payload` text NOT NULL,
	`blob_hash` text NOT NULL,
	`actor_user_id` text,
	`engine` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `record_versions_entity_idx` ON `record_versions` (`entity_type`,`entity_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `record_versions_entity_version_idx` ON `record_versions` (`entity_type`,`entity_id`,`version`);--> statement-breakpoint
CREATE TABLE `rich_text` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`value` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rich_text_updated_idx` ON `rich_text` (`updated_at`);--> statement-breakpoint
CREATE TABLE `schemas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`schema` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `schemas_name_unique` ON `schemas` (`name`);--> statement-breakpoint
CREATE INDEX `schemas_updated_idx` ON `schemas` (`updated_at`);--> statement-breakpoint
CREATE TABLE `templates` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`payload` text NOT NULL,
	`created_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `templates_kind_name_idx` ON `templates` (`kind`,`name`);--> statement-breakpoint
CREATE INDEX `templates_updated_idx` ON `templates` (`updated_at`);--> statement-breakpoint
CREATE TABLE `theme_assets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`theme_id` integer,
	`kind` text NOT NULL,
	`r2_key` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`variants` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`theme_id`) REFERENCES `theme_definitions`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `theme_definitions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`scope` text NOT NULL,
	`scope_id` text DEFAULT '' NOT NULL,
	`app_name` text,
	`seeds` text NOT NULL,
	`tokens` text NOT NULL,
	`fonts` text,
	`brand` text,
	`enabled` integer DEFAULT true NOT NULL,
	`is_main` integer DEFAULT false NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `theme_definitions_scope_idx` ON `theme_definitions` (`scope`,`scope_id`);--> statement-breakpoint
CREATE TABLE `vault_secret` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`scope` text NOT NULL,
	`tenant_id` integer,
	`name` text NOT NULL,
	`provider` text,
	`hint` text,
	`kind` text DEFAULT 'generic' NOT NULL,
	`wrapped_dek` text NOT NULL,
	`ciphertext` text NOT NULL,
	`kek_version` text,
	`version` integer DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer,
	`rotated_at` integer,
	FOREIGN KEY (`tenant_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vault_secret_scope_name_idx` ON `vault_secret` (`scope`,`name`);--> statement-breakpoint
CREATE INDEX `vault_secret_tenant_idx` ON `vault_secret` (`tenant_id`);--> statement-breakpoint
CREATE TABLE `wizard_defs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`key` text NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`definition_json` text NOT NULL,
	`published` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `wizard_defs_key_idx` ON `wizard_defs` (`key`);--> statement-breakpoint
CREATE TABLE `wizard_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`key` text NOT NULL,
	`definition_json` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`step_index` integer DEFAULT 0 NOT NULL,
	`answers_json` text DEFAULT '{}' NOT NULL,
	`owner_id` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`completed_at` integer
);
--> statement-breakpoint
CREATE INDEX `wizard_runs_owner_idx` ON `wizard_runs` (`owner_id`,`status`);