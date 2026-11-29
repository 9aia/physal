import { describe, expect, it } from "vite-plus/test";

import { physal } from "./index.ts";

describe("physal()", () => {
  it("returns the plugin triplet", () => {
    const plugins = physal();
    expect(plugins.map((p) => p.name)).toEqual([
      "physal:config",
      "physal:virtual",
      "physal:emit-check",
    ]);
  });

  it("resolveId/load serve virtual:physal/* modules", async () => {
    const virtual = physal()[1]!;
    const resolveId = virtual.resolveId as (id: string) => string | null;

    const resolved = resolveId("virtual:physal/plugins");
    expect(resolved).toBe("\0virtual:physal/plugins");
    expect(resolveId("other")).toBeNull();
  });
});
