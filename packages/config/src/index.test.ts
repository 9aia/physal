import { describe, expect, it } from "vite-plus/test";

import { definePhysalConfig } from "./index.ts";

describe("definePhysalConfig", () => {
  it("returns the config unchanged", () => {
    const config = definePhysalConfig({
      plugins: ["@physal/plugin-auth"],
      localPlugins: "./plugins/*/src/index.ts",
    });
    expect(config.plugins).toEqual(["@physal/plugin-auth"]);
    expect(config.localPlugins).toBe("./plugins/*/src/index.ts");
  });
});
