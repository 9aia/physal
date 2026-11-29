import { describe, expect, it } from "vite-plus/test";

import { WizardRunner, WizardsAdminPage } from "./index.ts";

describe("views barrel", () => {
  it("re-exports the wizard view components", () => {
    expect(WizardRunner).toBeDefined();
    expect(WizardsAdminPage).toBeDefined();
  });
});
