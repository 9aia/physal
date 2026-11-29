import * as Context from "effect/Context";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";

import { I18N_MANIFEST, type I18nManifestShape } from "../../i18n/src/index.ts";

import type { BaselineEntry } from "./baseline.ts";

/**
 * Consumer-injected i18n catalog data. @physal/i18n ships EMPTY
 * generated files (no product catalog is baked into the framework),
 * so the manifest contract and baseline seed dataset arrive through
 * this service — provided via `coreLayers` at app composition (or any
 * layer the runtime/admin/request effects can see).
 *
 * Consumers generate their own `manifest.gen`/`baseline.gen` (same
 * shapes as @physal/i18n's subpaths) and provide:
 *
 *   Layer.succeed(I18nCatalogSource, {
 *     manifest: I18N_MANIFEST,
 *     loadBaseline: () => Promise.resolve(I18N_BASELINE),
 *   })
 *
 * Absence is legal everywhere it is read (`Effect.serviceOption`):
 * the shipped empty gen files are the defaults, which simply means
 * "no manifest entries / no baseline rows".
 */
export interface I18nCatalogSourceShape {
  /** Code-side key/param contract per namespace — feeds
   * `i18nManifestHash` drift checks (baseline registration + admin
   * coverage) and the `paramsFor` manifest fallback. */
  readonly manifest: I18nManifestShape;
  /** Lazy baseline loader for the runtime seed — invoked only when
   * `i18n_namespaces` is empty, so populated databases never pay for
   * the seed chunk. */
  readonly loadBaseline: () => Promise<readonly BaselineEntry[]>;
}

export class I18nCatalogSource extends Context.Service<I18nCatalogSource, I18nCatalogSourceShape>()(
  "@physal/i18n-plugin/I18nCatalogSource",
) {}

/** Default when no consumer source is provided: the shipped (empty)
 * gen manifest. The baseline default lives in runtime.ts next to the
 * lazy import it wraps. */
export const defaultI18nManifest = (): I18nManifestShape =>
  I18N_MANIFEST as unknown as I18nManifestShape;

/** Resolve the effective manifest from an optional service lookup. */
export const manifestFromSource = (
  source: Option.Option<I18nCatalogSourceShape>,
): I18nManifestShape => (Option.isSome(source) ? source.value.manifest : defaultI18nManifest());

/** Convenience layer for consumers/tests:
 * `I18nCatalogSourceLive({ manifest: I18N_MANIFEST, loadBaseline })`. */
export const i18nCatalogSourceLive = (
  source: I18nCatalogSourceShape,
): Layer.Layer<I18nCatalogSource> => Layer.succeed(I18nCatalogSource, source);
