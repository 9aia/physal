/**
 * Export port — the structural slice of a domain "record exporter" the
 * server runtime needs, decoupled from any clinical/interop package.
 *
 * The composition root wires concrete exporters (standard-specific
 * serializers living in the consuming repo); plugins and routes only
 * ever see this port through `ServerRuntime.recordExporters`.
 *
 * Method-style `render` parameters are bivariant under
 * `strictFunctionTypes`, so a concrete exporter whose `render` takes a
 * narrower input type and richer options remains assignable to
 * {@link RecordExporterPort} without casts.
 */

/** Injected sources of non-determinism for a render pass. */
export interface RecordExportOptions {
  /** Fresh RFC 4122 UUID (defaults to `crypto.randomUUID` in concrete exporters). */
  readonly uuid?: () => string;
}

/** A standard-specific serializer of a domain record. */
export interface RecordExporterPort {
  /** Export format id — an opaque string key into `recordExporters`. */
  readonly format: string;
  /** Response media type, e.g. "application/fhir+json". */
  readonly mediaType: string;
  /** Download file suffix, e.g. "fhir-r4.json". */
  readonly fileSuffix: string;
  /** Serialize the record as the standard's document. */
  render(input: unknown, options?: RecordExportOptions): string;
}
