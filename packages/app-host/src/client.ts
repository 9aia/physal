import { discoverPlugins, orderPlugins } from "../../driver-framework/src/index.ts";
import type { Plugin } from "../../kernel/src/index.ts";

import { collectBoundaries } from "./boundaries.ts";
import { classifyDispatchTarget, type DispatchTarget } from "./dispatch.ts";
import { collectPages, collectPortals } from "./pages.ts";

/**
 * Client-safe plugin registry helpers. There is no filesystem glob
 * here — plugin discovery is the consumer's job (its own
 * `import.meta.glob` over `plugins/<pkg>/src/client.ts` plus explicit
 * infra/plugin modules). This module provides the two generic steps:
 * turning the discovered module map into a topo-sorted registry, and
 * deriving the path-keyed page/portal/boundary collections the route
 * dispatchers consume.
 *
 * Each client manifest carries only what the browser bundle may see
 * (nav/panel/landing contributions; no tables, services, Layers, CQRS
 * groups or page loader/guard Effects).
 */

/** Discover + topo-sort client plugin modules — same contract as the
 * server registry discovery, over whatever module map the consumer's
 * glob produced. */
export const collectClientPlugins = (modules: Record<string, unknown>): readonly Plugin[] =>
  orderPlugins(discoverPlugins(modules));

/** Everything the client route dispatchers need, derived once from a
 * client registry — the registry is static per bundle, so consumers
 * compute this at module scope. */
export interface ClientRegistry {
  /** Every contributed page by path (first in topo order wins). */
  readonly pages: ReturnType<typeof collectPages>["pages"];
  /** App-shell pages only — the root `/$` splat dispatches through
   * this map. */
  readonly appPages: ReturnType<typeof collectPages>["appPages"];
  /** Portal pages only — the /platform index/`$` routes and the
   * /portal/$instance splat dispatch through this map. */
  readonly portalPages: ReturnType<typeof collectPages>["portalPages"];
  /** Every contributed portal instance, in topo order — the portal
   * shells and the switcher resolve descriptors from this. */
  readonly portalInstances: ReturnType<typeof collectPortals>;
  /** Root-splat dispatch classification bound to this registry's
   * portal instances (see {@link classifyDispatchTarget}). */
  readonly dispatchTarget: (path: string) => DispatchTarget;
  /** Every contributed router boundary (404/error), in topo order —
   * select the live winner per kind with selectNotFoundBoundary /
   * selectErrorBoundary once the enabled id set is known. */
  readonly boundaryEntries: ReturnType<typeof collectBoundaries>;
}

export const makeClientRegistry = (plugins: readonly Plugin[]): ClientRegistry => {
  const { pages, appPages, portalPages } = collectPages(plugins);
  const portalInstances = collectPortals(plugins);
  return {
    pages,
    appPages,
    portalPages,
    portalInstances,
    dispatchTarget: (path: string): DispatchTarget => classifyDispatchTarget(path, portalInstances),
    boundaryEntries: collectBoundaries(plugins),
  };
};

// Registry-derived helpers: pure functions over a plugin list,
// re-exported so apps consume one client entry.
export * from "./app-dispatch.tsx";
export * from "./boundaries.ts";
export * from "./chrome.ts";
export * from "./dispatch.ts";
export * from "./i18n-keys.ts";
export * from "./login-tiles.ts";
export * from "./namespaces.ts";
export * from "./pages.ts";
export * from "./plugin-state.ts";
export * from "./portal-chrome.tsx";
