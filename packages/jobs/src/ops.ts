import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import type { Forbidden } from "../../authz/src/index.ts";
import { PlatformAdmin } from "../../platform/src/index.ts";
import {
  runtimeProbe,
  type AudioStorageStats,
  type QueueDepth,
  type ServerRuntime,
} from "../../server-fns/src/index.ts";

/**
 * Ops console port: the read side of /platform/jobs. Every
 * signal is real or explicitly unavailable — `null` means the host
 * binding cannot report it (prod Cloudflare Queue has no query API;
 * unbound storage), never a fabricated zero.
 *
 * `queueDepth`/`storageStats`: host-runtime probes published by the
 * composition root — the dev queue and object storage expose them;
 * workerd bindings resolve null → the page renders "unavailable".
 *
 * The consultation audio-pipeline projection (`audioJobs`) was severed
 * on migration — physal owns no clinical domain; the queue-side
 * signals (QueueAdmin) carry the console.
 */
export class Ops extends Context.Service<
  Ops,
  {
    readonly queueDepth: () => Effect.Effect<QueueDepth | null, Forbidden>;
    readonly storageStats: () => Effect.Effect<AudioStorageStats | null, Forbidden>;
  }
>()("@physal/jobs/Ops") {}

type StatProbe<A> = (runtime: ServerRuntime) => (() => Promise<A | null>) | undefined;

/**
 * Resolve a ServerRuntime stats probe lazily per call: the registry is
 * only populated at the composition root, and a missing runtime or a
 * throwing/absent probe collapses to null (unavailable) — the ops page
 * must never take down because a health signal is missing.
 */
const probe = <A>(pick: StatProbe<A>) =>
  Effect.promise(async (): Promise<A | null> => {
    const read = runtimeProbe(pick);
    if (read === undefined) return null;
    try {
      return await read();
    } catch {
      return null;
    }
  });

export const OpsLive = Layer.effect(
  Ops,
  Effect.gen(function* () {
    const platformAdmin = yield* PlatformAdmin;
    return Ops.of({
      // The stats probes carry no domain data but still sit behind
      // the admin gate — defense in depth on top of the page guard.
      queueDepth: () =>
        platformAdmin.requireAdmin().pipe(Effect.andThen(probe((r) => r.audioQueueDepth))),
      storageStats: () =>
        platformAdmin.requireAdmin().pipe(Effect.andThen(probe((r) => r.audioStorageStats))),
    });
  }),
);
