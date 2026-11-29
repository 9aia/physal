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

## Multi-package `@physal/*` over one bundled package

**Decision:** workspace packages with granular exports and
`"sideEffects": false`, distributed via git-tag deps.

**Alternatives:** single `@physal/framework` bundle.

**Consequence:** consumers pay only for what they import; packages
version independently. Cost: interdependent git-tag installs must
be proven (Phase 0 smoke test) since `workspace:*` doesn't survive
publishing untouched.
