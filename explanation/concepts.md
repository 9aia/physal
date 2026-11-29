---
url: /physal/explanation/concepts.md
---
# Concepts

Domain vocabulary used across physal docs and code.

* **physal.config.ts** — the consumer's composition file: plugin
  list, local-plugin glob, drivers, theme, outDir. Pure TS, shared
  by every toolchain leg.
* **Plugin** — a registry citizen identified by a concern-level id
  (`auth.session`, `patients.services`). Contributes schema,
  services, routes, nav, chrome, or pages; declares
  `requiredDeps`/`optionalDeps` on other plugin ids.
* **Port** — an Effect service interface for infrastructure (db,
  email, jobs). Domain code depends on the port, never the adapter.
* **Adapter** — the edge implementation of a port (sqlite, smtp,
  redis). Bound via `drivers` in physal.config.ts.
* **Driver** — the app's adapter composition module: which concrete
  implementations back which ports.
* **Registry** — the runtime plugin graph: topo-sorted plugin
  instances plus their merged contributions.
* **Composition root** — the generated module that builds the app
  from the registry (`.physal/composition.gen.ts` +
  `virtual:physal/*`).
* **physal()** — the Vite plugin factory from `@physal/framework/vite`.
* **physal gen** — the CLI verb that runs the same emitters as the
  Vite plugin outside a dev server.
* **.physal/** — the generated-file directory (`plugins.gen.ts`,
  `composition.gen.ts`, later schema/i18n/route emitters).
