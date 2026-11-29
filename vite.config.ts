import { defineConfig } from "vite-plus";

export default defineConfig({
  defaultPackage: "./apps/web",

  // Task runner (`vp run`). CI tasks are prefixed `ci:` because a task
  // cannot share a name with a package.json script.
  run: {
    tasks: {
      "ci:check": { command: "vp check" },
      "ci:test": { command: "vp test", dependsOn: ["ci:check"] },
    },
  },
});
