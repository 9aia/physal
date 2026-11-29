# Packages

Reference for the physal workspace — consumers import `@physal/framework/<name>` subpaths. Generated reference pages
(cli/config/crate maps) join this section as `cypera.toml`
generators come online.

## Scaffolded

| package | role |
| --- | --- |
| `@physal/framework/config` | `physal.config.ts` contract — `PhysalConfig` types, `definePhysalConfig`, `loadPhysalConfig` |
| `@physal/framework/codegen` | `.physal/*.gen.ts` emitters + plugin-specifier resolution shared by `physal gen` and `@physal/framework/vite` |
| `@physal/framework/vite` | `physal()` Vite plugin — config load, file emit, `virtual:physal/*` modules |
| `@physal/framework/arch-lint` | oxlint architecture rules — `arch.physal()` / `arch.consumer()` / `arch.ui()` presets |
| `apps/cli` | `physal` bin — `physal gen` (workspace member, not a framework export) |
| `apps/web` | reference host harness proving the wiring (private) |

## Migrated — foundation (waves A1–A2)

Pure contracts and leaf infrastructure: `dsl`, `json-schema`,
`statemachine`, `seed`, `authz`, `cron-port`, `crypto` (+ `aead`,
`cipher`, `digest`, `keyring`, `secret-keyring` subpaths), `db`
(+ `schema`, `table`, `testing`), `i18n`, `media`, `pubsub-port`,
`queues-port` (+ `testing`).

## Migrated — persistence & transport (wave B1)

`db-sqlite` (+ `migrate`), `db-testing`, `tenant` (+ `schema`,
`selector`, `testing`), `jobs-port`, `scheduler-port`, `scheduler-do`,
`outbox`, `jobs-transport-redis`, `pubsub-transport-redis`.

## Migrated — registry core (wave B2)

`kernel` (plugin contract, registries, contribution slots),
`driver-framework` (discovery + topo ordering), `pipeline`,
`orchestrator` (incl. durable engine), `notifications-port`.

## Migrated — edge adapters & authz (wave B3)

`auth` (+ `schema`), `auth-better` (+ `client`), `rbac` (+ `vocabulary`),
`crypto-stub`, `captcha`, `captcha-stub`, `captcha-turnstile`,
`email`, `email-cloudflare`, `email-smtp` (+ `node-connect`),
`email-stub`, `observability` (+ `client`, `metrics`),
`observability-edge`, `observability-otlp`, `vault-keyring`, `builder`,
`calendar`.

## Migrated — host layer (wave B4)

`platform`, `server-fns` (+ `testing`), `admin-store`, `dev-node`.

## Migrated — eval substrate

`eval-core` — suite/runner machinery, `LlmPort`/`DecisionsPort`/
`EvalPort` contracts, batch/calibrate/report. Service keys are
namespaced `@physal/eval-core/*`.

## Planned (remaining waves)

- **AI adapters** — `ai-bridge`, `ai-adapter-acp/node/openai`,
  `orchestrator-ai`, `eval-adapter-*`, `eval-cli` (pending the ACP
  wire-contract extraction from the consumer eval pack)
- **Composition root** — `app-host` (becomes the generic
  `buildApp` once plugins land)
- **Plugins** — auth, users, groups, rbac, tenant, portal, audit,
  vault, kv, i18n, notifications, pages, forms, jobs, queue, cron,
  machines, ai-model, ai-prompt, document-store, …
- **UI** — `@physal/framework/ui` (+ `apps/storybook`)
