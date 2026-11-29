/**
 * Preset factories — return oxlint/vite-plus `lint` config fragments
 * that consumers spread into their own config:
 *
 * ```ts
 * import { defineConfig } from "vite-plus";
 * import { arch } from "@physal/arch-lint";
 *
 * export default defineConfig({
 *   lint: {
 *     ...arch.physal(), // or arch.consumer({ ... })
 *     options: { typeAware: true },
 *   },
 * });
 * ```
 *
 * The glob constants are derived per preset — they describe *where*
 * each rule applies. Org-specific names (port packages, kernel /
 * server-fns / tenant packages, adapter packages, provider patterns)
 * are all constructor options, so the same rules serve any
 * physal-style layout.
 */

import type { ExternalPluginEntry, OxlintOverride } from "vite-plus/lint";

/* ------------------------------------------------------------------ */
/* Fragment types                                                      */
/* ------------------------------------------------------------------ */

/** Fragment consumers spread into their oxlint `lint` config. The
 * override/plugin shapes are oxlint's own types (re-exported through
 * `vite-plus/lint`) so the fragment drops into `defineConfig` without
 * casts. */
export interface ArchLintFragment {
  jsPlugins: ExternalPluginEntry[];
  overrides: OxlintOverride[];
}

/** Rule-setting value accepted in override `rules` maps. */
type RuleSetting = "error" | "off" | ["error" | "off", ...unknown[]];

/** Build one override block; `rules` keys may be plugin rule ids
 * (`arch/<rule>`) which oxlint's generated rule map cannot express, so
 * the record is cast at the boundary. */
const ov = (files: string[], rules: Record<string, RuleSetting>): OxlintOverride =>
  ({ files, rules }) as unknown as OxlintOverride;

const compact = <T extends Record<string, unknown>>(obj: T): Partial<T> =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;

const uniq = (values: readonly string[]): string[] => [...new Set(values)];

/* ------------------------------------------------------------------ */
/* Glob helpers                                                        */
/* ------------------------------------------------------------------ */

const SRC_GLOB = "**/*.{ts,tsx}";
const TEST_GLOB = "**/*.test.{ts,tsx}";

const dirGlobs = (dirs: readonly string[], suffix: string): string[] =>
  dirs.map((dir) => `${dir}/${suffix}`);

const pkgGlob = (dir: string, names: readonly string[]): string =>
  `${dir}/{${names.join(",")}}/src/${SRC_GLOB}`;

const pkgTestGlob = (dir: string, names: readonly string[]): string =>
  `${dir}/{${names.join(",")}}/src/${TEST_GLOB}`;

/* ------------------------------------------------------------------ */
/* Consumer options                                                    */
/* ------------------------------------------------------------------ */

export interface ConsumerOptions {
  /** Module specifier oxlint resolves for the `arch` plugin
   * (default `"@physal/arch-lint"`). Override when the package is
   * installed under a different name/subpath. */
  pluginSpecifier?: string;

  /** Top-level dirs scanned by `arch/package-boundary` and
   * `arch/no-hardcoded-colors`: a relative import may not escape
   * `<dir>/<pkg>` and UI strings in these trees are held to theme
   * tokens (default `["packages", "plugins", "apps", "evals"]`). */
  sourceDirs?: string[];

  /** Package names under each source dir held to the strict port
   * boundary: no adapter/impl imports, no platform APIs, no provider
   * literals, tenant-scope enforced (default `[]` — opt in per repo). */
  portPackages?: string[];

  /** Dir holding plugin packages for `plugin-contract`,
   * `plugin-route-gate`, `plugin-api-route-gate`, `client-contract`
   * and `driver-contract` (default `"plugins"`). `null` disables the
   * plugin-tree overrides entirely. */
  pluginDir?: string | null;

  /** Extra globs folded into the port-boundary block (e.g. an
   * `evals` tree glob). */
  portExtraGlobs?: string[];
  /** Test globs relaxing the port-boundary block for the extras. */
  portExtraTestGlobs?: string[];

  /* --- rule option passthroughs (undefined → rule defaults) --- */

  /** Import scope resolved onto workspace sources by tenant-scope
   * (default `"@physal/"`). */
  importScope?: string;
  /** Package dirs tenant-scope maps `<scope><pkg>` onto
   * (default `["plugins", "packages"]`). */
  tenantPackageDirs?: string[];
  /** Package exporting the tenant-table factory
   * (default `"@physal/tenant"`). */
  tenantPackage?: string;
  /** Tenant-table factory function name (default `"tenantTable"`). */
  tableFactory?: string;
  /** Package exporting plugin entry factories
   * (default `"@physal/kernel"`). */
  kernelPackage?: string;
  /** Extra value imports allowed in client manifests (replaces the
   * rule's default allowlist when set). */
  clientAllowlist?: string[];
  /** Allowlist entries appended to the client-manifest allowlist. */
  clientExtraAllowlist?: string[];
  /** Package exporting the route-gate helpers
   * (default `"@physal/server-fns"`). */
  serverFnsPackage?: string;
  /** Router package whose bare route creators are banned in gated
   * route modules (default `"@tanstack/react-router"`). */
  routerPackage?: string;
  /** Driver-framework package for `arch/driver-contract`
   * (default `"driver-framework"`, suffix-matched). */
  driverFramework?: string;
  /** Extra provider-literal regex sources for `arch/provider-lockin`. */
  providerPatterns?: string[];
  /** Files exempt from `arch/provider-lockin`. */
  providerLockinExemptions?: string[];
  /** Import specifier patterns banned on port globs, on top of the
   * platform patterns and impl packages (default platform set:
   * `node:*`, `bun:*`, `deno:*`, `cloudflare:*`, `workerd:*`). */
  platformImportPatterns?: string[];
  /** Globals banned on port globs (default `["process", "Bun",
   * "Deno"]`). */
  platformGlobals?: string[];
  /** Scope prefix `implPackages` names resolve under
   * (default `importScope`). */
  implScope?: string;
  /** Package names banned from port globs — adapters/impls
   * (resolved as `<implScope><name>` and `<implScope><name>/**`). */
  implPackages?: string[];
  /** Extra raw import patterns banned on port globs (e.g. an
   * apps-tree glob). */
  implImportPatterns?: string[];
  /** Override the source globs `arch/no-hardcoded-colors` applies
   * to (default: every source dir). */
  uiSources?: string[];
  /** Test globs where `arch/no-hardcoded-colors` is off. */
  uiTests?: string[];
}

const DEFAULT_SOURCE_DIRS = ["packages", "plugins", "apps", "evals"];
const DEFAULT_PLUGIN_DIR = "plugins";
const DEFAULT_IMPORT_SCOPE = "@physal/";
const DEFAULT_PLATFORM_IMPORT_PATTERNS = ["node:*", "bun:*", "deno:*", "cloudflare:*", "workerd:*"];
const DEFAULT_PLATFORM_GLOBALS = ["process", "Bun", "Deno"];

const PLUGIN_SPECIFIER = "@physal/arch-lint";

const jsPluginsFor = (specifier = PLUGIN_SPECIFIER): ExternalPluginEntry[] => [
  { name: "arch", specifier },
];

/* ------------------------------------------------------------------ */
/* consumer()                                                          */
/* ------------------------------------------------------------------ */

/**
 * Consumer preset — wires all nine `arch/<rule>` rules as "error" on
 * the configured globs, with test exemptions "off" and the port/domain
 * platform/impl/provider restrictions folded into the same override
 * blocks.
 *
 * Pass the repo's own names: `portPackages` (port/domain packages),
 * `implPackages`/`implScope` (adapters), `kernelPackage`,
 * `serverFnsPackage`, `tenantPackage`, `providerPatterns`, etc. See
 * `ConsumerOptions`.
 */
export function consumer(options: ConsumerOptions = {}): ArchLintFragment {
  const sourceDirs = options.sourceDirs ?? DEFAULT_SOURCE_DIRS;
  const portPackages = options.portPackages ?? [];
  const pluginDir = options.pluginDir === undefined ? DEFAULT_PLUGIN_DIR : options.pluginDir;
  const portExtraGlobs = options.portExtraGlobs ?? [];
  const portExtraTestGlobs = options.portExtraTestGlobs ?? [];
  const importScope = options.importScope ?? DEFAULT_IMPORT_SCOPE;
  const platformImportPatterns = options.platformImportPatterns ?? DEFAULT_PLATFORM_IMPORT_PATTERNS;
  const platformGlobals = options.platformGlobals ?? DEFAULT_PLATFORM_GLOBALS;
  const implScope = options.implScope ?? importScope;

  /* Globs */

  const boundaryGlobs = dirGlobs(sourceDirs, SRC_GLOB);
  const boundaryTestGlobs = dirGlobs(sourceDirs, TEST_GLOB);
  // The package-boundary rule roots at <dir>/<pkg> — same dir set.
  const boundaryPackageDirs = uniq([...sourceDirs, ...(pluginDir === null ? [] : [pluginDir])]);

  const portGlobs = [
    ...sourceDirs.flatMap((dir) => (portPackages.length === 0 ? [] : [pkgGlob(dir, portPackages)])),
    ...(pluginDir === null ? [] : [`${pluginDir}/${SRC_GLOB}`]),
    ...portExtraGlobs,
  ];
  const portTestGlobs = [
    ...sourceDirs.flatMap((dir) =>
      portPackages.length === 0 ? [] : [pkgTestGlob(dir, portPackages)],
    ),
    ...(pluginDir === null ? [] : [`${pluginDir}/${TEST_GLOB}`]),
    ...portExtraTestGlobs,
  ];

  const uiSources = options.uiSources ?? boundaryGlobs;
  const uiTests = options.uiTests ?? boundaryTestGlobs;

  /* Rule option objects (undefined keys dropped → rule defaults) */

  const tenantScopeOpts = compact({
    importScope: options.importScope,
    tenantPackageDirs: options.tenantPackageDirs,
    tenantPackage: options.tenantPackage,
    tableFactory: options.tableFactory,
  });
  const providerLockinOpts = compact({ patterns: options.providerPatterns });
  const pluginContractOpts = compact({ kernelPackage: options.kernelPackage });
  const clientContractOpts = compact({
    kernelPackage: options.kernelPackage,
    allowlist: options.clientAllowlist,
    extraAllowlist: options.clientExtraAllowlist,
  });
  const routeGateOpts = compact({
    helperModule: options.serverFnsPackage,
    routerPackage: options.routerPackage,
  });
  const driverContractOpts = compact({ frameworkPackage: options.driverFramework });
  const packageBoundaryOpts = { packageDirs: boundaryPackageDirs };

  /* Import restrictions on port globs */

  const implPatterns = [
    ...uniq(options.implPackages ?? []).flatMap((name) => [
      `${implScope}${name}`,
      `${implScope}${name}/**`,
    ]),
    ...(options.implImportPatterns ?? []),
  ];
  const restrictedImports = [...implPatterns, ...platformImportPatterns];

  /* Overrides */

  const overrides: OxlintOverride[] = [];

  if (portGlobs.length > 0) {
    overrides.push(
      ov(portGlobs, {
        "no-restricted-imports": ["error", { patterns: restrictedImports }],
        "no-restricted-globals": [
          "error",
          ...platformGlobals.map((name) => ({
            name,
            message: `${name} is runtime-specific; inject config via ports/layers`,
          })),
        ],
        "arch/provider-lockin": ["error", providerLockinOpts] as RuleSetting,
        "arch/tenant-scope": ["error", tenantScopeOpts] as RuleSetting,
      }),
      ov(portTestGlobs, {
        "no-restricted-imports": ["error", { patterns: implPatterns }],
        "no-restricted-globals": "off",
        "arch/provider-lockin": "off",
        "arch/tenant-scope": "off",
      }),
    );
  }

  overrides.push(
    ov(boundaryGlobs, {
      "arch/package-boundary": ["error", packageBoundaryOpts],
    }),
    ov(uiSources, { "arch/no-hardcoded-colors": "error" }),
    ov(uiTests, { "arch/no-hardcoded-colors": "off" }),
  );

  if ((options.providerLockinExemptions ?? []).length > 0) {
    overrides.push(ov([...options.providerLockinExemptions!], { "arch/provider-lockin": "off" }));
  }

  if (pluginDir !== null) {
    overrides.push(
      ov([`${pluginDir}/*/src/index.ts`, `${pluginDir}/*/src/client.ts`], {
        "arch/plugin-contract": ["error", pluginContractOpts],
      }),
      ov([`${pluginDir}/*/src/routes/**/*.{ts,tsx}`], {
        "arch/plugin-route-gate": ["error", routeGateOpts],
      }),
      ov([`${pluginDir}/*/src/api-routes/**/*.{ts,tsx}`], {
        "arch/plugin-api-route-gate": ["error", routeGateOpts],
      }),
      ov([`${pluginDir}/*/src/client.ts`], {
        "arch/client-contract": ["error", clientContractOpts],
      }),
      ov(
        uniq([...sourceDirs, pluginDir]).map((dir) => `${dir}/**/*.ts`),
        { "arch/driver-contract": ["error", driverContractOpts] },
      ),
    );
  } else {
    overrides.push(
      ov(
        sourceDirs.map((dir) => `${dir}/**/*.ts`),
        {
          "arch/driver-contract": ["error", driverContractOpts],
        },
      ),
    );
  }

  return { jsPlugins: jsPluginsFor(options.pluginSpecifier), overrides };
}

/* ------------------------------------------------------------------ */
/* physal() — this repo's own layout                                    */
/* ------------------------------------------------------------------ */

/**
 * Packages held to the strict port boundary in this repo: the `*-port`
 * packages plus the platform/infra libs below the plugin system.
 * Adapters (`*-transport-*`, `db-sqlite`, `scheduler-do`, `db-testing`)
 * and tooling (`vite`, `arch-lint`) are deliberately excluded.
 */
const PHYSAL_PORT_PACKAGES = [
  "authz",
  "codegen",
  "config",
  "cron-port",
  "crypto",
  "db",
  "dsl",
  "i18n",
  "jobs-port",
  "json-schema",
  "media",
  "outbox",
  "pubsub-port",
  "queues-port",
  "scheduler-port",
  "seed",
  "statemachine",
  "tenant",
] as const;

/** Adapter/implementation packages ports may never import. */
const PHYSAL_IMPL_PACKAGES = [
  "db-sqlite",
  "db-testing",
  "jobs-transport-redis",
  "pubsub-transport-redis",
  "scheduler-do",
] as const;

/**
 * Physal preset — `packages/*` layout, `@physal/` scope, `tenantTable`
 * tenancy, no plugin tree yet (`pluginDir: null` — plugin-* rules stay
 * registered but get no globs until a `plugins/` dir exists).
 */
export function physal(
  options: Omit<ConsumerOptions, "sourceDirs" | "pluginDir"> = {},
): ArchLintFragment {
  return consumer({
    sourceDirs: ["packages"],
    portPackages: [...PHYSAL_PORT_PACKAGES],
    pluginDir: null,
    tenantPackageDirs: ["packages"],
    importScope: "@physal/",
    implScope: "@physal/",
    implPackages: [...PHYSAL_IMPL_PACKAGES],
    ...options,
  });
}

/* ------------------------------------------------------------------ */
/* ui() — color rule only, for UI repos                                 */
/* ------------------------------------------------------------------ */

export interface UiPresetOptions {
  /** Source globs the color rule applies to. */
  sources?: string[];
  /** Test globs where the color rule is off. */
  tests?: string[];
  /** Module specifier for the plugin (see ConsumerOptions). */
  pluginSpecifier?: string;
}

const DEFAULT_UI_SOURCES = [
  "src/**/*.{ts,tsx}",
  "packages/**/*.{ts,tsx}",
  "stories/**/*.{ts,tsx}",
  "*.stories.*",
];

const DEFAULT_UI_TESTS = ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"];

/**
 * UI preset — enables only `arch/no-hardcoded-colors` for UI repos
 * (e.g. design-system packages): palette utilities, arbitrary color
 * values and literal white/black fills bypass theme tokens.
 */
export function ui(options: UiPresetOptions = {}): ArchLintFragment {
  const sources = options.sources ?? DEFAULT_UI_SOURCES;
  const tests = options.tests ?? DEFAULT_UI_TESTS;
  return {
    jsPlugins: jsPluginsFor(options.pluginSpecifier),
    overrides: [
      ov(sources, { "arch/no-hardcoded-colors": "error" }),
      ov(tests, { "arch/no-hardcoded-colors": "off" }),
    ],
  };
}

/** Preset namespace — `arch.physal()`, `arch.consumer()`, `arch.ui()`. */
export const arch = { physal, consumer, ui };

export default arch;
