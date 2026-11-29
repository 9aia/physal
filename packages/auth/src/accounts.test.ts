import { describe, expect, it } from "vite-plus/test";

import { Accounts } from "./index.ts";

describe("Accounts port", () => {
  it("declares a stable service key", () => {
    expect(Accounts.key).toBe("@physal/auth/Accounts");
  });
});
