import { describe, expect, it } from "vite-plus/test";

import type { Plugin } from "../../kernel/src/index.ts";

import { platformHeaderPlugin, plugins } from "./index.ts";

describe("platform-header plugin", () => {
  it("exports the marker plugin ordered after platform.panel", () => {
    expect(plugins).toEqual([platformHeaderPlugin]);
    expect(platformHeaderPlugin.id).toBe("platform.header");
    expect(platformHeaderPlugin.requiredDeps).toEqual(["platform.panel"]);
    expect((platformHeaderPlugin as Plugin).panel).toBeUndefined();
  });
});
