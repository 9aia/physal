import { definePhysalConfig } from "@physal/config";

// The physal repo's own harness app — the reference composition.
// Real plugins land with the package migration; until then this
// proves config → codegen → virtual-module wiring end to end.
export default definePhysalConfig({
  plugins: [],
  localPlugins: "./plugins/*/src/index.ts",
});
