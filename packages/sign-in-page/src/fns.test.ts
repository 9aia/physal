import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { reactStartMock } from "../../server-fns/src/testing.ts";
import * as Effect from "effect/Effect";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  runAs: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => reactStartMock());
vi.mock("../../server-fns/src/index.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../server-fns/src/index.ts")>();
  return Object.assign(mocks, actual.serverFnHandlerMocks(), {
    forbiddenTo: actual.forbiddenTo,
  });
});

import { PortalAudience } from "../../portal/src/index.ts";

import { portalAudiencesFn } from "./fns.ts";

const user = { id: "ana", email: "ana@ktb.test", name: "Ana" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("portalAudiencesFn", () => {
  it("returns an empty list for anonymous callers", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    await expect(portalAudiencesFn()).resolves.toEqual([]);
    expect(mocks.runAs).not.toHaveBeenCalled();
  });

  it("returns an empty list when the PortalAudience service is absent", async () => {
    mocks.getSessionUser.mockResolvedValue(user);
    mocks.runAs.mockImplementation(
      (_user: unknown, effect: Effect.Effect<unknown, unknown, PortalAudience>) =>
        Effect.runPromise(effect as Effect.Effect<unknown, unknown, never>),
    );
    await expect(portalAudiencesFn()).resolves.toEqual([]);
  });

  it("returns the caller's audiences sorted", async () => {
    mocks.getSessionUser.mockResolvedValue(user);
    mocks.runAs.mockImplementation(
      (_user: unknown, effect: Effect.Effect<unknown, unknown, PortalAudience>) =>
        Effect.runPromise(
          effect.pipe(
            Effect.provideService(
              PortalAudience,
              PortalAudience.of({
                audiences: () => Effect.succeed(new Set(["patient", "doctor"])),
              }),
            ),
          ),
        ),
    );
    await expect(portalAudiencesFn()).resolves.toEqual(["doctor", "patient"]);
  });
});
