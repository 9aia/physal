/**
 * physal.config.ts — the single source of truth for a physal app.
 *
 * Pure TypeScript, shared by every toolchain leg: `@physal/vite`
 * (dev/build), `physal gen` (codegen), drizzle-kit, tsc, vitest, and
 * the jobs worker. Never put Vite-only options here — vite.config.ts
 * composes `physal()` alongside ordinary Vite config.
 */
export interface PhysalConfig {
  /**
   * Registry plugins to compose, in order. Entries are `@physal/*`
   * package ids (resolved through node resolution) or relative/
   * absolute paths to plugin modules. Only imported plugins are
   * bundled — the list is the tree-shaking boundary.
   */
  plugins: string[];

  /**
   * Glob (relative to the config file) matching consumer-local
   * plugins — e.g. `"./plugins/<name>/src/index.ts"`. Resolved eagerly
   * at config load; each module's default/named `plugin` export
   * joins the registry.
   */
  localPlugins?: string;

  /**
   * Path (relative to the config file) to the app's driver
   * composition module — db/auth/email/jobs adapters. Imported by
   * the generated composition root, never scanned.
   */
  drivers?: string;

  /**
   * Path to the app's theme module (design tokens). Consumed by
   * `@physal/ui` at runtime; emitted into `.physal/theme.gen.ts`.
   */
  theme?: string;

  /**
   * Output directory for generated files. Default `.physal/`.
   */
  outDir?: string;

  /**
   * Extra packages that contribute drizzle tables to the generated
   * schema aggregate but are NOT registry plugins — infra ports and
   * adapters (e.g. `"@physal/framework/outbox"`,
   * `"@physal/framework/jobs-port"`) whose tables plugins depend on.
   * Same specifier forms as `plugins`; each must expose a
   * `<pkg>/schema` subpath export (or a sibling `src/schema.ts` for
   * local paths). Table declarations are only aggregated from modules
   * that actually call sqliteTable/tenantTable/pgTable.
   */
  schemaPackages?: string[];
}

export function definePhysalConfig(config: PhysalConfig): PhysalConfig {
  return config;
}

/**
 * Load `physal.config.ts` from `root` (defaults to `process.cwd()`).
 *
 * The config module's default export (or a `config` named export) is
 * the PhysalConfig. Runs under Bun/Vite — both transpile TS on import,
 * so no separate build step exists for config.
 */
export async function loadPhysalConfig(root: string = process.cwd()): Promise<PhysalConfig> {
  const { pathToFileURL } = await import("node:url");
  const { existsSync } = await import("node:fs");
  const { join } = await import("node:path");

  const candidates = ["physal.config.ts", "physal.config.mts", "physal.config.js"];
  for (const name of candidates) {
    const file = join(root, name);
    if (!existsSync(file)) continue;
    const mod = (await import(pathToFileURL(file).href)) as {
      default?: PhysalConfig;
      config?: PhysalConfig;
    };
    const config = mod.default ?? mod.config;
    if (!config?.plugins) {
      throw new Error(`${file} does not export a physal config (missing plugins[])`);
    }
    return config;
  }
  throw new Error(`no physal.config.ts found under ${root}`);
}
