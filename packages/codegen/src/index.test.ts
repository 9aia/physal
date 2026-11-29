import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vite-plus/test";

import type { PhysalConfig } from "../../config/src/index.ts";

import { emitAll, emitPluginsGen, normalizePluginSpecifier, resolvePlugins } from "./index.ts";

const config: PhysalConfig = {
  plugins: ["@physal/plugin-auth", "./plugins/local.ts"],
  drivers: "./src/drivers.ts",
};

describe("normalizePluginSpecifier", () => {
  it("maps @physal/<pkg> to the framework subpath", () => {
    expect(normalizePluginSpecifier("@physal/plugin-auth")).toBe("@physal/framework/plugin-auth");
  });

  it("passes @physal/framework/* and other specifiers through", () => {
    expect(normalizePluginSpecifier("@physal/framework/plugin-auth")).toBe(
      "@physal/framework/plugin-auth",
    );
    expect(normalizePluginSpecifier("./plugins/x.ts")).toBe("./plugins/x.ts");
    expect(normalizePluginSpecifier("some-pkg")).toBe("some-pkg");
  });
});

describe("resolvePlugins", () => {
  it("normalizes config plugins and expands localPlugins globs", () => {
    const root = mkdtempSync(join(tmpdir(), "physal-codegen-"));
    try {
      mkdirSync(join(root, "plugins/patients/src"), { recursive: true });
      mkdirSync(join(root, "plugins/agenda/src"), { recursive: true });
      writeFileSync(join(root, "plugins/patients/src/index.ts"), "export {};");
      writeFileSync(join(root, "plugins/agenda/src/index.ts"), "export {};");
      writeFileSync(join(root, "plugins/agenda/src/extra.ts"), "export {};");

      const resolved = resolvePlugins(
        { plugins: ["@physal/plugin-auth"], localPlugins: "./plugins/*/src/index.ts" },
        root,
      );
      expect(resolved).toEqual([
        { specifier: "@physal/framework/plugin-auth", source: "config" },
        { specifier: "./plugins/agenda/src/index.ts", source: "local" },
        { specifier: "./plugins/patients/src/index.ts", source: "local" },
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("emitPluginsGen", () => {
  it("writes plugins.gen.ts under .physal/", () => {
    const root = mkdtempSync(join(tmpdir(), "physal-codegen-"));
    try {
      const { files } = emitPluginsGen(config, root);
      expect(files).toHaveLength(1);
      const content = readFileSync(files[0]!, "utf8");
      expect(content).toContain("physalPlugins");
      expect(content).toContain('"@physal/framework/plugin-auth"');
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
