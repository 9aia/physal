/**
 * arch/plugin-contract — each plugin's entry file
 * (`<pluginDir>/<pkg>/src/{index,client}.ts`) must export `plugins` — a
 * non-empty array of single-concern plugins each initialized with an
 * entry factory (default `definePlugin({...})`, or the client-only
 * `clientStub({...})` mirror marker in `client.ts`) imported from the
 * kernel package — so the host's filesystem plugin discovery keeps
 * working.
 *
 * Options (`options[0]`):
 * - `pluginDir?: string` — top-level dir holding plugin packages
 *   (default `"plugins"`).
 * - `kernelPackage?: string` — package exporting the entry factories
 *   (default `"@physal/kernel"`).
 * - `entryFactories?: string[]` — factory import names allowed in
 *   `index.ts` (default `["definePlugin"]`).
 * - `clientEntryFactories?: string[]` — factory import names allowed
 *   only in `client.ts` (default `["clientStub"]`).
 * - `entryFiles?: string[]` — entry basenames the rule applies to
 *   (default `["index.ts", "client.ts"]`).
 * - `clientEntry?: string` — basename treated as the client manifest
 *   (default `"client.ts"`).
 *
 * Enable per-glob via `lint.jsPlugins` + `lint.overrides` — the rule
 * self-filters to `<pluginDir>/<pkg>/src/<entryFiles>`.
 */

import {
  escapeRegExp,
  exportedNames,
  namedImports,
  ruleOptions,
  topLevelDeclarators,
  type AstNode,
  type Rule,
  type RuleContext,
  type Visitor,
} from "../shared.ts";

export interface PluginContractOptions {
  pluginDir?: string;
  kernelPackage?: string;
  entryFactories?: string[];
  clientEntryFactories?: string[];
  entryFiles?: string[];
  clientEntry?: string;
}

const DEFAULT_PLUGIN_DIR = "plugins";
const DEFAULT_KERNEL_PACKAGE = "@physal/kernel";
const DEFAULT_ENTRY_FACTORIES = ["definePlugin"];
const DEFAULT_CLIENT_ENTRY_FACTORIES = ["clientStub"];
const DEFAULT_ENTRY_FILES = ["index.ts", "client.ts"];
const DEFAULT_CLIENT_ENTRY = "client.ts";

/** Whether `source` is `pkg` or a subpath of it. */
const fromPackage = (source: string, pkg: string) => source === pkg || source.startsWith(`${pkg}/`);

export const createPluginContractRule = (): Rule => ({
  create(context: RuleContext): Visitor {
    const opts = ruleOptions<PluginContractOptions>(context);
    const pluginDir = opts.pluginDir ?? DEFAULT_PLUGIN_DIR;
    const kernelPackage = opts.kernelPackage ?? DEFAULT_KERNEL_PACKAGE;
    const entryFactories = new Set(opts.entryFactories ?? DEFAULT_ENTRY_FACTORIES);
    const clientEntryFactories = new Set(
      opts.clientEntryFactories ?? DEFAULT_CLIENT_ENTRY_FACTORIES,
    );
    const clientEntry = opts.clientEntry ?? DEFAULT_CLIENT_ENTRY;
    const entryFiles = opts.entryFiles ?? DEFAULT_ENTRY_FILES;

    const entryRe = new RegExp(
      `(?:^|[/\\\\])${escapeRegExp(pluginDir)}[/\\\\][^/\\\\]+[/\\\\]src[/\\\\](?:${entryFiles
        .map(escapeRegExp)
        .join("|")})$`,
    );
    const clientEntryRe = new RegExp(`(?:^|[/\\\\])${escapeRegExp(clientEntry)}$`);

    return {
      Program(node: AstNode) {
        if (!entryRe.test(context.filename)) return;
        const isClientEntry = clientEntryRe.test(context.filename);

        const imports = namedImports(node);
        const decls = topLevelDeclarators(node);
        const declarator = decls.get("plugins");
        const elements =
          declarator?.init?.type === "ArrayExpression" ? declarator.init.elements : undefined;

        if (
          !exportedNames(node).has("plugins") ||
          elements === undefined ||
          elements.length === 0
        ) {
          context.report({
            node,
            message:
              "plugin entry must export `plugins` — a non-empty array of entry-factory plugins for host discovery (arch/plugin-contract)",
          });
          return;
        }

        /**
         * Whether `init` is a kernel entry-factory call — e.g.
         * `definePlugin({...})` anywhere, or `clientStub({...})` in
         * `client.ts` mirrors — with the callee imported from the
         * kernel package.
         */
        const isEntryInit = (init: any): boolean => {
          const callee = init?.type === "CallExpression" ? init.callee : undefined;
          if (
            callee?.type !== "Identifier" ||
            init.arguments.length === 0 ||
            init.arguments[0]?.type !== "ObjectExpression"
          ) {
            return false;
          }
          const binding = imports.get(callee.name);
          if (binding === undefined || !fromPackage(binding.source, kernelPackage)) {
            return false;
          }
          return (
            entryFactories.has(binding.imported) ||
            (isClientEntry && clientEntryFactories.has(binding.imported))
          );
        };

        for (const el of elements) {
          // Each element is either an inline entry-factory call or a
          // const bound to one.
          const init =
            el?.type === "Identifier"
              ? decls.get(el.name)?.init
              : el?.type === "CallExpression"
                ? el
                : undefined;
          if (init === undefined || !isEntryInit(init)) {
            context.report({
              node: el ?? node,
              message:
                "`plugins` entries must be entry-factory calls imported from the kernel package (arch/plugin-contract)",
            });
          }
        }
      },
    };
  },
});
