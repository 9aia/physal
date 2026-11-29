# physal — agent/dev map

Plugin-driven application framework: Effect-TS services behind ports,
adapters at the edge, registry plugins contributing
schema/services/routes/nav/chrome/pages, all composed by the
`physal()` Vite plugin from a consumer's `physal.config.ts`.

<!-- myco:agent-awareness -->

## Agent awareness

- Session start / any work discussion: run `myco status --prompt`
  before proposing next steps — know the board first.
- User describes new work → offer to capture it (`myco todo add`,
  `issue new`, `proposal new`). Don't wait to be asked.
- Picking up a task: `myco resume <ID>` is the briefing.
- Wrapping up: `myco handoff <ID>` anything resumable; keep statuses
  honest (claimed → in-progress → blocked/done).

<!-- /myco:agent-awareness -->

<!-- sturn:agent-awareness -->

## Sturn awareness

- **No PRs.** The pushed branch/commit is the deliverable; review
  streams continuously (sturn WAL), merge is a human/sturn call.
- sturn-wired repo (`sturn.toml` present): `sturn claim "<glob>"
  --ws <ws>` _before_ edits — claims surface conflicts in ms.
- Ops via `sturn write|rename|delete`; `sturn snap` folds the ws
  into a real commit; `sturn push` publishes heads + refs/sturn/*.
- `sturn leave` on exit — drops the actor's claims.

<!-- /sturn:agent-awareness -->

## Layout

```
packages/    @physal/* workspace libs — kernel, ports, adapters,
             plugins, ui, vite plugin, arch-lint
apps/web     reference host harness (composition-root example)
apps/cli     `physal` bin — `physal gen` codegen entry
apps/storybook  @physal/ui component catalog
workflows/   gate.yaml — the bupha/peregrin CI gate
scripts/     repo scripts (docs-check etc.)
docs/        VitePress site — orphan `docs` branch worktree
project/    myco ledger — orphan `project` branch worktree
```

## Commands

```bash
bun install
bun run check    # vp check — fmt + lint + typecheck
bun run test     # vp test — vitest
bun run build    # vp build
bun run gen      # physal gen — emit .physal/*.gen.ts in consumers
```

## Conventions

- English everywhere (code, comments, commit messages).
- Domain logic as Effect services behind ports; adapters at the edge.
- `packages/` = infra below the plugin system (ports, adapters,
  drivers). `plugins/` inside `packages/` = registry citizens —
  they contribute tables/services/routes/nav/chrome/pages and can add
  capabilities other plugins consume (`requiredDeps`/`optionalDeps`
  on concern-level plugin ids, never package names).
- Packages are published as `@physal/<name>` with
  `"sideEffects": false` and granular exports — consumers must be
  able to import one plugin without pulling the rest. Verify with
  the tree-shake check in the gate.
- **Zero foreign-org deps**: physal never imports `@ktbhealth/*`,
  KTB clinical terms, or product-specific code. `@physal/arch-lint`
  enforces this; consumers extend it with their own rules.
- Config is pure TypeScript: `physal.config.ts` is the single source
  of truth shared by `@physal/vite`, `physal gen`, drizzle-kit,
  tsc, and vitest — never Vite-only config.
- Codegen emits real files under `.physal/` (drizzle-kit/tsc need
  real paths); Vite virtual modules handle runtime wiring only.
  Generated files are never hand-edited.
- Tests: vitest; the repo-wide coverage gate is 100% — scope runs
  per package (`cd <pkg> && bunx vitest run`).
- Commits carry `Item: T-NNN` trailers when they implement a ledger
  item (myco `project/` worktree).

## Boundary

Physal owns the generic platform: kernel, plugin runtime, infra
ports/adapters, generic plugins, `@physal/ui`, codegen, and the host
harnesses. It does **not** own product domains — clinical templates,
KTB brand tokens, tenant data, or product eval datasets live in the
consuming repo.

## Docs

`docs/` is a VitePress worktree on the orphan `docs` branch
(`vitepress-theme-9aia`, Diátaxis, `cypera check`). Deploys to
`https://9aia.com/physal/` via the docs-deploy bundle once the repo
exists on GitHub.

## Specs

`specs/<name>.toml` is this repo's mimus-standard conformance spec —
approval-gated. Any change requires a live org proposal
(`proposal-NNNN`, status open|done) referenced in the spec header or
commit range, and no coverage regression vs merge-base. Guard:
workspace `../../scripts/spec-guard.py`; sweep:
`../../scripts/standard.sh`; regenerate coverage only via
`../../scripts/gen-repo-specs.py`.
