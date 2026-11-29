---
url: /physal/how-to/run-codegen.md
---
# Run codegen with physal gen

Goal: emit `.physal/*.gen.ts` outside Vite — for CI, editors, and
tooling that never starts a dev server.

## Prerequisites

* `physal.config.ts` at the app root
* `@physal/cli` installed (provides the `physal` bin)

## Steps

1. Run the generator:

   ```bash
   bunx physal gen
   # or from a different cwd:
   bunx physal gen --root /path/to/app
   ```

2. Inspect the output:

   ```bash
   ls .physal/
   # plugins.gen.ts       — declared plugin specifiers
   # composition.gen.ts   — drivers/theme references
   # db-schema.gen.ts     — selective drizzle schema aggregate
   #                        (plugins + schemaPackages only)
   ```

3. Commit or gitignore `.physal/` per your repo's convention — the
   files are regenerated deterministically, so most repos ignore
   them; drizzle-kit configs that need a stable path can also read
   them directly.

## Notes

* `physal gen` and the `@physal/framework/vite` plugin share the same
  emitters (`@physal/framework/codegen`) — output is identical either way.
* Schema, i18n, and route-type emitters join this pipeline as the
  corresponding plugin families land.

## Deeper

* [Reference: packages](/reference/packages)
