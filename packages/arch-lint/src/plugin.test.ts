import { describe, expect, it } from "vite-plus/test";

import plugin from "./plugin.ts";

const RULE_IDS = [
  "no-hardcoded-colors",
  "provider-lockin",
  "package-boundary",
  "tenant-scope",
  "plugin-contract",
  "plugin-route-gate",
  "plugin-api-route-gate",
  "client-contract",
  "driver-contract",
] as const;

describe("arch plugin", () => {
  it("registers all nine rules under the unified `arch` plugin id", () => {
    expect(plugin.meta.name).toBe("arch");
    expect(Object.keys(plugin.rules).sort()).toEqual([...RULE_IDS].sort());
  });

  it("arch/provider-lockin fires on provider-named literals", () => {
    const reports: { node: unknown; message: string }[] = [];
    const ctx = {
      filename: "packages/kernel/src/config.ts",
      report: (d: { node: unknown; message: string }) => reports.push(d),
    };
    const visitor = (plugin.rules as any)["provider-lockin"].create(ctx);
    visitor.Literal({ type: "Literal", value: "https://api.openai.com/v1" });
    expect(reports).toHaveLength(1);
  });

  it("arch/no-hardcoded-colors fires on palette utilities", () => {
    const reports: { node: unknown; message: string }[] = [];
    const ctx = {
      filename: "plugins/demo/src/views/x.tsx",
      report: (d: { node: unknown; message: string }) => reports.push(d),
    };
    const visitor = (plugin.rules as any)["no-hardcoded-colors"].create(ctx);
    visitor.Literal({ type: "Literal", value: "flex bg-red-500 text-white" });
    expect(reports).toHaveLength(1);
  });
});
