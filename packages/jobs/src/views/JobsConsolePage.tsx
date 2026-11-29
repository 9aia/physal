import { sliceMessages } from "../../../i18n/src/index.ts";
import type { PageI18nSlice } from "../../../kernel/src/index.ts";
import type { JobRecord } from "../../../jobs-port/src/index.ts";
import type { QueueInfo, AudioStorageStats, QueueDepth } from "../../../server-fns/src/index.ts";
import { PageContainer } from "../../../ui/react/src/components/page-container.tsx";
import { PageHeader } from "../../../ui/react/src/components/page-header.tsx";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../../ui/react/src/components/tabs.tsx";

import { I18N_NAMESPACE, opsMessages, queueMessages } from "../i18n.ts";
import { RuntimeSignalsSection } from "./OpsSections.tsx";
import { EnqueueSection, QueuesSection, RunsSection } from "./QueueSections.tsx";

/**
 * /platform/jobs — the jobs console. Tabs over two signal
 * families, each honest about degradation:
 *
 * - Queues / Runs / Enqueue: bound queue transports (registry probe),
 *   the job_runs projection and the admin test-enqueue.
 * - Runtime: queue depth, object-storage stats and the
 *   not-yet-instrumented webhook note.
 *
 * The consultation audio-pipeline tab was severed on migration —
 * physal owns no clinical domain; domain job feeds are contributed by
 * the owning plugin, not this console.
 *
 * `null` in any section means the signal cannot be read — the view
 * renders the unavailable state, never a fabricated empty list.
 */
export interface JobsConsolePageProps {
  readonly queues: readonly QueueInfo[] | null;
  readonly runs: readonly JobRecord[] | null;
  readonly kinds: readonly string[] | null;
  readonly queue: QueueDepth | null;
  readonly storage: AudioStorageStats | null;
  /** DB catalog slice for this route's namespaces. */
  readonly i18n?: PageI18nSlice;
  readonly locale: string;
}

export function JobsConsolePage({
  queues,
  runs,
  kinds,
  queue,
  storage,
  i18n,
  locale,
}: JobsConsolePageProps) {
  const qm = sliceMessages(i18n, I18N_NAMESPACE, queueMessages(locale));
  const om = sliceMessages(i18n, I18N_NAMESPACE, opsMessages(locale));
  return (
    <PageContainer>
      <PageHeader
        title={qm.title}
        description={runs === null ? undefined : qm.description(runs.length)}
      />
      <Tabs defaultValue="queues">
        <TabsList>
          <TabsTrigger value="queues">{qm.queuesTitle}</TabsTrigger>
          <TabsTrigger value="runs">{qm.runsTitle}</TabsTrigger>
          <TabsTrigger value="enqueue">{qm.enqueueTitle}</TabsTrigger>
          <TabsTrigger value="runtime">{om.runtimeTitle}</TabsTrigger>
        </TabsList>
        <TabsContent value="queues">
          <QueuesSection queues={queues} m={qm} />
        </TabsContent>
        <TabsContent value="runs">
          <RunsSection runs={runs} kinds={kinds} locale={locale} m={qm} />
        </TabsContent>
        <TabsContent value="enqueue">
          <EnqueueSection kinds={kinds} m={qm} />
        </TabsContent>
        <TabsContent value="runtime">
          <RuntimeSignalsSection queue={queue} storage={storage} t={om} locale={locale} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
