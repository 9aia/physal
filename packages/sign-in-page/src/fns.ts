import { createServerFn } from "@tanstack/react-start";
import { Effect, Option } from "effect";

import { PortalAudience } from "../../portal/src/index.ts";
import { getDoctorContext, optionalSessionHandler } from "../../server-fns/src/index.ts";

/**
 * Audience rule ids the session user satisfies — the patient sign-in
 * page's post-login funnel reads it to decide between /portal and the
 * doctor/secretary funnel. Mirrors the host's `portalAudiencesFn`
 * (apps/web/src/lib/fns.ts), which plugins cannot import: anonymous
 * callers get an empty list; sorted for stable wire output.
 */
export const portalAudiencesFn = createServerFn({ method: "GET" }).handler(
  optionalSessionHandler(
    () => [],
    async ({ run }): Promise<readonly string[]> => {
      return run(
        Effect.gen(function* () {
          const audience = yield* Effect.serviceOption(PortalAudience);
          if (Option.isNone(audience)) return [] as string[];
          return [...(yield* audience.value.audiences())].sort();
        }),
      );
    },
  ),
);

/**
 * The doctor profiles the session user may act as — the post-login
 * funnel's staff-vs-patient check. Local reimplementation of the
 * doctors plugin's `doctorContextFn` over the generic
 * `getDoctorContext` port (@physal/server-fns resolves the optional
 * `DoctorProfiles` directory; a deployment without one reports an
 * empty profile list, so every account funnels to the patient side).
 * Entry-point semantics: invites addressed to the user's verified
 * email are claimed first (`claimInvites: true`).
 */
export const doctorContextFn = createServerFn({ method: "GET" }).handler(async () => {
  const context = await getDoctorContext(undefined, { claimInvites: true });
  if (!context) return null;
  return {
    profiles: context.profiles.map(({ doctorId, displayName, role }) => ({
      doctorId,
      displayName,
      role,
    })),
    activeDoctorId: context.active?.doctorId ?? null,
  };
});
