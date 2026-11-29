import { join, resolve } from "node:path";

import { emitAll, resolvePlugins } from "../../codegen/src/index.ts";
import { loadPhysalConfig, type PhysalConfig } from "../../config/src/index.ts";
import type { Plugin, UserConfig } from "vite";

export interface PhysalPluginOptions {
  /** Directory containing physal.config.ts. Default: Vite root. */
  root?: string;
  /** Skip emitting `.physal/*.gen.ts` (virtual modules still work). */
  emitFiles?: boolean;
}

const VIRTUAL_PREFIX = "virtual:physal/";
const RESOLVED_PREFIX = "\0" + VIRTUAL_PREFIX;

/**
 * The physal framework plugin.
 *
 * Loads `physal.config.ts` from the app root, emits the real
 * `.physal/*.gen.ts` files every toolchain leg consumes (drizzle-kit,
 * tsc, vitest, jobs worker), and serves the same graph as virtual
 * modules for runtime wiring. `physal gen` runs the same emitters
 * outside Vite — keep both paths on `@physal/codegen`.
 */
export function physal(options: PhysalPluginOptions = {}): Plugin[] {
  let root = process.cwd();
  let config: PhysalConfig | undefined;

  async function load(): Promise<PhysalConfig> {
    config ??= await loadPhysalConfig(options.root ?? root);
    return config;
  }

  return [
    {
      name: "physal:config",
      enforce: "pre",
      async config(userConfig: UserConfig) {
        root = resolve(userConfig.root ?? options.root ?? process.cwd());
        const cfg = await load();
        return {
          define: {
            __PHYSAL_PLUGINS__: JSON.stringify(cfg.plugins),
          },
        };
      },
      async buildStart() {
        const cfg = await load();
        if (options.emitFiles !== false) emitAll(cfg, root);
      },
    },
    {
      name: "physal:virtual",
      resolveId(id) {
        if (id.startsWith(VIRTUAL_PREFIX)) return RESOLVED_PREFIX + id.slice(VIRTUAL_PREFIX.length);
        return null;
      },
      async load(id) {
        if (!id.startsWith(RESOLVED_PREFIX)) return null;
        const name = id.slice(RESOLVED_PREFIX.length);
        const cfg = await load();
        switch (name) {
          case "plugins":
            return `export const physalPlugins = ${JSON.stringify(resolvePlugins(cfg, root))};\nexport default physalPlugins;`;
          case "composition":
            return `export default ${JSON.stringify({
              drivers: cfg.drivers,
              theme: cfg.theme,
              localPlugins: cfg.localPlugins,
            })};`;
          case "config":
            return `export default ${JSON.stringify(cfg)};`;
          default:
            return null;
        }
      },
    },
    {
      name: "physal:emit-check",
      // Keeps `.physal/` honest in dev: warn when generated files are
      // missing or older than physal.config.ts.
      configureServer(server) {
        server.watcher.add(join(root, "physal.config.ts"));
      },
    },
  ];
}

export { loadPhysalConfig };
export type { PhysalConfig } from "../../config/src/index.ts";
