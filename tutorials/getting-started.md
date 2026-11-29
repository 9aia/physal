---
url: /physal/tutorials/getting-started.md
---
# Your first physal app

By the end of this tutorial you will have a minimal app whose plugin
composition is declared in `physal.config.ts`, built by the
`physal()` Vite plugin, with generated files emitted under `.physal/`.

## Prerequisites

* [Bun](https://bun.sh) installed
* The physal repo cloned (or a consumer repo with `@physal/*` deps)

## 1. Declare the composition

Create `physal.config.ts` at your app root:

```ts
import { definePhysalConfig } from "@physal/framework/config";

export default definePhysalConfig({
  plugins: ["@physal/framework/plugin-auth"],
  localPlugins: "./plugins/<name>/src/index.ts",
});
```

`plugins` lists the `@physal/*` registry plugins to compose, in
order. `localPlugins` is a glob for plugins that live in your own
repo — they join the same registry.

## 2. Load the framework in Vite

```ts
// vite.config.ts
import { defineConfig } from "vite";
import { physal } from "@physal/framework/vite";

export default defineConfig({
  plugins: [physal()],
});
```

`physal()` finds `physal.config.ts`, emits `.physal/*.gen.ts` for the
other toolchain legs (drizzle-kit, tsc, vitest, jobs worker), and
serves the composition as `virtual:physal/*` modules at runtime.

## 3. Generate and verify

```bash
bun run gen        # or: bunx physal gen
ls .physal/        # plugins.gen.ts, composition.gen.ts
bun run build      # vite build — virtual modules resolve
```

You should see `.physal/plugins.gen.ts` listing your declared
plugins and a clean build.

## What you now know

* `physal.config.ts` is the single source of truth — pure TS, shared
  by every tool.
* The plugin list is the tree-shaking boundary: only listed plugins
  are bundled.
* Generated files are real (not virtual-only) so non-Vite tools can
  consume them.

Next: [compose plugins in depth](/how-to/compose-plugins).
