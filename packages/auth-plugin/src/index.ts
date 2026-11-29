import { physical, route } from "@tanstack/virtual-file-routes";

import { definePlugin, type Plugin } from "../../kernel/src/index.ts";
import { routeContribution } from "../../platform/src/routes.ts";

import { SessionMenu } from "./chrome.tsx";

/**
 * Auth plugin: owns the credential surface — the
 * better-auth catch-all `/api/auth/*`, the password-recovery pages
 * (`/forgot-password`, `/reset-password`) and the superadmin sign-in
 * (`/login/admin`). The route modules live in THIS package and are
 * mounted into the host's virtual route tree here; the provider
 * instance and the Captcha port reach the api route through
 * @physal/server-fns (ServerRuntime `authHandler` + `run`), so the
 * plugin never imports the auth adapter on the server side.
 *
 * The clinical sign-in surface (`/login/doctor` + LoginPage, which
 * created doctor profiles and routed into the clinical portals) was
 * severed on migration — physal owns no clinical domain; portal
 * sign-in lives in @physal/sign-in-page instead.
 *
 * `system: true` on every entry: auth is foundational — a disabled
 * auth plugin would strand every session — so PluginStates reports it
 * enabled unconditionally and rejects disable writes.
 */
export const authRoutesPlugin = definePlugin({
  id: "auth.routes",
  meta: { keywords: ["auth", "routes"] },
  system: true,
  routes: [
    // Password recovery: every sign-in screen's "forgot password"
    // link lands on the shared request page; the emailed token link
    // lands on the reset form.
    route("forgot-password", "../../../../plugins/auth/src/routes/forgot-password.tsx"),
    route("reset-password", "../../../../plugins/auth/src/routes/reset-password.tsx"),
    // /login/admin — superadmin sign-in (PlatformAdmin gate, RBAC or
    // email allowlist); lands on /platform.
    route("login/admin", "../../../../plugins/auth/src/routes/login-admin.tsx"),
    // API subtree: every module in src/api-routes/ mounts under the
    // shared "/api" prefix (auth.$.ts → /api/auth/$).
    physical("/api", "../../../../plugins/auth/src/api-routes"),
  ],
  // Route-registry defs for the page routes above — the
  // /login/* and recovery paths the sign-in chrome links to.
  contributions: [
    routeContribution("auth.login.admin", { path: "/login/admin" }),
    routeContribution("auth.forgot-password", { path: "/forgot-password" }),
    routeContribution("auth.reset-password", { path: "/reset-password" }),
  ],
});

/**
 * Session chrome: the app-shell session menu in `app.header.session` — sign-in link or
 * the account dropdown. System like the routes: the menu is part of
 * the auth surface and must never be disableable.
 */
export const authChromePlugin = definePlugin({
  id: "auth.chrome",
  meta: { keywords: ["auth", "ui"] },
  system: true,
  chrome: [
    {
      id: "session.menu",
      region: "app.header.session",
      content: { kind: "component", component: SessionMenu },
    },
  ],
});

/** Single-concern plugins contributed by this module — the host
 * discovery contract (`discoverPlugins` reads this export). */
export const plugins: readonly Plugin[] = [authRoutesPlugin, authChromePlugin];

// Compile-time dep registry: ids declared here are referenceable in
// requiredDeps/optionalDeps of any plugin that imports this module.
declare module "@physal/framework/kernel" {
  interface PluginRegistry {
    "auth.routes": true;
    "auth.chrome": true;
  }
}

// Route-registry keys: the path literal must match the
// `routeContribution` meta above — `Routes.route()` types params off it.
declare module "@physal/framework/platform/routes" {
  interface RouteRegistry {
    "auth.login.admin": "/login/admin";
    "auth.forgot-password": "/forgot-password";
    "auth.reset-password": "/reset-password";
  }
}
