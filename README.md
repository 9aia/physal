# physal

A plugin-driven application framework for Effect-TS on Vite —
packages, plugins, and host apps composed from a single
`physal.config.ts`.

Physal is a **framework**, not a library: it ships the kernel, the
plugin runtime, generic infrastructure ports and adapters, a UI kit,
codegen, and the `physal()` Vite plugin that wires a consumer app
together from an explicit plugin list — tree-shakeable by
construction (`"sideEffects": false`, subpath exports on the
single `@physal/framework` distribution package).

## Quickstart

```bash
bun install
bun run check   # fmt + lint + typecheck
bun run test    # vitest
```

A consuming app declares its composition in `physal.config.ts`:

```ts
import { definePhysalConfig } from "@physal/framework/config";

export default definePhysalConfig({
  plugins: ["@physal/framework/plugin-auth", "@physal/framework/plugin-rbac"],
  localPlugins: "./plugins/*/src/index.ts",
});
```

and loads the framework through `@physal/framework/vite` in `vite.config.ts`.

## Layout

| path             | role                                                         |
| ---------------- | ------------------------------------------------------------ |
| `packages/`      | `@physal/*` libraries — kernel, ports, adapters, plugins, UI |
| `apps/web`       | reference host harness (TanStack Start on Cloudflare)        |
| `apps/cli`       | `physal` CLI — `physal gen` emits `.physal/*.gen.ts`         |
| `apps/storybook` | component catalog for `@physal/framework/ui`                           |
| `workflows/`     | peregrin gate campaign (`gate.yaml`)                         |
| `docs/`          | VitePress site worktree (orphan `docs` branch)               |
| `project/`       | myco ledger worktree (orphan `project` branch)               |

See [AGENTS.md](AGENTS.md) for the agent/dev map and conventions.
