---
url: /physal/reference/packages.md
---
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

`platform`, `server-fns` (+ `testing`), `admin-store`, `dev-node`, `app-host` (see below).

## Migrated — eval substrate

`eval-core` — suite/runner machinery, `LlmPort`/`DecisionsPort`/
`EvalPort` contracts, batch/calibrate/report. Service keys are
namespaced `@physal/eval-core/*`.

## Migrated — plugins, wave P1 (foundation)

`audience`, `audit`, `builder-blocks`, `dashboard`, `document-store`,
`error-page`, `fonts`, `forms`, `groups`, `i18n-plugin`, `middleware`,
`not-found-page`, `platform-header`, `portal`, `pubsub`, `rbac-plugin`,
`site`, `tenant-plugin`, `verify-email`, `views`.

## Migrated — plugins, wave P2

`invites`, `vault`, `kv`, `machines`, `manager`, `cron`, `theme`, `api`,
`image`, `integrity`, `rich-text`, `schemas`, `templates`, `layouts`,
`plugin-pipeline`, `triggers`, `wizards`, `pages`, `site-builder`,
`flows`, `ai-model`, `ai-prompt`.

## Migrated — plugins, wave P3 (edge-severed)

`users`, `auth-plugin`, `sign-in-page`, `notifications`, `jobs`,
`credentials` — clinical edges severed (doctor login moved out,
patient-scope audit feed dropped, clinical probe sections removed).

## Migrated — composition root

`app-host` — generic `buildApp`/`BuildAppSpec`/`AppEnv`/`AppOptions`,
`discoverClientPlugins`, dispatch/chrome/pages/boundaries/plugin-state
machinery. Product keeps `createApp`/`defaultDrivers`/globs and
clinical drivers.

## Stays in the consumer (by design)

Clinical packages & plugins (patients, consultations, doctors,
clinician, agenda, patient-*, secretaries, pipeline-transcript,
transcription-*, eval-persona/validator, dev-capture-test), the
eval-consultation-bound adapter layer (`ai-adapter-*`, `ai-bridge`,
`eval-adapter-*`, `eval-cli`, `orchestrator-ai`), `llm-eval`,
`storage-dataset`, `transcription-asr/tts` plugins, and
consumer-specific drivers/`physal.config.ts` wiring.
