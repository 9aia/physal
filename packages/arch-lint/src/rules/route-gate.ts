/**
 * arch/plugin-route-gate + arch/plugin-api-route-gate — plugin route
 * modules must build `Route` via a gated helper
 * (`createPluginFileRoute("<pkg>.routes")` for page routes under
 * `src/routes/**`, `createPluginApiRoute("<pkg>.routes")` for API
 * routes under `src/api-routes/**`) imported from the server-fns
 * package, which answers a gated response when the plugin is
 * disabled. Bare `createFileRoute`/`createLazyFileRoute` value imports
 * from the router package are banned there so the gate can't be
 * bypassed. The rule self-filters by filename; test files are exempt.
 *
 * Options (`options[0]`, shared shape):
 * - `pluginDir?: string` — top-level dir holding plugin packages
 *   (default `"plugins"`).
 * - `routesDir?: string` — route subtree name (`"routes"` or
 *   `"api-routes"`).
 * - `helperModule?: string` — package exporting the gate helper
 *   (default `"@physal/server-fns"`).
 * - `helperName?: string` — gate helper export name.
 * - `routerPackage?: string` — package exporting the bare route
 *   creators (default `"@tanstack/react-router"`).
 * - `gateSuffix?: string` — plugin-id suffix the helper must gate on
 *   (default `".routes"`).
 * - `bannedCreators?: string[]` — router exports banned as value
 *   imports (default `["createFileRoute", "createLazyFileRoute"]`).
 *
 * Enable per-glob via `lint.jsPlugins` + `lint.overrides` on the
 * routes trees.
 */

import {
  escapeRegExp,
  exportedNames,
  importedName,
  namedImports,
  ruleOptions,
  str,
  type AstNode,
  type Rule,
  type RuleContext,
  type Visitor,
} from "../shared.ts";

export interface RouteGateOptions {
  pluginDir?: string;
  routesDir?: string;
  helperModule?: string;
  helperName?: string;
  routerPackage?: string;
  gateSuffix?: string;
  bannedCreators?: string[];
}

const DEFAULT_PLUGIN_DIR = "plugins";
const DEFAULT_HELPER_MODULE = "@physal/server-fns";
const DEFAULT_ROUTER_PACKAGE = "@tanstack/react-router";
const DEFAULT_GATE_SUFFIX = ".routes";
const DEFAULT_BANNED_CREATORS = ["createFileRoute", "createLazyFileRoute"];
const TEST_FILE_RE = /\.test\.tsx?$/;

interface ResolvedRouteGateOptions {
  routeRe: RegExp;
  helperModule: string;
  helperName: string;
  routerPackage: string;
  gateSuffix: string;
  bannedCreators: Set<string>;
}

const resolveOptions = (
  context: RuleContext,
  routesDir: string,
  defaultHelperName: string,
): ResolvedRouteGateOptions => {
  const opts = ruleOptions<RouteGateOptions>(context);
  const pluginDir = opts.pluginDir ?? DEFAULT_PLUGIN_DIR;
  const helperModule = opts.helperModule ?? DEFAULT_HELPER_MODULE;
  const helperName = opts.helperName ?? defaultHelperName;
  const routerPackage = opts.routerPackage ?? DEFAULT_ROUTER_PACKAGE;
  const gateSuffix = opts.gateSuffix ?? DEFAULT_GATE_SUFFIX;
  const bannedCreators = new Set(opts.bannedCreators ?? DEFAULT_BANNED_CREATORS);
  const routeRe = new RegExp(
    `(?:^|[/\\\\])${escapeRegExp(pluginDir)}[/\\\\]([^/\\\\]+)[/\\\\]src[/\\\\]${escapeRegExp(
      routesDir,
    )}[/\\\\].*\\.(?:ts|tsx)$`,
  );
  return { routeRe, helperModule, helperName, routerPackage, gateSuffix, bannedCreators };
};

/**
 * Build one route-gate rule. `routesDir` selects the subtree
 * (`"routes"` → `plugin-route-gate`, `"api-routes"` →
 * `plugin-api-route-gate`); `ruleId` is the id suffix used in report
 * messages.
 */
export const createRouteGateRule = (
  routesDir: string,
  ruleId: string,
  defaultHelperName: string,
): Rule => ({
  create(context: RuleContext): Visitor {
    const cfg = resolveOptions(context, routesDir, defaultHelperName);
    const match = context.filename.match(cfg.routeRe);
    if (match === null || TEST_FILE_RE.test(context.filename)) {
      return {};
    }
    const expectedId = `${match[1]}${cfg.gateSuffix}`;
    // Set by the Program visitor; CallExpression runs after it.
    let imports: Map<string, { source: string; imported: string }> | undefined;
    return {
      Program(node: AstNode) {
        imports = namedImports(node);

        // Value imports of the bare route creators bypass the gate.
        for (const stmt of node.body) {
          if (stmt.type !== "ImportDeclaration" || stmt.importKind === "type") continue;
          if (stmt.source?.value !== cfg.routerPackage) continue;
          for (const spec of stmt.specifiers ?? []) {
            const imported = importedName(spec);
            if (typeof imported === "string" && cfg.bannedCreators.has(imported)) {
              context.report({
                node: spec,
                message:
                  `plugin route modules must use ${cfg.helperName}("${expectedId}") ` +
                  `from "${cfg.helperModule}" — bare ${imported} bypasses the ` +
                  `enabled-state gate (arch/${ruleId})`,
              });
            }
          }
        }

        // Modules that export a Route must build it through the helper.
        if (!exportedNames(node).has("Route")) return;
        const usesHelper = [...imports.values()].some(
          (entry) => entry.source === cfg.helperModule && entry.imported === cfg.helperName,
        );
        if (!usesHelper) {
          context.report({
            node,
            message:
              "plugin route modules must build Route via " +
              `${cfg.helperName}("${expectedId}") from "${cfg.helperModule}" ` +
              `(arch/${ruleId})`,
          });
        }
      },
      CallExpression(node: AstNode) {
        const callee = node.callee;
        if (callee?.type !== "Identifier" || imports === undefined) return;
        const binding = imports.get(callee.name);
        if (binding?.source !== cfg.helperModule || binding.imported !== cfg.helperName) return;
        const arg = node.arguments[0];
        if (arg?.type === "Literal" && str(arg.value) && arg.value !== expectedId) {
          context.report({
            node: arg,
            message:
              `${cfg.helperName} must gate on this package's routes plugin id ` +
              `"${expectedId}" (arch/${ruleId})`,
          });
        }
      },
    };
  },
});
