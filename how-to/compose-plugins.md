---
url: /physal/how-to/compose-plugins.md
---
# Compose plugins in physal.config.ts

Goal: declare an ordered plugin set mixing `@physal/*` packages and
repo-local plugins, and understand how ordering and deps resolve.

## Prerequisites

* A physal app scaffolded per [the tutorial](/tutorials/getting-started)

## Steps

1. List `@physal/*` plugins in `plugins`, in the order they should
   register. Deps between plugins are declared on the plugins
   themselves (`requiredDeps`/`optionalDeps`, concern-level ids) —
   the registry topo-sorts, but listing foundations first keeps the
   intent readable.

   ```ts
   export default definePhysalConfig({
     plugins: [
       "@physal/framework/plugin-auth",
       "@physal/framework/plugin-rbac",
       "@physal/framework/plugin-audit",
     ],
   });
   ```

2. Point `localPlugins` at your own plugin sources:

   ```ts
   localPlugins: "./plugins/*/src/index.ts",
   ```

   Each matched module exports a plugin manifest; they join the same
   registry as the `@physal/*` entries.

3. Run `bun run gen` and inspect `.physal/plugins.gen.ts` — it
   records the specifiers exactly as declared.

4. Verify: `bun run build` should bundle only the plugins you
   listed. Check `dist/` — unlisted `@physal/*` packages must not
   appear.

## Verification

`grep -r "plugin-name" dist/` returns nothing for plugins you did
not declare.

## Deeper

* [Architecture](/explanation/architecture) — how the registry and
  composition root work.
* [Add a local plugin](/how-to/add-local-plugin)
