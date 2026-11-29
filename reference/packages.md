# Packages

Reference for the physal workspace — consumers import `@physal/framework/<name>` subpaths. Generated reference pages
(cli/config/crate maps) join this section as `cypera.toml`
generators come online.

## Scaffolded

| package | role |
| --- | --- |
| `@physal/framework/config` | `physal.config.ts` contract — `PhysalConfig` types, `definePhysalConfig`, `loadPhysalConfig` |
| `@physal/framework/codegen` | `.physal/*.gen.ts` emitters shared by `physal gen` and `@physal/framework/vite` |
| `@physal/framework/vite` | `physal()` Vite plugin — config load, file emit, `virtual:physal/*` modules |
| `apps/cli` | `physal` bin — `physal gen` (workspace member, not a framework export) |
| `apps/web` | reference host harness proving the wiring (private) |

## Planned (migration waves)

- **Kernel & runtime** — `@physal/framework/kernel`, `@physal/framework/app-host`,
  `@physal/framework/platform`, `@physal/framework/server-fns`, `@physal/framework/admin-store`
- **Infra ports/adapters** — db, auth, authz, rbac, tenant, crypto,
  email, captcha, i18n, observability, jobs, queues, pubsub, cron,
  scheduler, outbox, notifications, media, builder, seed, calendar
- **Orchestration & AI substrate** — pipeline, orchestrator,
  ai-bridge, ai-adapter-*, eval-core, eval-adapter-*, eval-cli
- **Plugins** — auth, users, groups, rbac, tenant, portal, audit,
  vault, kv, i18n, notifications, pages, forms, jobs, queue, cron,
  machines, ai-model, ai-prompt, document-store, …
- **UI** — `@physal/framework/ui` (+ `apps/storybook`)
- **Tooling** — `@physal/framework/arch-lint`
