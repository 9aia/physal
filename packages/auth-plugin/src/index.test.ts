import { describe, expect, it } from "vite-plus/test";

import { plugins, authRoutesPlugin, authChromePlugin } from "./index.ts";

describe("auth plugin manifests", () => {
  it("auth.routes is a system plugin mounting the recovery/admin pages + the /api subtree", () => {
    expect(authRoutesPlugin.id).toBe("auth.routes");
    expect(authRoutesPlugin.system).toBe(true);
    // /forgot-password, /reset-password, /login/admin and the
    // physical /api mount. The clinical /login/doctor surface was
    // severed on migration (portal sign-in lives in
    // @physal/sign-in-page).
    expect(authRoutesPlugin.routes).toHaveLength(4);
    // Auth is foundational — no dep on any domain plugin.
    expect(authRoutesPlugin).not.toHaveProperty("optionalDeps");
    expect(authRoutesPlugin).not.toHaveProperty("requiredDeps");
  });

  it("auth.chrome is a system plugin contributing the session menu", () => {
    expect(authChromePlugin.id).toBe("auth.chrome");
    expect(authChromePlugin.system).toBe(true);
    expect(authChromePlugin.chrome).toHaveLength(1);
    expect(authChromePlugin.chrome[0]).toMatchObject({
      id: "session.menu",
      region: "app.header.session",
      content: { kind: "component" },
    });
  });

  it("exports the discovery plugins array in order", () => {
    expect(plugins.map((p) => p.id)).toEqual(["auth.routes", "auth.chrome"]);
  });
});
