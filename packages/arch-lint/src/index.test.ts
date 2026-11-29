import { describe, expect, it } from "vite-plus/test";

import archPlugin, { arch, archPlugin as namedPlugin, consumer, physal, ui } from "./index.ts";

describe("@physal/arch-lint", () => {
  it("default-exports the arch plugin and re-exports it by name", () => {
    expect(archPlugin.meta.name).toBe("arch");
    expect(namedPlugin).toBe(archPlugin);
    expect(Object.keys(archPlugin.rules)).toHaveLength(9);
  });

  it("exposes the preset factories", () => {
    expect(typeof arch.physal).toBe("function");
    expect(typeof arch.consumer).toBe("function");
    expect(typeof arch.ui).toBe("function");
    expect(physal().jsPlugins).toHaveLength(1);
    expect(consumer().jsPlugins).toHaveLength(1);
    expect(ui().overrides).toHaveLength(2);
  });
});
