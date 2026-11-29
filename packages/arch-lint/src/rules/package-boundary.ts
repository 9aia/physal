/**
 * arch/package-boundary — a relative import (`../…`) may not resolve
 * outside the importing package's root (`<dir>/<pkg>` for each
 * configured package dir): reaching into a sibling workspace package's
 * sources bypasses its export map and dependency edges — use package
 * specifiers instead. Exemptions encoded in the rule: `schema.ts`
 * (CJS schema resolvers cannot follow package specifiers), `*.gen.*`
 * (generated aggregations) and `*.test.*` files.
 *
 * Options (`options[0]`):
 * - `packageDirs?: string[]` — top-level dirs treated as package roots
 *   (default `["plugins", "packages", "apps", "evals"]`).
 *
 * Enable per-glob via `lint.jsPlugins` + `lint.overrides` — source
 * trees of the configured package dirs.
 */

import {
  escapeRegExp,
  normalizePath,
  ruleOptions,
  type AstNode,
  type Rule,
  type RuleContext,
  type Visitor,
} from "../shared.ts";

export interface PackageBoundaryOptions {
  /** Top-level dirs treated as package roots. */
  packageDirs?: string[];
}

const DEFAULT_PACKAGE_DIRS = ["plugins", "packages", "apps", "evals"];

const BOUNDARY_EXEMPT_BASENAME_RE =
  /(?:^|[/\\])(?:schema\.tsx?|[^/\\]*\.gen\.tsx?|[^/\\]*\.test\.tsx?)$/;

const MESSAGE =
  "relative import escapes the package root — import through the package's export map instead (arch/package-boundary)";

export const createPackageBoundaryRule = (): Rule => ({
  create(context: RuleContext): Visitor {
    const dirs = ruleOptions<PackageBoundaryOptions>(context).packageDirs ?? DEFAULT_PACKAGE_DIRS;
    const rootRe = new RegExp(
      `^(.*[/\\\\])?(?:${dirs.map(escapeRegExp).join("|")})[/\\\\][^/\\\\]+`,
    );

    const filename = context.filename.replaceAll("\\", "/");
    const rootMatch = filename.match(rootRe);
    if (rootMatch === null || BOUNDARY_EXEMPT_BASENAME_RE.test(filename)) return {};
    // normalizePath drops the leading "/" — normalize the root the
    // same way so the prefix comparison below is apples-to-apples.
    const root = normalizePath(rootMatch[0]);

    const checkSource = (node: AstNode, source: unknown) => {
      if (typeof source !== "string" || !source.startsWith(".")) return;
      const dir = filename.slice(0, filename.lastIndexOf("/") + 1);
      const resolved = normalizePath(`${dir}${source}`);
      if (resolved === root || resolved.startsWith(`${root}/`)) return;
      context.report({
        node,
        message: `${MESSAGE}: "${source}"`,
      });
    };

    return {
      ImportDeclaration(node: AstNode) {
        checkSource(node, node.source?.value);
      },
      ExportNamedDeclaration(node: AstNode) {
        if (node.source) checkSource(node, node.source.value);
      },
      ExportAllDeclaration(node: AstNode) {
        if (node.source) checkSource(node, node.source.value);
      },
      ImportExpression(node: AstNode) {
        const source = node.source;
        checkSource(node, source?.type === "Literal" ? source.value : undefined);
      },
    };
  },
});
