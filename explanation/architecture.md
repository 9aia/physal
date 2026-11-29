---
url: /physal/explanation/architecture.md
---
# Architecture

Physal is a framework: a consumer app declares its composition in
`physal.config.ts`, and the `physal()` Vite plugin turns that
declaration into a working application — registry, routes, schema,
i18n, and runtime wiring — with only the listed plugins bundled.

## The mental model

```
physal.config.ts          consumer's single source of truth
        │
        ├─ @physal/framework/vite   dev/build: emit .physal/*.gen.ts +
        │                 virtual:physal/* runtime modules
        ├─ physal gen     same emitters, outside Vite (CI, tsc,
        │                 drizzle-kit, vitest, jobs worker)
        └─ apps/*         host harnesses (web, cli, storybook)
```

## Layers

* **Kernel** — app boot, plugin registry, contribution merge.
  Plugins declare `requiredDeps`/`optionalDeps` on concern-level ids;
  the registry topo-sorts and instantiates them.
* **Ports & adapters** (`packages/`) — infra below the plugin
  system: db, auth, authz, email, jobs, queues, crypto, i18n,
  observability. Plugins consume ports; adapters bind at the edge
  (`drivers` in physal.config.ts).
* **Plugins** (`packages/plugin-*`) — registry citizens contributing
  schema/services/routes/nav/chrome/pages. Generic only: no product
  domain, no foreign-org imports.
* **UI** (`@physal/framework/ui` + `apps/storybook`) — the design system;
  consumers theme it, they don't fork it.
* **Codegen** (`@physal/framework/codegen`) — real `.physal/*.gen.ts` files so
  non-Vite tools (drizzle-kit, tsc, vitest) see the same graph.

## Tree-shaking boundary

`"sideEffects": false` on every publishable package + per-package
`@physal/*` exports mean importing one plugin never pulls siblings.
The declared `plugins` list *is* the boundary — unlisted packages
are never resolved.

## Where it sits

Physal is the **process/interface** layer of the 9aia stack: it turns
a config into a running app. It sits above tamias (distribution)
and below product repos (domains) — see `projects.yaml`.
