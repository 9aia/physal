import { describe, expect, it } from "vite-plus/test";

import { authClient } from "./client.ts";

describe("authClient", () => {
  it("exposes better-auth client methods", () => {
    expect(authClient).toBeDefined();
    expect(typeof authClient.signIn.email).toBe("function");
    expect(typeof authClient.signUp.email).toBe("function");
    expect(typeof authClient.useSession).toBe("function");
  });
});
