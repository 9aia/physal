---
url: /physal/how-to/add-local-plugin.md
---
# Add a local plugin

Goal: write a plugin that lives in your app repo (not published as
`@physal/*`) and have it join the physal registry.

## Prerequisites

* A physal app per [the tutorial](/tutorials/getting-started)

## Steps

1. Create the plugin module under your `localPlugins` glob:

   ```
   plugins/billing/src/index.ts
   ```

2. Export a plugin manifest — id, deps, and the contributions
   (schema/services/routes/nav) the registry consumes:

   ```ts
   export const plugin = {
     id: "billing.core",
     requiredDeps: ["auth.session"],
     // schema/services/routes contributions land here
   };
   ```

3. Ensure `localPlugins` in `physal.config.ts` matches the glob:

   ```ts
   localPlugins: "./plugins/*/src/index.ts",
   ```

4. `bun run gen && bun run build` — the plugin's contributions merge
   into the generated files and the runtime composition.

## Verification

`.physal/plugins.gen.ts` still lists only declared specifiers;
runtime resolution of local modules happens through the glob —
check the dev server logs or the composition virtual module for the
resolved set.

## Deeper

* [Compose plugins](/how-to/compose-plugins)
* [Architecture](/explanation/architecture#the-registry)
