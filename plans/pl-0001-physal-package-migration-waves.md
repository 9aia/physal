+++
id = "PL-001"
title = "physal package migration waves"
status = "done"
created = "2026-11-29"
priority = "med"
+++

# physal package migration waves

Status: **done** · Created: 2026-11-29

## Phases

- [x] Phase 1 — foundation + infra ports (waves A1–A2, B1–B3): kernel, db*, auth*, crypto*,
      email*, captcha*, observability*, transports, tenant, rbac port — `a5c7841`, `14f2dad`,
      `9cc1aed`, `477f718`
- [x] Phase 2 — host layer + eval-core + plugins + ui (waves B4, P1–P3): app-host, eval-core,
      51 generic plugins, `@physal/ui`, arch-lint — `4a7886a`…`f0a7bd0`
- [x] Phase 3 — consumer fixes: registry augment specifiers → `@physal/framework/*`
      (`f77d549`, tag v0.3.1), selective `emitDbSchemaGen` + `/schema` exports (`a62a58e`)

Stays in ktbhealth/product by design: clinical packages/plugins, eval-consultation-bound
adapters (ai-adapter-*, eval-adapter-*, eval-cli, orchestrator-ai, ai-bridge), llm-eval,
storage-dataset, transcription-asr/tts.
