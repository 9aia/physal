import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite-plus";

const uiDir = fileURLToPath(new URL("./packages/ui", import.meta.url));

// @vitejs/plugin-vue returns a PluginOption (object or array). Serve-only
// so `vp build` stays untouched; vitest/dev serve .vue SFCs under
// packages/ui/vue.
const vuePlugins = (Array.isArray(vue()) ? vue() : [vue()]).map((plugin) =>
  Object.assign(plugin, { apply: "serve" as const }),
);

export default defineConfig({
  defaultPackage: "./apps/web",

  plugins: vuePlugins,

  // packages/ui tests import "@physal/framework/ui/<sub>" specifiers that
  // mirror the root package.json exports map; alias them to sources for
  // vitest (the root package cannot self-reference in the test runner).
  test: {
    alias: {
      "@physal/framework/ui/components": `${uiDir}/react/src/components`,
      "@physal/framework/ui/lib": `${uiDir}/react/src/lib`,
      "@physal/framework/ui/hooks": `${uiDir}/react/src/hooks`,
      "@physal/framework/ui/react": `${uiDir}/react/src/index.ts`,
      "@physal/framework/ui/vue": `${uiDir}/vue/src/index.ts`,
      "@physal/framework/ui/vue/styles.css": `${uiDir}/vue/src/styles.css`,
      "@physal/framework/ui/styles/globals.css": `${uiDir}/tailwind/src/globals.css`,
      "@physal/framework/ui/tailwind/globals.css": `${uiDir}/tailwind/src/globals.css`,
      "@physal/framework/ui/tokens.css": `${uiDir}/tailwind/src/generated/tokens.css`,
      "@physal/framework/ui/tokens.ts": `${uiDir}/tailwind/src/generated/tokens.ts`,
      "@physal/framework/ui/tokens.json": `${uiDir}/tailwind/tokens/tokens.json`,
      "@physal/framework/ui/tokens": `${uiDir}/tailwind/src/generated/tokens.ts`,
      "@physal/framework/ui/brand": `${uiDir}/brand/assets`,
      "@physal/framework/ui": `${uiDir}/react/src`,
      // vue-sonner is installed under packages/ui; inlined deps resolve
      // peers from their real (bun store) path, so pin vue explicitly.
      vue: `${uiDir}/node_modules/vue`,
    },
    server: {
      deps: {
        inline: ["vue-sonner"],
      },
    },
  },

  // Task runner (`vp run`). CI tasks are prefixed `ci:` because a task
  // cannot share a name with a package.json script.
  run: {
    tasks: {
      "ci:check": { command: "vp check" },
      "ci:test": { command: "vp test", dependsOn: ["ci:check"] },
    },
  },
});
