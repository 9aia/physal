import { describe, expect, it } from "vite-plus/test";

import {
  BASE_LOCALE,
  i18nMessagesFor,
  JOB_LOCALES,
  isJobLocale,
  opsMessages,
  queueMessages,
  type OpsMessages,
  type QueueMessages,
} from "./i18n.ts";

/** Every string leaf of a catalog (functions are exercised separately). */
const leaves = (node: unknown): string[] =>
  typeof node === "string"
    ? [node]
    : node && typeof node === "object"
      ? Object.values(node).flatMap(leaves)
      : [];

/** Every function leaf of a catalog. */
const functionsOf = (
  node: unknown,
  out: Array<(...args: any[]) => unknown> = [],
): Array<(...args: any[]) => unknown> => {
  if (typeof node === "function") out.push(node as (...args: any[]) => unknown);
  else if (node !== null && typeof node === "object")
    for (const value of Object.values(node)) functionsOf(value, out);
  return out;
};

describe("ops catalogs", () => {
  it("resolves known locales and falls back to the base locale", () => {
    expect(opsMessages("pt-BR").runtimeTitle).toBe("Runtime");
    expect(opsMessages("es").runtimeTitle).toBe("Runtime");
    expect(opsMessages("fr")).toBe(opsMessages(BASE_LOCALE));
  });

  it("has no blank copy in any locale", () => {
    for (const locale of JOB_LOCALES) {
      expect(leaves(opsMessages(locale)).every((s) => s.trim() !== "")).toBe(true);
    }
  });

  it("formats the storage-count strings", () => {
    const expected: Record<string, string> = {
      en: "3 objects",
      "pt-BR": "3 objetos",
      es: "3 objetos",
    };
    for (const locale of JOB_LOCALES) {
      const m = opsMessages(locale) as OpsMessages;
      expect(m.storageObjects(3)).toBe(expected[locale]);
      // singular forms
      expect(m.storageObjects(1)).toBe(locale === "en" ? "1 object" : "1 objeto");
    }
  });

  it("every ops catalog function returns copy in every locale", () => {
    for (const locale of JOB_LOCALES) {
      for (const fn of functionsOf(opsMessages(locale))) {
        for (const args of [[1], [2], ["x"], [0]]) {
          expect(typeof fn(...args)).toBe("string");
        }
      }
    }
  });
});

describe("queue catalogs", () => {
  it("resolves known locales and falls back to the base locale", () => {
    expect(queueMessages("pt-BR").title).toBe("Tarefas");
    expect(queueMessages("es").title).toBe("Tareas");
    expect(queueMessages("fr")).toBe(queueMessages(BASE_LOCALE));
  });

  it("has no blank copy in any locale", () => {
    for (const locale of JOB_LOCALES) {
      expect(leaves(queueMessages(locale)).every((s) => s.trim() !== "")).toBe(true);
    }
  });

  it("has no untranslated English leaks in pt-BR/es", () => {
    const pt = queueMessages("pt-BR") as unknown as Record<string, unknown>;
    const es = queueMessages("es") as unknown as Record<string, unknown>;
    const en = queueMessages("en") as unknown as Record<string, unknown>;
    // Spot-check keys that must differ from English.
    for (const key of ["title", "queuesTitle", "runsTitle", "enqueueTitle"]) {
      expect(pt[key]).not.toBe(en[key]);
      expect(es[key]).not.toBe(en[key]);
    }
  });

  it("parametrized messages render with args", () => {
    const m: QueueMessages = queueMessages("en");
    expect(m.description(3)).toContain("3");
    expect(m.description(1)).toContain("1");
  });

  it("every queue catalog function returns copy in every locale", () => {
    for (const locale of JOB_LOCALES) {
      for (const fn of functionsOf(queueMessages(locale))) {
        for (const args of [[1], [2], ["x"], [0]]) {
          expect(typeof fn(...args)).toBe("string");
        }
      }
    }
  });
});

describe("i18nMessagesFor", () => {
  it("merges the ops and queue catalogs per locale, with base fallback", () => {
    for (const locale of JOB_LOCALES) {
      expect(i18nMessagesFor(locale)).toEqual({
        ...opsMessages(locale),
        ...queueMessages(locale),
      });
    }
    expect(i18nMessagesFor("fr")).toEqual({
      ...opsMessages(BASE_LOCALE),
      ...queueMessages(BASE_LOCALE),
    });
  });
});
