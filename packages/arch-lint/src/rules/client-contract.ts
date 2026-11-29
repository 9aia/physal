/**
 * arch/client-contract — `<pluginDir>/<pkg>/src/client.ts` manifests
 * ship to the browser bundle: their value imports are restricted to an
 * allowlist (kernel contract, UI kit, router primitives and relative
 * `.tsx` components). Everything else (plugin index.ts entries,
 * api/fns/schema modules, db/cqrs/server-fns, effect, app-host) is
 * server-side and would drag the server graph into the browser bundle.
 * Type-only imports are exempt — they are erased at build time and
 * never reach the bundle.
 *
 * Options (`options[0]`):
 * - `pluginDir?: string` — top-level dir holding plugin packages
 *   (default `"plugins"`).
 * - `kernelPackage?: string` — package always allowed
 *   (default `"@physal/kernel"`).
 * - `allowlist?: string[]` — replaces the default allowlist. Entries
 *   ending in `/` match by prefix; others match exactly.
 * - `extraAllowlist?: string[]` — appended to the (default or
 *   overridden) allowlist.
 * - `relativeExt?: string` — extension required on relative imports
 *   (default `".tsx"`).
 *
 * Enable via `lint.jsPlugins` + `lint.overrides`; the rule
 * self-filters to `<pluginDir>/<pkg>/src/client.ts`.
 */

import {
  escapeRegExp,
  ruleOptions,
  str,
  type AstNode,
  type Rule,
  type RuleContext,
  type Visitor,
} from "../shared.ts";

export interface ClientContractOptions {
  pluginDir?: string;
  kernelPackage?: string;
  allowlist?: string[];
  extraAllowlist?: string[];
  relativeExt?: string;
}

const DEFAULT_PLUGIN_DIR = "plugins";
const DEFAULT_KERNEL_PACKAGE = "@physal/kernel";
const DEFAULT_RELATIVE_EXT = ".tsx";

/**
 * Modules a client manifest may value-import by default: the kernel
 * contract and framework-agnostic UI/router primitives. Anything else
 * is server-side and would drag the server graph into the browser
 * bundle. Extend per-consumer via `allowlist`/`extraAllowlist`.
 */
const DEFAULT_CLIENT_IMPORT_ALLOWLIST = [
  "react",
  "react-dom",
  "lucide-react",
  "@tanstack/react-router",
  "@tanstack/virtual-file-routes",
];

export const createClientContractRule = (): Rule => ({
  create(context: RuleContext): Visitor {
    const opts = ruleOptions<ClientContractOptions>(context);
    const pluginDir = opts.pluginDir ?? DEFAULT_PLUGIN_DIR;
    const kernelPackage = opts.kernelPackage ?? DEFAULT_KERNEL_PACKAGE;
    const relativeExt = opts.relativeExt ?? DEFAULT_RELATIVE_EXT;
    const allowlist = [
      kernelPackage,
      ...(opts.allowlist ?? DEFAULT_CLIENT_IMPORT_ALLOWLIST),
      ...(opts.extraAllowlist ?? []),
    ];
    const entryRe = new RegExp(
      `(?:^|[/\\\\])${escapeRegExp(pluginDir)}[/\\\\][^/\\\\]+[/\\\\]src[/\\\\]client\\.ts$`,
    );
    const relativeRe = new RegExp(`^\\.\\.?/.*${escapeRegExp(relativeExt)}$`);

    const clientImportAllowed = (source: string): boolean =>
      allowlist.some((allowed) =>
        allowed.endsWith("/") ? source.startsWith(allowed) : source === allowed,
      ) || relativeRe.test(source);

    return {
      ImportDeclaration(node: AstNode) {
        if (!entryRe.test(context.filename)) return;
        // `import type` is erased at build time — it never reaches
        // the browser bundle, so only value imports are gated.
        if (node.importKind === "type") return;
        const source = node.source?.value;
        if (!str(source) || clientImportAllowed(source)) return;
        context.report({
          node,
          message: `client manifest may not value-import "${source}" — src/client.ts ships to the browser bundle; keep server code in src/index.ts (arch/client-contract)`,
        });
      },
    };
  },
});
