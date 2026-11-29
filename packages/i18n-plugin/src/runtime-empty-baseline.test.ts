import { describe, expect, it, vi } from "vite-plus/test";

import { Db, makeDb } from "../../db/src/index.ts";
import { makeTestD1 } from "../../db-testing/src/index.ts";

import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as ManagedRuntime from "effect/ManagedRuntime";

// An empty code-catalog baseline: the seed must still write locales but
// skip the baseline sync entirely (namespaces stay empty). The shipped
// "@physal/i18n/baseline.gen" is already empty — mock that module
// anyway so the test keeps asserting the skip path even if a fixture
// baseline is ever reintroduced.
vi.mock("../../i18n/src/baseline.gen.ts", () => ({ I18N_BASELINE: [] }));

import { i18nLocales, i18nNamespaces } from "./index.ts";
import { I18nRuntimeLive } from "./runtime.ts";

describe("runtime seed with an empty baseline", () => {
  it("seeds locales and skips baseline sync when I18N_BASELINE is empty", async () => {
    const db = makeDb(makeTestD1());
    const runtime = ManagedRuntime.make(I18nRuntimeLive.pipe(Layer.provide(Layer.succeed(Db, db))));
    await runtime.runPromise(Effect.void);

    expect(await db.select().from(i18nLocales)).not.toHaveLength(0);
    expect(await db.select().from(i18nNamespaces)).toHaveLength(0);
  });
});
