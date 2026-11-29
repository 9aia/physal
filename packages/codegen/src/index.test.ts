import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import type { PhysalConfig } from "../../config/src/index.ts";

import { emitAll, emitPluginsGen } from "./index.ts";

const config: PhysalConfig = {
  plugins: ["@physal/plugin-auth", "./plugins/local.ts"],
  drivers: "./src/drivers.ts",
};

describe("emitPluginsGen", () => {
  it("writes plugins.gen.ts under .physal/", () => {
    const root = mkdtempSync(join(tmpdir(), "physal-codegen-"));
    try {
      const { files } = emitPluginsGen(config, root);
      expect(files).toHaveLength(1);
      const content = readFileSync(files[0]!, "utf8");
      expect(content).toContain("physalPlugins");
      expect(content).toContain('"@physal/plugin-auth"');
      expect(content).toContain('"./plugins/local.ts"');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("emitAll", () => {
  it("emits plugins + composition files", () => {
    const root = mkdtempSync(join(tmpdir(), "physal-codegen-"));
    try {
      const { files } = emitAll(config, root);
      expect(files).toHaveLength(2);
      const composition = readFileSync(join(root, ".physal/composition.gen.ts"), "utf8");
      expect(composition).toContain("./src/drivers.ts");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
