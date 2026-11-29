import { describe, expect, it } from "vitest";

import { i18nManifestHash, type I18nManifestShape } from "./manifest.ts";

/**
 * Inline fixture manifest — the shipped I18N_MANIFEST is intentionally
 * empty (no product catalog baked into the framework), so every hash
 * assertion runs against this injected contract.
 */
const FIXTURE: I18nManifestShape = {
  "cov.alpha": {
    title: { params: [] },
    greet: { params: [{ name: "name" }] },
  },
  "cov.beta": {
    // Param order differs from declaration order below on purpose —
    // the canonical form sorts param names, so this hashes identically
    // to a manifest declaring them sorted.
    step: { params: [{ name: "total" }, { name: "current" }] },
  },
};

describe("i18nManifestHash", () => {
  it("is deterministic — same namespace hashes identically across calls", () => {
    expect(i18nManifestHash("cov.alpha", FIXTURE)).toBe(i18nManifestHash("cov.alpha", FIXTURE));
    expect(i18nManifestHash("cov.beta", FIXTURE)).toBe(i18nManifestHash("cov.beta", FIXTURE));
  });

  it("returns an 8-char lowercase hex digest", () => {
    for (const ns of Object.keys(FIXTURE)) {
      expect(i18nManifestHash(ns, FIXTURE)).toMatch(/^[0-9a-f]{8}$/);
    }
  });

  it("differs across namespaces with different contracts", () => {
    const hashes = new Set(Object.keys(FIXTURE).map((ns) => i18nManifestHash(ns, FIXTURE)));
    // Sanity: the fixture manifest is large enough that a hash
    // function collapsing everything to one digest would be caught.
    expect(hashes.size).toBeGreaterThan(1);
    expect(i18nManifestHash("cov.alpha", FIXTURE)).not.toBe(i18nManifestHash("cov.beta", FIXTURE));
  });

  it("param order is not part of the contract", () => {
    const reordered: I18nManifestShape = {
      "cov.beta": {
        step: { params: [{ name: "current" }, { name: "total" }] },
      },
    };
    expect(i18nManifestHash("cov.beta", reordered)).toBe(i18nManifestHash("cov.beta", FIXTURE));
  });

  it("returns null for namespaces absent from the manifest", () => {
    expect(i18nManifestHash("cov.orphan", FIXTURE)).toBeNull();
    expect(i18nManifestHash("", FIXTURE)).toBeNull();
    expect(i18nManifestHash("not.a.namespace", FIXTURE)).toBeNull();
  });

  it("returns null for every namespace against the shipped empty manifest", () => {
    // Default parameter: no injected manifest → the empty gen file.
    expect(i18nManifestHash("cov.alpha")).toBeNull();
    expect(i18nManifestHash("app")).toBeNull();
  });

  it("matches an independently computed FNV-1a hash of the canonical contract", () => {
    // Recompute the documented canonical form + FNV-1a independently:
    // sorted keys → [key, sorted param names], JSON, FNV-1a 32-bit.
    const fnv1a = (input: string): string => {
      let h = 0x811c9dc5;
      for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      return (h >>> 0).toString(16).padStart(8, "0");
    };
    for (const [ns, entry] of Object.entries(FIXTURE)) {
      const canonical = Object.keys(entry)
        .sort()
        .map((key) => [key, entry[key]!.params.map((p) => p.name).sort()]);
      expect(i18nManifestHash(ns, FIXTURE), ns).toBe(fnv1a(JSON.stringify(canonical)));
    }
  });
});
