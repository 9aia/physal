import { ListTodoIcon } from "lucide-react";
import * as Effect from "effect/Effect";

import { definePlugin, type Plugin } from "../../kernel/src/index.ts";
import {
  adminConsolePage,
  orNullOnForbidden,
  platformAdminPlugin,
  platformPanelPlugin,
} from "../../platform/src/index.ts";

import { Ops, OpsLive } from "./ops.ts";
import { QueueAdmin, QueueAdminLive } from "./queue-admin.ts";
import { JobsPlatformPage } from "./platform-page.tsx";

/**
 * Jobs console plugin: the /platform/jobs page — bound queue
 * transports, the job_runs projection, admin test-enqueue and the
 * runtime signal cards. The consultation audio-pipeline feed (header
 * popover, /api/jobs SSE, retryAudioJobFn, the audio jobs tab) was
 * severed on migration — physal owns no clinical domain; domain job
 * feeds belong to the owning plugin.
 *
 * `system` is not set: the console is a regular disableable panel
 * contribution.
 */

/**
 * Ops console services: the `Ops` port aggregates the
 * runtime signals behind /platform/jobs — the host-published
 * queue/storage probes. The dep edge orders it after the env-composed
 * admin gate.
 */
export const opsServicesPlugin = definePlugin({
  id: "jobs.ops.services",
  meta: { keywords: ["jobs", "services"] },
  requiredDeps: [platformAdminPlugin.id],
  services: OpsLive,
});

/**
 * Queue console services: the `QueueAdmin` port aggregates the
 * queue-side signals behind /platform/jobs — the bound-transport
 * registry probe, the job_runs projection and the enqueue path.
 * The dep edge orders it after the env-composed admin gate.
 */
export const queueServicesPlugin = definePlugin({
  id: "jobs.queue.services",
  meta: { keywords: ["jobs", "services"] },
  requiredDeps: [platformAdminPlugin.id],
  services: QueueAdminLive,
});

// Chrome contribution: the console sidebar entry lives in the
// `portal.sidebar` chrome region under the Concurrency group; the dep
// edge orders it after the shell.
export const jobsChromePlugin = definePlugin({
  i18nKeys: {
    labels: {
      "/platform/jobs": "panel_nav_jobs",
    },
    groups: { Concurrency: "panel_group_concurrency" },
  },
  id: "jobs.chrome",
  meta: { keywords: ["jobs", "ui"] },
  requiredDeps: [platformPanelPlugin.id],
  chrome: [
    {
      id: "jobs.sidebar",
      region: "portal.sidebar",
      content: {
        kind: "sidebarItem",
        item: {
          to: "/platform/jobs",
          label: "Jobs",
          icon: ListTodoIcon,
          group: "Concurrency",
        },
      },
    },
  ],
});

// Panel (system console) contribution: /platform/jobs is mounted by the
// platform plugin's physical route subtree; this plugin declares the
// page descriptor. The dep edge orders it after the shell and both
// service ports its loader consumes.
export const jobsPanelPlugin = definePlugin({
  id: "jobs.panel",
  meta: { keywords: ["jobs", "ui"] },
  requiredDeps: [platformPanelPlugin.id, opsServicesPlugin.id, queueServicesPlugin.id],
  panel: {
    pages: [
      adminConsolePage({
        id: "jobs.console",
        path: "/platform/jobs",
        component: JobsPlatformPage,
        // Hard 404 for non-admins — same contract as the /platform
        // layout guard; every service call re-checks anyway.
        loader: () =>
          Effect.gen(function* () {
            const ops = yield* Ops;
            const queue = yield* QueueAdmin;
            // Each section degrades independently: a Forbidden or a
            // missing runtime probe yields null → the view renders
            // the unavailable state, never a fabricated zero.
            const [queueDepth, storage, queues, runs, kinds] = yield* Effect.all(
              [
                orNullOnForbidden(ops.queueDepth()),
                orNullOnForbidden(ops.storageStats()),
                orNullOnForbidden(queue.queues()),
                orNullOnForbidden(queue.jobRuns()),
                orNullOnForbidden(queue.kinds()),
              ],
              { concurrency: "unbounded" },
            );
            return { queue: queueDepth, storage, queues, runs, kinds };
          }),
      }),
    ],
  },
});

/** Single-concern plugins contributed by this module — the host
 * discovery contract (`discoverPlugins` reads this export). */
export const plugins: readonly Plugin[] = [
  opsServicesPlugin,
  queueServicesPlugin,
  jobsChromePlugin,
  jobsPanelPlugin,
];

export { Ops } from "./ops.ts";
export { QueueAdmin, knownJobKinds } from "./queue-admin.ts";
export type { EnqueueJobResult, QueueRunFilter } from "./queue-admin.ts";
export { enqueueJobFn } from "./fns.ts";
export type { JobsPageData } from "./platform-page.tsx";

// Compile-time dep registry: ids declared here are referenceable in
// requiredDeps/optionalDeps of any plugin that imports this module.
declare module "../../kernel/src/index.ts" {
  interface PluginRegistry {
    "jobs.ops.services": true;
    "jobs.queue.services": true;
    "jobs.chrome": true;
    "jobs.panel": true;
  }
}
