// The rbac table definitions (roles, relation_tuples, permission_epoch)
// were migrated into @physal/rbac during the infra wave — this subpath
// re-exports them so `@physal/rbac-plugin/schema` keeps working without
// declaring duplicate drizzle tables.
export * from "../../rbac/src/schema.ts";
