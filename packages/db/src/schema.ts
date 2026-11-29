// Composed schema barrel — the single import path
// `@physal/db/schema` and the schema map handed to drizzle in `makeDb`.
//
// In the product repo this file re-exports a GENERATED ./schema.gen.ts
// (tools/gen-db-schema.mjs aggregates every owner-declared
// src/schema.ts). Physal has no equivalent generator yet: owner
// packages (plugins, infra) declare tables in their own
// src/schema.ts modules — add `export * from "../<pkg>/src/schema.ts"`
// lines here as they land, or let consumers compose their own schema
// map and pass it to drizzle directly.
export * from "../../audit/src/schema.ts";
export * from "../../auth/src/schema.ts";
export * from "../../document-store/src/schema.ts";
export * from "../../fonts/src/schema.ts";
export * from "../../groups/src/schema.ts";
export * from "../../i18n-plugin/src/schema.ts";
export * from "../../jobs-port/src/schema.ts";
export * from "../../orchestrator/src/schema.ts";
export * from "../../outbox/src/schema.ts";
export * from "../../platform/src/schema.ts";
export * from "../../rbac/src/schema.ts";
export * from "../../scheduler-port/src/schema.ts";
