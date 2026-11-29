---
url: /physal/explanation/boundaries.md
---
# Boundaries

What physal owns — and what it deliberately doesn't.

## Owns

* Kernel, plugin registry, contribution merge.
* Generic infra ports and adapters (db, auth, email, jobs, i18n,
  observability, crypto…).
* Generic plugins — anything not tied to a product domain.
* `@physal/framework/ui` and its storybook.
* Codegen (`physal gen`, `.physal/*.gen.ts`) and the `physal()`
  Vite plugin.
* Host harnesses (`apps/web`, `apps/cli`, `apps/storybook`).
* `@physal/framework/arch-lint` — the generic boundary ruleset.

## Doesn't own

* **Product domains** — clinical templates, tenant data, eval
  datasets, brand tokens. Those live in the consuming repo.
* **Foreign-org code** — physal never imports `@ktbhealth/*` or any
  consumer package; arch-lint + the gate's grep enforce zero-leak.
* **Deployment** — hosts deploy their own apps; physal ships the
  harness, not the infra.
* **Secrets** — credentials resolve through cuora refs at runtime;
  nothing secret lives in the repo.

## Neighbors

* **tamias** — distributes physal packs/releases.
* **tarsi** — the release plane (tags, changelogs).
* **bupha/peregrin** — CI gate (`workflows/gate.yaml`).
* **myco/sturn/kuda** — ledger, coordination, code-map.
* **Consuming repos** (e.g. `ktbhealth/product`) — declare
  `physal.config.ts`, keep their domains, extend arch-lint.
