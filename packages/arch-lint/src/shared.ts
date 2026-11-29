/**
 * Shared AST plumbing for the arch rules — the fake-Oxlint harness shape
 * used across all rules: visitors are looked up by node type on the
 * object returned from `rule.create(context)`; `context.report`
 * collects diagnostics.
 */

export type AstNode = any;

export type RuleContext = {
  filename: string;
  /** Rule options — `options[0]` is the per-rule options object. */
  options?: readonly unknown[];
  report: (diagnostic: { node: AstNode; message: string }) => void;
};

export type Visitor = Record<string, ((node: AstNode) => void) | undefined>;

export type Rule = { create: (context: RuleContext) => Visitor };

/** Per-rule options object (ESLint/oxlint `options[0]` convention). */
export type RuleOptions = Record<string, unknown>;

/** Read the rule's options object, tolerating absent/invalid values. */
export const ruleOptions = <T extends RuleOptions>(context: RuleContext): T =>
  (context.options?.[0] ?? {}) as T;

export const str = (value: unknown): value is string => typeof value === "string";

export const importedName = (spec: any) => spec.imported?.name ?? spec.imported?.value;

/**
 * Named imports in the file: local binding name → { source, imported }.
 * Covers `import { X }`, `import { X as Y }` and `import type { X }`.
 */
export const namedImports = (program: any) => {
  const map = new Map<string, { source: string; imported: string }>();
  for (const stmt of program.body) {
    if (stmt.type !== "ImportDeclaration") continue;
    for (const spec of stmt.specifiers ?? []) {
      if (spec.type === "ImportSpecifier" && spec.local?.type === "Identifier") {
        map.set(spec.local.name, {
          source: stmt.source.value,
          imported: importedName(spec),
        });
      }
    }
  }
  return map;
};

/** Whether the file imports `name` (value or type) from `source`. */
export const hasNamedImport = (program: any, source: string, name: string) =>
  [...namedImports(program).values()].some(
    (entry) => entry.source === source && entry.imported === name,
  );

/** Top-level variable declarators (`const`/`let`/`var`), keyed by name. */
export const topLevelDeclarators = (program: any) => {
  const decls = new Map<string, any>();
  for (const stmt of program.body) {
    const declaration =
      stmt.type === "VariableDeclaration"
        ? stmt
        : stmt.type === "ExportNamedDeclaration" && stmt.declaration?.type === "VariableDeclaration"
          ? stmt.declaration
          : undefined;
    if (!declaration) continue;
    for (const d of declaration.declarations) {
      if (d.id.type === "Identifier") decls.set(d.id.name, d);
    }
  }
  return decls;
};

/** Names exported from the module (named exports only). */
export const exportedNames = (program: any) => {
  const names = new Set<string>();
  for (const stmt of program.body) {
    if (stmt.type !== "ExportNamedDeclaration") continue;
    const decl = stmt.declaration;
    if (decl?.type === "VariableDeclaration") {
      for (const d of decl.declarations) {
        if (d.id.type === "Identifier") names.add(d.id.name);
      }
    } else if (decl?.id?.type === "Identifier") {
      names.add(decl.id.name);
    }
    for (const spec of stmt.specifiers ?? []) {
      const exported = spec.exported?.name ?? spec.exported?.value;
      if (exported) names.add(exported);
    }
  }
  return names;
};

/** Resolve "." and ".." segments in a "/" -joined path. */
export const normalizePath = (path: string): string => {
  const parts: string[] = [];
  for (const seg of path.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  return parts.join("/");
};

/** Escape a string for literal use inside a RegExp. */
export const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
