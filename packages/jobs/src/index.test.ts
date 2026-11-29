import { describe, expect, it } from "vite-plus/test";

import * as Effect from "effect/Effect";

import { Forbidden, Principal } from "../../authz/src/index.ts";
import type { JobRecord } from "../../jobs-port/src/index.ts";
import {
  makePlatformAdminGate,
  parsePlatformAdminEmails,
  PlatformAdmin,
} from "../../platform/src/index.ts";
import type { QueueInfo, QueueDepth, AudioStorageStats } from "../../server-fns/src/index.ts";

import {
  jobsChromePlugin,
  jobsPanelPlugin,
  opsServicesPlugin,
  plugins,
  queueServicesPlugin,
} from "./index.ts";
import { Ops } from "./ops.ts";
import { QueueAdmin } from "./queue-admin.ts";
import type { JobsPageData } from "./platform-page.tsx";

describe("jobs console plugins", () => {
  it("declares both service contributions behind the admin gate", () => {
    expect(opsServicesPlugin.id).toBe("jobs.ops.services");
    expect(opsServicesPlugin.requiredDeps).toEqual(["platform.admin"]);
    expect(queueServicesPlugin.id).toBe("jobs.queue.services");
    expect(queueServicesPlugin.requiredDeps).toEqual(["platform.admin"]);
  });

  it("declares the /platform/jobs sidebar entry and page", () => {
    expect(jobsChromePlugin.id).toBe("jobs.chrome");
    expect(jobsChromePlugin.requiredDeps).toEqual(["platform.panel"]);
    expect(jobsChromePlugin.chrome?.[0]).toMatchObject({
      region: "portal.sidebar",
      content: {
        kind: "sidebarItem",
        item: { to: "/platform/jobs", label: "Jobs", group: "Concurrency" },
      },
    });
    expect(jobsPanelPlugin.id).toBe("jobs.panel");
    expect(jobsPanelPlugin.requiredDeps).toEqual([
      "platform.panel",
      "jobs.ops.services",
      "jobs.queue.services",
    ]);
    const page = jobsPanelPlugin.panel?.pages?.[0];
    expect(page).toMatchObject({ id: "jobs.console", path: "/platform/jobs" });
    expect(typeof page?.guard).toBe("function");
    expect(typeof page?.loader).toBe("function");
  });

  it("is discoverable through the plugins export", () => {
    // The audio-pipeline header/routes plugins were severed on
    // migration — the console keeps services + chrome + panel only.
    expect(plugins.map((p) => p.id)).toEqual([
      "jobs.ops.services",
      "jobs.queue.services",
      "jobs.chrome",
      "jobs.panel",
    ]);
  });
});

describe("jobs panel page guard", () => {
  const guard = jobsPanelPlugin.panel!.pages![0]!.guard as () => Effect.Effect<
    boolean,
    never,
    PlatformAdmin
  >;
  const gate = (admin: boolean) =>
    makePlatformAdminGate(parsePlatformAdminEmails(admin ? "admin@x.com" : ""));

  it("returns true for allowlisted admins", async () => {
    const result = await Effect.runPromise(
      guard().pipe(
        Effect.provideService(PlatformAdmin, gate(true)),
        Effect.provideService(Principal, {
          userId: "u1",
          email: "admin@x.com",
        }),
      ),
    );
    expect(result).toBe(true);
  });

  it("returns false for non-admins and null principals", async () => {
    for (const principal of [{ userId: "u1", email: "doc@x.com" }, null] as const) {
      const result = await Effect.runPromise(
        guard().pipe(
          Effect.provideService(PlatformAdmin, gate(true)),
          Effect.provideService(Principal, principal),
        ),
      );
      expect(result).toBe(false);
    }
  });
});

describe("jobs panel page loader", () => {
  const loader = jobsPanelPlugin.panel!.pages![0]!.loader as () => Effect.Effect<
    JobsPageData,
    never,
    Ops | QueueAdmin
  >;
  const DEPTH: QueueDepth = { pending: 1, processing: 2, done: 3, failed: 4 };
  const STATS: AudioStorageStats = { objects: 5, bytes: 6, truncated: false };
  const QUEUE: QueueInfo = {
    id: "jobs",
    name: "ktb:jobs",
    transport: "redis",
    consumer: "jobs-worker",
    depth: { pending: 2, processing: 0, done: 9, failed: 1 },
  };
  const RUN: JobRecord = {
    id: "run-1",
    kind: "jobs.ping",
    status: "done",
    payloadRef: null,
    error: null,
    tenantId: null,
    createdAt: 1700000000000,
    updatedAt: 1700000001000,
  };
  const opsStub = (overrides: Partial<Ops["Service"]> = {}) =>
    ({
      queueDepth: () => Effect.succeed(DEPTH),
      storageStats: () => Effect.succeed(STATS),
      ...overrides,
    }) as unknown as Ops["Service"];
  const queueStub = (overrides: Partial<QueueAdmin["Service"]> = {}) =>
    ({
      queues: () => Effect.succeed([QUEUE]),
      jobRuns: () => Effect.succeed([RUN]),
      kinds: () => Effect.succeed(["jobs.ping"]),
      enqueue: () => Effect.succeed({ ok: true as const }),
      ...overrides,
    }) as unknown as QueueAdmin["Service"];

  it("returns all five signals", async () => {
    const result = await Effect.runPromise(
      loader().pipe(
        Effect.provideService(Ops, opsStub()),
        Effect.provideService(QueueAdmin, queueStub()),
      ),
    );
    expect(result).toEqual({
      queue: DEPTH,
      storage: STATS,
      queues: [QUEUE],
      runs: [RUN],
      kinds: ["jobs.ping"],
    });
  });

  it("collapses Forbidden sections to null independently", async () => {
    const forbidden = () => Effect.fail(new Forbidden({ path: "platform.admin" }));
    const result = await Effect.runPromise(
      loader().pipe(
        Effect.provideService(Ops, opsStub({ queueDepth: forbidden, storageStats: forbidden })),
        Effect.provideService(QueueAdmin, queueStub({ queues: forbidden, jobRuns: forbidden })),
      ),
    );
    expect(result).toEqual({
      queue: null,
      storage: null,
      queues: null,
      runs: null,
      kinds: ["jobs.ping"],
    });
  });
});
