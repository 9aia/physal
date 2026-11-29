import { Event } from "@effect-server-utils/cqrs";
import * as Schema from "effect/Schema";

import { definePlugin } from "../../kernel/src/index.ts";
import {
  notificationIngestion,
  notificationIngestMessages,
} from "../../notifications-port/src/index.ts";

/**
 * Test-only producer plugin: replicates the four clinical producers'
 * `notificationIngestions` entries (patients, consultations, agenda)
 * over locally declared event defs with identical tags/payloads, so
 * the ingestion tests exercise the same draft shapes without importing
 * packages this repo does not own. Not exported from the package —
 * test files import it directly.
 */

export const PatientCreated = Event.make("patient.created", {
  id: Schema.Number,
  ownerId: Schema.String,
  name: Schema.String,
  tenantId: Schema.optionalKey(Schema.NullOr(Schema.Number)),
});

export const PatientDeleted = Event.make("patient.deleted", {
  id: Schema.Number,
  ownerId: Schema.String,
  tenantId: Schema.optionalKey(Schema.NullOr(Schema.Number)),
});

export const ConsultationCreated = Event.make("consultation.created", {
  id: Schema.Number,
  userId: Schema.String,
  source: Schema.String,
  tenantId: Schema.optionalKey(Schema.NullOr(Schema.Number)),
});

export const AppointmentReminderDue = Event.make("appointment.reminderDue", {
  id: Schema.Number,
  ownerId: Schema.String,
  patientName: Schema.NullOr(Schema.String),
  startsAt: Schema.Date,
  tenantId: Schema.optionalKey(Schema.NullOr(Schema.Number)),
});

export const testProducerPlugin = definePlugin({
  id: "test.producer",
  meta: { keywords: ["test"] },
  notificationIngestions: [
    notificationIngestion(PatientCreated, (e, { zk, locale }) => {
      const t = notificationIngestMessages(locale);
      return {
        userId: e.ownerId,
        kind: "patient.created",
        title: t.titles.patientCreated,
        body: zk ? undefined : e.name,
      };
    }),
    notificationIngestion(PatientDeleted, (e, { locale }) => {
      const t = notificationIngestMessages(locale);
      return {
        userId: e.ownerId,
        kind: "patient.deleted",
        title: t.titles.patientDeleted,
      };
    }),
    notificationIngestion(ConsultationCreated, (e, { zk, locale }) => {
      const t = notificationIngestMessages(locale);
      return {
        userId: e.userId,
        kind: "consultation.created",
        title: t.titles.consultationCreated,
        body: zk ? undefined : e.source,
      };
    }),
    notificationIngestion(AppointmentReminderDue, (e, { zk, locale }) => {
      const t = notificationIngestMessages(locale);
      const time = e.startsAt.toLocaleTimeString(locale, {
        hour: "2-digit",
        minute: "2-digit",
      });
      return {
        userId: e.ownerId,
        kind: "appointment.reminder",
        title: t.titles.appointmentReminder,
        body:
          zk || e.patientName === null
            ? t.bodies.appointmentReminderZk(time)
            : t.bodies.appointmentReminder(e.patientName, time),
        payload: JSON.stringify({ appointmentId: e.id }),
      };
    }),
  ],
});

/** Plugin list for `makeNotificationIngestions` in tests. */
export const TEST_PRODUCER_PLUGINS = [testProducerPlugin] as const;
