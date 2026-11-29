import type { ReactNode } from "react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../../ui/react/src/components/empty.tsx";
import type { AudioStorageStats, QueueDepth } from "../../../server-fns/src/index.ts";

import type { OpsMessages } from "../i18n.ts";

const fmtBytes = (bytes: number, locale: string): string => {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toLocaleString(locale, { maximumFractionDigits: 1 })} ${units[unit]}`;
};

/** Shared section chrome — dense console card with a titled header. */
function OpsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-border">
      <header className="border-b border-border px-3 py-2">
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="text-xs text-muted-foreground">{description}</p>
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

/** Unavailable-signal placeholder — honest "cannot read" state. */
function OpsUnavailable({ t }: { t: OpsMessages }) {
  return (
    <Empty className="border-0 py-6">
      <EmptyHeader>
        <EmptyTitle className="text-sm">{t.unavailableTitle}</EmptyTitle>
        <EmptyDescription className="text-xs">{t.unavailableDescription}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

/**
 * Runtime-signal cards: queue depth, object-storage stats and the
 * not-yet-instrumented webhook section that reports its missing
 * delivery log instead of faking data. The consultation audio-pipeline
 * jobs table (`AudioJobsSection`) and its admin retry were severed on
 * migration — physal owns no clinical domain.
 */
export function RuntimeSignalsSection({
  queue,
  storage,
  t,
  locale,
}: {
  queue: QueueDepth | null;
  storage: AudioStorageStats | null;
  t: OpsMessages;
  locale: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <OpsSection title={t.queueTitle} description={t.queueDescription}>
        {queue === null ? (
          <OpsUnavailable t={t} />
        ) : (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ["pending", t.queuePending],
                ["processing", t.queueProcessing],
                ["done", t.queueDone],
                ["failed", t.queueFailed],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="rounded-md border border-border px-3 py-2">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{queue[key]}</dd>
              </div>
            ))}
          </dl>
        )}
      </OpsSection>

      <OpsSection title={t.storageTitle} description={t.storageDescription}>
        {storage === null ? (
          <OpsUnavailable t={t} />
        ) : (
          <div className="flex flex-col gap-1">
            <p className="text-sm">
              <span className="font-semibold tabular-nums">
                {t.storageObjects(storage.objects)}
              </span>{" "}
              <span className="text-muted-foreground">· {fmtBytes(storage.bytes, locale)}</span>
            </p>
            {storage.truncated ? (
              <p className="text-xs text-muted-foreground">{t.storageTruncated}</p>
            ) : null}
          </div>
        )}
      </OpsSection>

      <OpsSection title={t.webhooksTitle} description={t.webhooksDescription}>
        <p className="text-xs text-muted-foreground">{t.webhooksUnavailable}</p>
      </OpsSection>
    </div>
  );
}
