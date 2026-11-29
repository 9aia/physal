# Packages

Reference for the `@physal/*` workspace. Generated reference pages
(cli/config/crate maps) join this section as `cypera.toml`
generators come online.

## Scaffolded

| package | role |
| --- | --- |
| `@physal/config` | `physal.config.ts` contract — `PhysalConfig` types, `definePhysalConfig`, `loadPhysalConfig` |
| `@physal/codegen` | `.physal/*.gen.ts` emitters shared by `physal gen` and `@physal/vite` |
| `@physal/vite` | `physal()` Vite plugin — config load, file emit, `virtual:physal/*` modules |
| `@physal/cli` (`apps/cli`) | `physal` bin — `physal gen` |
| `@physal/web-harness` (`apps/web`) | reference host app proving the wiring |

## Planned (migration waves)

- **Kernel & runtime** — `@physal/kernel`, `@physal/app-host`,
  `@physal/platform`, `@physal/server-fns`, `@physal/admin-store`
- **Infra ports/adapters** — db, auth, authz, rbac, tenant, crypto,
  email, captcha, i18n, observability, jobs, queues, pubsub, cron,
  scheduler, outbox, notifications, media, builder, seed, calendar
- **Orchestration & AI substrate** — pipeline, orchestrator,
  ai-bridge, ai-adapter-*, eval-core, eval-adapter-*, eval-cli
- **Plugins** — auth, users, groups, rbac, tenant, portal, audit,
  vault, kv, i18n, notifications, pages, forms, jobs, queue, cron,
  machines, ai-model, ai-prompt, document-store, …
- **UI** — `@physal/ui` (+ `apps/storybook`)
- **Tooling** — `@physal/arch-lint`
