---
url: /physal/explanation/decisions.md
---
# Decisions

ADR-lite: decision → alternatives → consequence.

## Framework, not library

**Decision:** physal ships host harnesses (`apps/web`, `apps/cli`)
and a Vite plugin; consumers configure, they don't assemble.

**Alternatives:** publish only `@physal/*` libs and let each app
wire kernel/plugins by hand.

**Consequence:** less per-app boilerplate and one supported wiring
path; the framework owns upgrade cadence. Consumers still keep full
control via `physal.config.ts` and `localPlugins`.

## physal.config.ts as the single config

**Decision:** one pure-TS config file shared by Vite, codegen, tsc,
drizzle-kit, vitest, and the jobs worker.

**Alternatives:** Vite-only config; per-tool configs.

**Consequence:** every toolchain leg sees the identical plugin set;
no drift between dev and codegen. Cost: config can't express
Vite-only options (those stay in `vite.config.ts`).

## Real `.physal/*.gen.ts` + virtual modules

**Decision:** codegen emits real files; Vite additionally serves
`virtual:physal/*` for runtime wiring.

**Alternatives:** virtual-only modules; committed generated files.

**Consequence:** drizzle-kit/tsc/vitest resolve real paths without a
running dev server; virtual modules keep runtime wiring fresh.
Generated files stay gitignored — deterministic, never hand-edited.

## Explicit plugin lists over filesystem globbing

**Decision:** `plugins: [...]` in physal.config.ts is the
composition boundary; `localPlugins` glob covers repo-local plugins.

**Alternatives:** scan `node_modules/@physal/*` or a plugins/
directory automatically.

**Consequence:** tree-shaking is honest — unlisted packages are
never resolved or bundled. Local plugins keep the ergonomics of a
glob without giving up explicitness for published ones.

## One distribution package (`@physal/framework`) over per-package git deps

**Decision:** the repo distributes as a single package — root
`package.json` (`@physal/framework`) whose `exports` map covers every
`packages/<name>` subpath. Consumers install one git-tag dep and
import `@physal/framework/<name>`.

**Alternatives:** per-package `@physal/*` git-tag deps; npm
registry publishing; per-package tarballs on release assets.

**Consequence:** proven to work with bun/npm git deps today (the
Phase-0 smoke test showed workspace members are NOT resolvable via
`github:` deps — oven-sh/bun#15506). One version for the whole
framework; `"sideEffects": false` + granular subpath exports keep
tree-shaking honest. If per-package versioning is ever needed, the
escape hatch is registry publishing — import specifiers would move
from `@physal/framework/<name>` to `@physal/<name>`.
