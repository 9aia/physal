import { describe, expect, it } from "vite-plus/test";

import * as Effect from "effect/Effect";

import { Db, makeDb } from "../../db/src/index.ts";
import { makeTestD1 } from "../../db-testing/src/index.ts";

import {
  googleFontCssHref,
  GOOGLE_FONTS_CATALOG,
  googleFontsAdapter,
} from "./adapters/googlefonts.ts";

describe("googlefonts adapter", () => {
  it("exposes a static catalog of common families with weights", async () => {
    expect(googleFontsAdapter.kind).toBe("googlefonts");
    const entries = await Effect.runPromise(
      googleFontsAdapter.list().pipe(Effect.provideService(Db, makeDb(makeTestD1()))),
    );
    expect(entries).toEqual(GOOGLE_FONTS_CATALOG);
    expect(entries.length).toBeGreaterThanOrEqual(40);
    const inter = entries.find((e) => e.family === "Inter");
    expect(inter?.weights).toContain(400);
    expect(inter?.meta).toEqual({ source: "googlefonts" });
    expect(new Set(entries.map((e) => e.family)).size).toBe(entries.length);
  });

  it("googleFontCssHref builds the css2 URL", () => {
    expect(googleFontCssHref("Inter", [700, 400, 400])).toBe(
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap",
    );
    expect(googleFontCssHref("Open Sans", [400])).toContain("family=Open+Sans");
  });
});
