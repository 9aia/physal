import { afterAll, afterEach, describe, expect, it, vi } from "vite-plus/test";

import { Command, Query, QueryBus } from "@effect-server-utils/cqrs";
import { Auth } from "../../auth/src/index.ts";
import { Principal } from "../../authz/src/index.ts";
import { makeTestD1 } from "../../db-testing/src/index.ts";
import { Jobs } from "../../jobs-port/src/index.ts";
import { PluginStates } from "../../platform/src/plugin-states.ts";
import { PlatformAdmin } from "../../platform/src/index.ts";
import { outbox } from "../../outbox/src/schema.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

import {
  assertAuthConfigured,
  assertCaptchaConfigured,
  buildApp,
  defaultPasswordResetEmail,
  defaultVerificationEmail,
  isProductionBuild,
  manifestCqrsGroups,
  type AppEnv,
} from "./index.ts";

const baseEnv = {
  DB: makeTestD1(),
  BETTER_AUTH_SECRET: "test-secret-at-least-32-characters-long!!",
  BETTER_AUTH_URL: "http://localhost:3000",
  PLATFORM_ADMIN_EMAILS: "admin@x.com",
};

const app = buildApp({ env: baseEnv, plugins: [] });

afterAll(() => app.runtime.dispose());

afterEach(() => vi.restoreAllMocks());

describe("buildApp", () => {
  it("runs system-path effects without a principal", async () => {
    await expect(app.run(Effect.succeed("ok"))).resolves.toBe("ok");
  });

  it("flushTelemetry drains exporters without rejecting", async () => {
    await expect(app.flushTelemetry()).resolves.toBeUndefined();
  });

  it("logAccess emits http.access through the runtime logger set", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await app.logAccess({ method: "GET", path: "/x", status: 200, requestId: "r1" });
    const line = log.mock.calls
      .map((c: unknown[]) => String(c[0]))
      .find((l: string) => l.includes("http.access"));
    expect(line).toBeDefined();
    // Fields land as log annotations — the same projection OTLP
    // exporters turn into log-record attributes.
    expect(JSON.parse(line!)).toMatchObject({
      message: "http.access",
      level: "INFO",
      annotations: { method: "GET", path: "/x", status: 200, requestId: "r1" },
    });
  });

  it("logAccess never rejects, even after the runtime is disposed", async () => {
    const disposed = buildApp({ env: { ...baseEnv, DB: makeTestD1() }, plugins: [] });
    await disposed.runtime.dispose();
    await expect(disposed.logAccess({ method: "GET" })).resolves.toBeUndefined();
  });

  it("logAccess emits inside a span when trace context fields are present", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await app.logAccess({
      method: "GET",
      path: "/x",
      status: 200,
      // Non-scalar whitelisted keys are skipped as span attributes.
      durationMs: { unexpected: true },
      requestId: "r1",
      traceparent: "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01",
    });
    const line = log.mock.calls
      .map((c: unknown[]) => String(c[0]))
      .find((l: string) => l.includes("http.access"));
    expect(line).toBeDefined();
    expect(JSON.parse(line!)).toMatchObject({ message: "http.access", level: "INFO" });
  });

  it("logAccess accepts a traceId + spanId pair without a raw traceparent", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await app.logAccess({
      method: "GET",
      path: "/x",
      status: 200,
      requestId: "r1",
      traceId: "0af7651916cd43dd8448eb211c80319c",
      spanId: "b7ad6b7169203331",
    });
    const line = log.mock.calls
      .map((c: unknown[]) => String(c[0]))
      .find((l: string) => l.includes("http.access"));
    expect(line).toBeDefined();
  });

  it("logAccess ignores malformed trace context instead of failing", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await app.logAccess({
      method: "GET",
      path: "/x",
      status: 200,
      requestId: "r1",
      traceparent: "not-a-traceparent",
      traceId: "short",
      spanId: "b7ad6b7169203331",
    });
    const line = log.mock.calls
      .map((c: unknown[]) => String(c[0]))
      .find((l: string) => l.includes("http.access"));
    expect(line).toBeDefined();
  });

  it("binds the Jobs port when AUDIO_QUEUE is configured", async () => {
    const send = vi.fn(async (_body: unknown) => {});
    const queueApp = buildApp({
      env: { ...baseEnv, DB: makeTestD1(), AUDIO_QUEUE: { send } },
      plugins: [],
    });
    try {
      const envelope = await queueApp.run(
        Effect.flatMap(Jobs, (jobs) =>
          Effect.promise(() => jobs.enqueue("test.job", { suite: "fx" })),
        ),
      );
      expect(envelope.kind).toBe("test.job");
      // The queue send lambda composed at the edge received the envelope.
      expect(send).toHaveBeenCalledWith(envelope);
    } finally {
      await queueApp.runtime.dispose();
    }
  });

  it("admits RBAC-granted admins through the PlatformAdmin gate", async () => {
    const rbacDb = makeTestD1();
    const rbacApp = buildApp({ env: { ...baseEnv, DB: rbacDb }, plugins: [] });
    try {
      const isAdmin = (subject: { email?: string | null; userId?: string | null }) =>
        rbacApp.run(Effect.flatMap(PlatformAdmin, (gate) => gate.isAdmin(subject)));
      // Allowlisted email short-circuits before any grant lookup.
      await expect(isAdmin({ email: "admin@x.com" })).resolves.toBe(true);
      // Unknown email + userId → the grantFor hook resolves grants:
      // no rows yet → deny.
      await expect(isAdmin({ email: "nobody@x.com", userId: "u1" })).resolves.toBe(false);
      // Seed an allow grant on (platform, admin) and bump the
      // permission epoch so the cached empty grant set re-resolves.
      await rbacApp.run(
        Effect.promise(async () => {
          await rbacDb
            .prepare(
              "INSERT INTO roles (id, name, created_at, updated_at) VALUES (900, 'it-admin', 0, 0)",
            )
            .run();
          // Resolution reads relation_tuples (the only grant
          // store): the grant tuple (role subject,
          // wildcard object) and the membership tuple (role
          // object, 'member' relation) are all that is needed —
          // the roles row above is metadata only.
          await rbacDb
            .prepare(
              "INSERT INTO relation_tuples (object_type, object_id, relation, subject_kind, subject_id, effect, created_at) VALUES ('platform', '*', 'admin', 'role', 'it-admin', 'allow', 0)",
            )
            .run();
          await rbacDb
            .prepare(
              "INSERT INTO relation_tuples (object_type, object_id, relation, subject_kind, subject_id, effect, created_at) VALUES ('role', 'it-admin', 'member', 'user', 'u1', 'allow', 0)",
            )
            .run();
          // Bump the epoch however the seed left it — the cached
          // empty grant set must re-resolve.
          await rbacDb
            .prepare(
              "INSERT INTO permission_epoch (id, epoch) VALUES (1, 1) ON CONFLICT(id) DO UPDATE SET epoch = epoch + 1",
            )
            .run();
        }),
      );
      await expect(isAdmin({ email: "nobody@x.com", userId: "u1" })).resolves.toBe(true);
      // No userId → no grant lookup, still denied.
      await expect(isAdmin({ email: "nobody@x.com" })).resolves.toBe(false);
    } finally {
      await rbacApp.runtime.dispose();
    }
  });

  it("run accepts a telemetry seed with route and traceparent", async () => {
    await expect(
      app.run(Effect.succeed("ok"), {
        requestId: "r-seed",
        route: "/patients",
        traceparent: "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01",
      }),
    ).resolves.toBe("ok");
  });

  it("binds an app-supplied tenant resolver into runAs", async () => {
    const seen: unknown[] = [];
    const tenantApp = buildApp({
      env: { ...baseEnv, DB: makeTestD1() },
      plugins: [],
      options: {
        tenantResolver: {
          resolve: (selector) => {
            seen.push(selector);
            return Effect.succeed(null);
          },
        },
      },
    });
    try {
      await expect(
        tenantApp.runAs({ id: "u1" }, Effect.succeed("ok"), { slug: "clinic-a" }),
      ).resolves.toBe("ok");
      expect(seen).toEqual([{ slug: "clinic-a" }]);
    } finally {
      await tenantApp.runtime.dispose();
    }
  });

  describe("assertCaptchaConfigured", () => {
    it("throws in production when no captcha driver is configured", () => {
      expect(() => assertCaptchaConfigured({}, true)).toThrow(/captcha not configured/);
    });

    it("allows production with Turnstile configured", () => {
      expect(() => assertCaptchaConfigured({ TURNSTILE_SECRET_KEY: "k" }, true)).not.toThrow();
    });

    it("rejects production when the dev stub flag leaks in", () => {
      expect(() => assertCaptchaConfigured({ CAPTCHA_STUB: "1" }, true)).toThrow(
        /captcha stub bound for production/,
      );
      // Even alongside Turnstile: the stub driver wins driver ordering.
      expect(() =>
        assertCaptchaConfigured({ CAPTCHA_STUB: "1", TURNSTILE_SECRET_KEY: "k" }, true),
      ).toThrow(/captcha stub bound for production/);
    });

    it("allows dev/test without any captcha env", () => {
      expect(() => assertCaptchaConfigured({}, false)).not.toThrow();
    });
  });

  describe("assertAuthConfigured", () => {
    const configured = {
      BETTER_AUTH_SECRET: "test-secret-at-least-32-characters-long!!",
      BETTER_AUTH_URL: "http://localhost:3000",
    };

    it("throws in production when the secret is missing", () => {
      expect(() =>
        assertAuthConfigured({ BETTER_AUTH_URL: configured.BETTER_AUTH_URL }, true),
      ).toThrow(/auth not configured/);
    });

    it("throws in production when the base URL is missing", () => {
      expect(() =>
        assertAuthConfigured({ BETTER_AUTH_SECRET: configured.BETTER_AUTH_SECRET }, true),
      ).toThrow(/auth not configured/);
    });

    it("allows production with both auth vars set", () => {
      expect(() => assertAuthConfigured(configured, true)).not.toThrow();
    });

    it("allows dev/test without any auth env", () => {
      expect(() => assertAuthConfigured({}, false)).not.toThrow();
    });
  });

  describe("isProductionBuild", () => {
    it("reads PROD from import.meta.env", () => {
      expect(isProductionBuild({ PROD: true })).toBe(true);
      expect(isProductionBuild({ PROD: false })).toBe(false);
    });

    it("treats a missing import.meta.env as non-production", () => {
      expect(isProductionBuild(undefined)).toBe(false);
    });
  });

  it("the Auth port resolves anonymous headers to no session", async () => {
    const session = await app.run(
      Effect.flatMap(Auth, (auth) => Effect.promise(() => auth.getSession(new Headers()))),
    );
    expect(session).toBeNull();
  });

  describe("manifestCqrsGroups", () => {
    it("tags groups with the declaring package and rejects unstamped manifests", () => {
      const query = Query.group(Query.make("test.query"));
      const command = Command.group(Command.make("test.command"));
      const stamped = manifestCqrsGroups([
        { id: "a.one", pkg: "pkg-a", cqrs: { queries: [query], commands: [command] } },
        { id: "b.two", pkg: "pkg-b" },
      ]);
      expect(stamped.queries).toEqual([{ pkg: "pkg-a", group: query }]);
      expect(stamped.commands).toEqual([{ pkg: "pkg-a", group: command }]);
      expect(() => manifestCqrsGroups([{ id: "c.three", cqrs: { queries: [query] } }])).toThrow(
        'plugin "c.three" declares cqrs groups without a package stamp',
      );
    });
  });

  describe("CQRS buses over a stub plugin", () => {
    const Ping = Query.make("test.ping", {
      payload: { value: Schema.String },
      success: Schema.String,
    });
    const PingGroup = Query.group(Ping);
    const stubPlugin = {
      id: "test.ping",
      pkg: "test",
      services: Query.handlersOf(PingGroup, {
        "test.ping": ({ value }: { value: string }) => Effect.succeed(`pong:${value}`),
      }),
      cqrs: { queries: [PingGroup] },
    };
    const cqrsApp = buildApp({
      env: { ...baseEnv, DB: makeTestD1() },
      plugins: [stubPlugin],
    });
    afterAll(() => cqrsApp.runtime.dispose());

    it("dispatches a manifest-declared query through the app-wide bus", async () => {
      const result = await cqrsApp.run(
        Effect.flatMap(QueryBus, (bus) => bus.execute(Ping, { value: "x" })),
      );
      expect(result).toBe("pong:x");
    });

    it("gates dispatch on package enable state", async () => {
      await cqrsApp.run(
        Effect.gen(function* () {
          const states = yield* PluginStates;
          yield* states.setEnabled(["test.ping"], false);
        }),
      );
      try {
        const exit = await cqrsApp
          .run(Effect.flatMap(QueryBus, (bus) => bus.execute(Ping, { value: "x" })))
          .catch((e: unknown) => e);
        expect(exit).toMatchObject({ _tag: "PluginDisabled", pluginId: "test" });
      } finally {
        await cqrsApp.run(
          Effect.gen(function* () {
            const states = yield* PluginStates;
            yield* states.setEnabled(["test.ping"], true);
          }),
        );
      }
    });
  });
});

describe("runAs principal", () => {
  const principal = (user: Parameters<typeof app.runAs>[0]) =>
    app.runAs(
      user,
      Effect.flatMap(Principal, (p) => Effect.succeed(p)),
    );

  it("binds the user as their own actor by default", async () => {
    expect(await principal({ id: "u1", email: "u1@x.com" })).toEqual({
      userId: "u1",
      email: "u1@x.com",
    });
    expect(await principal({ id: "u1", email: "u1@x.com", actorId: "u1" })).toEqual({
      userId: "u1",
      email: "u1@x.com",
    });
  });

  it("scopes to the principal and records the actor under delegation", async () => {
    expect(await principal({ id: "doc", email: "sec@x.com", actorId: "sec" })).toEqual({
      userId: "doc",
      email: "sec@x.com",
      actorId: "sec",
    });
  });
});

describe("verification email", () => {
  const base = {
    BETTER_AUTH_SECRET: "test-secret-at-least-32-characters-long!!",
    BETTER_AUTH_URL: "http://localhost:3000",
  };
  const url = "http://localhost:3000/api/auth/verify-email?token=t";
  const verify = (target: ReturnType<typeof buildApp>, name?: string) =>
    target.auth.options.emailVerification.sendVerificationEmail({
      user: { id: "u1", email: "a@example.test", name } as never,
      url,
      token: "t",
    });

  it("composes the default copy with and without a name", () => {
    const named = defaultVerificationEmail({ name: "Ana", url });
    expect(named.subject).toContain("Confirm your email");
    expect(named.text).toContain("Hello, Ana.");
    expect(named.text).toContain(url);
    expect(defaultVerificationEmail({ name: null, url }).text).toMatch(/^Hello\.\n/);
  });

  it("is disabled when no email driver is configured", async () => {
    expect(app.auth.options.emailVerification.sendOnSignUp).toBe(false);
    await expect(verify(app)).resolves.toBeUndefined();
  });

  it("queues the rendered message on the outbox instead of sending inline", async () => {
    const send = vi.fn<(builder: unknown) => Promise<unknown>>(async () => ({}));
    const env: AppEnv = {
      ...base,
      DB: makeTestD1(),
      EMAIL: { send },
      EMAIL_FROM: "noreply@example.test",
    };
    const withEmail = buildApp({ env, plugins: [] });
    try {
      expect(withEmail.auth.options.emailVerification.sendOnSignUp).toBe(true);
      await verify(withEmail, "Ana");
      // Delivery is the drainer's job — the provider binding is not
      // touched from the sign-up path.
      expect(send).not.toHaveBeenCalled();
      const rows = await withEmail.db.select().from(outbox);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ kind: "email", status: "pending" });
      expect(JSON.parse(rows[0]!.payload)).toEqual({
        to: "a@example.test",
        ...defaultVerificationEmail({ name: "Ana", url }),
      });
    } finally {
      await withEmail.runtime.dispose();
    }
  });

  it("uses the app-supplied copy and survives a composer failure", async () => {
    const failure = new Error("catalog exploded");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const withEmail = buildApp({
      env: {
        ...base,
        DB: makeTestD1(),
        EMAIL: { send: async () => Promise.reject(new Error("unused")) },
        EMAIL_FROM: "noreply@example.test",
      },
      plugins: [],
      options: {
        verificationEmail: () => {
          throw failure;
        },
      },
    });
    try {
      await expect(verify(withEmail)).resolves.toBeUndefined();
      expect(errors).toHaveBeenCalledWith("verification email failed", failure);
    } finally {
      await withEmail.runtime.dispose();
    }
  });

  it("queues the email under EMAIL_STUB for the drainer to deliver", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const stubbed = buildApp({
      env: { ...base, DB: makeTestD1(), EMAIL_STUB: "1" },
      plugins: [],
    });
    try {
      await verify(stubbed);
      // The stub sender only runs at drain time — the sign-up path
      // itself just leaves a pending outbox row.
      const rows = await stubbed.db.select().from(outbox);
      expect(rows).toHaveLength(1);
      expect(JSON.parse(rows[0]!.payload)).toMatchObject({
        to: "a@example.test",
        subject: expect.stringContaining("Confirm your email"),
      });
      expect(info).not.toHaveBeenCalledWith(
        expect.stringContaining("[email-stub] to=a@example.test"),
      );
    } finally {
      await stubbed.runtime.dispose();
    }
  });
});

describe("password reset email", () => {
  const base = {
    BETTER_AUTH_SECRET: "test-secret-at-least-32-characters-long!!",
    BETTER_AUTH_URL: "http://localhost:3000",
  };
  const url = "http://localhost:3000/api/auth/reset-password/t?callbackURL=%2Freset-password";
  const request = (target: ReturnType<typeof buildApp>, name?: string) =>
    target.auth.options.emailAndPassword?.sendResetPassword?.({
      user: { id: "u1", email: "a@example.test", name },
      url,
    } as never);

  it("composes the default copy with and without a name", () => {
    const named = defaultPasswordResetEmail({ name: "Ana", url });
    expect(named.subject).toContain("Reset your password");
    expect(named.text).toContain("Hello, Ana.");
    expect(named.text).toContain(url);
    expect(defaultPasswordResetEmail({ name: null, url }).text).toMatch(/^Hello\.\n/);
  });

  it("is disabled when no email driver is configured", () => {
    expect(app.auth.options.emailAndPassword?.sendResetPassword).toBeUndefined();
    expect(request(app)).toBeUndefined();
  });

  it("queues the rendered message on the outbox instead of sending inline", async () => {
    const send = vi.fn<(builder: unknown) => Promise<unknown>>(async () => ({}));
    const withEmail = buildApp({
      env: {
        ...base,
        DB: makeTestD1(),
        EMAIL: { send },
        EMAIL_FROM: "noreply@example.test",
      },
      plugins: [],
    });
    try {
      expect(withEmail.auth.options.emailAndPassword?.sendResetPassword).toBeDefined();
      await request(withEmail, "Ana");
      expect(send).not.toHaveBeenCalled();
      const rows = await withEmail.db.select().from(outbox);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ kind: "email", status: "pending" });
      expect(JSON.parse(rows[0]!.payload)).toEqual({
        to: "a@example.test",
        ...defaultPasswordResetEmail({ name: "Ana", url }),
      });
    } finally {
      await withEmail.runtime.dispose();
    }
  });

  it("uses the app-supplied copy and survives a composer failure", async () => {
    const failure = new Error("catalog exploded");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const withEmail = buildApp({
      env: {
        ...base,
        DB: makeTestD1(),
        EMAIL: { send: async () => Promise.reject(new Error("unused")) },
        EMAIL_FROM: "noreply@example.test",
      },
      plugins: [],
      options: {
        passwordResetEmail: () => {
          throw failure;
        },
      },
    });
    try {
      await expect(request(withEmail)).resolves.toBeUndefined();
      expect(errors).toHaveBeenCalledWith("password reset email failed", failure);
    } finally {
      await withEmail.runtime.dispose();
    }
  });
});
