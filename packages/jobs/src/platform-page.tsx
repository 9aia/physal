import type { PanelPageContext } from "../../kernel/src/index.ts";
import type { JobRecord } from "../../jobs-port/src/index.ts";
import type { QueueInfo, AudioStorageStats, QueueDepth } from "../../server-fns/src/index.ts";

import { JobsConsolePage } from "./views/JobsConsolePage.tsx";

/** Loader payload for /platform/jobs — each section is null when its
 * signal cannot be read (the view renders the unavailable state). */
export interface JobsPageData {
  readonly queues: readonly QueueInfo[] | null;
  readonly runs: readonly JobRecord[] | null;
  readonly kinds: readonly string[] | null;
  readonly queue: QueueDepth | null;
  readonly storage: AudioStorageStats | null;
}

/**
 * `panel.pages` component for /platform/jobs: the host dispatcher
 * hands the loader Effect's result as `data`; this wrapper narrows it
 * back into the view's props (the admin gate already ran in the page
 * `guard`, the layout's beforeLoad and inside every service call).
 * `ctx.locale`/`ctx.i18n` feed the view's catalogs.
 */
export function JobsPlatformPage({ data, ctx }: { data: unknown; ctx: PanelPageContext }) {
  const d = (data ?? {}) as Partial<JobsPageData>;
  return (
    <JobsConsolePage
      queues={d.queues ?? null}
      runs={d.runs ?? null}
      kinds={d.kinds ?? null}
      queue={d.queue ?? null}
      storage={d.storage ?? null}
      i18n={ctx.i18n}
      locale={ctx.locale}
    />
  );
}
