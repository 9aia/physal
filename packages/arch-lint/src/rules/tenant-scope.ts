/**
 * arch/tenant-scope — tenant-scoped tables are declared via a table
 * factory (default `tenantTable(...)`, imported from the tenant
 * package, re-exported by schema modules). The rule keeps a per-run
 * map of which modules export tenant tables, then flags raw query-API
 * access to those bindings anywhere else (`.from()`, `.insert()`,
 * `.update()`, `.delete()`, joins, `db.query.<table>`) — all of which
 * must go through the scoped-repository factory so tenant isolation
 * holds. Cross-file resolution covers relative specifiers and
 * `<importScope><pkg>[/<sub>]` mapped onto `<packageDir>/<pkg>/src`.
 * Test files are exempt.
 *
 * Options (`options[0]`):
 * - `tenantPackage?: string` — package exporting the table factory
 *   (default `"@physal/tenant"`).
 * - `tableFactory?: string` — factory function name
 *   (default `"tenantTable"`).
 * - `importScope?: string` — package scope prefix resolved to
 *   workspace sources (default `"@physal/"`).
 * - `packageDirs?: string[]` — top-level dirs holding packages
 *   (default `["plugins", "packages"]`).
 *
 * Enable per-glob via `lint.jsPlugins` + `lint.overrides` — source
 * trees that can declare or query tenant tables; relax on `*.test.*`.
 */

import {
  namedImports,
  normalizePath,
  ruleOptions,
  type AstNode,
  type Rule,
  type RuleContext,
  type Visitor,
} from "../shared.ts";

export interface TenantScopeOptions {
  /** Package exporting the tenant-table factory. */
  tenantPackage?: string;
  /** Name of the table-factory function. */
  tableFactory?: string;
  /** Import scope prefix resolved onto workspace sources. */
  importScope?: string;
  /** Top-level dirs holding packages (`<dir>/<pkg>/src`). */
  packageDirs?: string[];
}

const DEFAULT_TENANT_PACKAGE = "@physal/tenant";
const DEFAULT_TABLE_FACTORY = "tenantTable";
const DEFAULT_IMPORT_SCOPE = "@physal/";
const DEFAULT_PACKAGE_DIRS = ["plugins", "packages"];

const TENANT_SCOPE_METHODS = new Set([
  "from",
  "innerJoin",
  "leftJoin",
  "rightJoin",
  "fullJoin",
  "insert",
  "update",
  "delete",
]);
const TEST_FILE_RE = /\.test\.tsx?$/;

/** repo-relative candidate paths for an import specifier. */
const candidateModules = (
  source: string,
  filename: string,
  importScope: string,
  packageDirs: readonly string[],
): string[] => {
  const out: string[] = [];
  if (source.startsWith(".")) {
    const dir = filename.slice(0, filename.lastIndexOf("/") + 1);
    const resolved = normalizePath(dir + source);
    out.push(resolved, `${resolved}.ts`, `${resolved}/index.ts`);
  } else if (source.startsWith(importScope)) {
    const rest = source.slice(importScope.length);
    const slash = rest.indexOf("/");
    const pkg = slash === -1 ? rest : rest.slice(0, slash);
    const sub = slash === -1 ? "" : rest.slice(slash + 1);
    for (const base of packageDirs.map((dir) => `${dir}/${pkg}/src`)) {
      if (sub === "") out.push(`${base}/index.ts`, `${base}/schema.ts`);
      else out.push(`${base}/${sub}.ts`, `${base}/${sub}/index.ts`);
    }
  }
  return out;
};

/** Whether recorded filename `file` matches repo-relative candidate `cand`. */
const moduleMatches = (file: string, cand: string) =>
  file === cand || file.endsWith(`/${cand}`) || cand.endsWith(`/${file}`);

export const createTenantScopeRule = (): Rule & {
  tableExports: Map<string, Set<string>>;
  fileTenantNames: Map<string, Set<string>>;
} => {
  const rule = {
    // filename → Set<exported tenant-table names> (schema modules)
    tableExports: new Map<string, Set<string>>(),
    // filename → Set<local names that resolve to tenant tables
    fileTenantNames: new Map<string, Set<string>>(),

    create(context: RuleContext): Visitor {
      const opts = ruleOptions<TenantScopeOptions>(context);
      const tenantPackage = opts.tenantPackage ?? DEFAULT_TENANT_PACKAGE;
      const tableFactory = opts.tableFactory ?? DEFAULT_TABLE_FACTORY;
      const importScope = opts.importScope ?? DEFAULT_IMPORT_SCOPE;
      const packageDirs = opts.packageDirs ?? DEFAULT_PACKAGE_DIRS;

      return {
        Program(node: AstNode) {
          if (TEST_FILE_RE.test(context.filename)) return;
          const filename = context.filename;
          const imports = namedImports(node);

          // Local `const x = tenantTable(...)` bindings (exported or
          // not) — same-file raw queries on `x` are banned.
          const local = new Set<string>();
          const exported = new Set<string>();
          const isTenantTableInit = (init: any): boolean => {
            const callee = init?.type === "CallExpression" ? init.callee : undefined;
            if (callee?.type !== "Identifier") return false;
            if (callee.name === tableFactory) return true;
            const binding = imports.get(callee.name);
            return (
              binding !== undefined &&
              binding.imported === tableFactory &&
              (binding.source === tenantPackage || binding.source.startsWith(`${tenantPackage}/`))
            );
          };
          for (const stmt of node.body) {
            const decl =
              stmt.type === "VariableDeclaration"
                ? stmt
                : stmt.type === "ExportNamedDeclaration" &&
                    stmt.declaration?.type === "VariableDeclaration"
                  ? stmt.declaration
                  : undefined;
            const isExport = stmt.type === "ExportNamedDeclaration";
            if (!decl) continue;
            for (const d of decl.declarations) {
              if (d.id.type !== "Identifier" || !isTenantTableInit(d.init)) continue;
              local.add(d.id.name);
              if (isExport) exported.add(d.id.name);
            }
          }
          if (exported.size > 0) rule.tableExports.set(filename, exported);

          // Imported bindings that resolve to tenant-table exports.
          const tenantNames = new Set(local);
          for (const [localName, binding] of imports) {
            for (const cand of candidateModules(
              binding.source,
              filename,
              importScope,
              packageDirs,
            )) {
              for (const [file, names] of rule.tableExports) {
                if (!moduleMatches(file, cand)) continue;
                if (names.has(binding.imported)) tenantNames.add(localName);
              }
            }
          }
          rule.fileTenantNames.set(filename, tenantNames);
        },

        CallExpression(node: AstNode) {
          const filename = context.filename;
          if (TEST_FILE_RE.test(filename)) return;
          const tenantNames = rule.fileTenantNames?.get(filename);
          if (tenantNames === undefined || tenantNames.size === 0) return;

          const callee = node.callee;
          if (callee?.type !== "MemberExpression" || callee.computed) return;
          const method = callee.property?.name;
          if (typeof method !== "string" || !TENANT_SCOPE_METHODS.has(method)) return;

          const arg = node.arguments[0];
          if (arg?.type !== "Identifier" || !tenantNames.has(arg.name)) return;

          context.report({
            node: arg,
            message:
              `tenant-scoped table "${arg.name}" must be queried through the scoped-repository ` +
              "factory — raw query-API access bypasses tenant isolation " +
              "(arch/tenant-scope)",
          });
        },

        // Relational query API: db.query.<table>.findMany() etc.
        MemberExpression(node: AstNode) {
          const filename = context.filename;
          if (TEST_FILE_RE.test(filename)) return;
          const tenantNames = rule.fileTenantNames?.get(filename);
          if (tenantNames === undefined || tenantNames.size === 0) return;
          if (node.computed || node.property?.type !== "Identifier") return;
          if (!tenantNames.has(node.property.name)) return;
          const obj = node.object;
          if (
            obj?.type === "MemberExpression" &&
            !obj.computed &&
            obj.property?.type === "Identifier" &&
            obj.property.name === "query"
          ) {
            context.report({
              node,
              message:
                `tenant-scoped table "${node.property.name}" must be queried through ` +
                "the scoped-repository factory — db.query.* bypasses tenant isolation " +
                "(arch/tenant-scope)",
            });
          }
        },
      };
    },
  };
  return rule;
};
