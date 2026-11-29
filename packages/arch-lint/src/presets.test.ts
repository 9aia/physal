import { describe, expect, it } from "vite-plus/test";

import { arch, consumer, physal, ui } from "./presets.ts";

const ARCH_RULE_IDS = [
  "arch/no-hardcoded-colors",
  "arch/provider-lockin",
  "arch/package-boundary",
  "arch/tenant-scope",
  "arch/plugin-contract",
  "arch/plugin-route-gate",
  "arch/plugin-api-route-gate",
  "arch/client-contract",
  "arch/driver-contract",
];

/** Every `arch/<rule>` id referenced by any override's rules. */
const archRuleUsages = (fragment: ReturnType<typeof consumer>) =>
  fragment.overrides.flatMap((o) =>
    Object.entries(o.rules ?? {})
      .filter(([id]) => id.startsWith("arch/"))
      .map(([id, setting]) => ({ id, setting, files: o.files })),
  );

describe("arch.consumer()", () => {
  const fragment = consumer({
    portPackages: ["kernel", "db"],
    portExtraGlobs: ["evals/**/*.{ts,tsx}"],
    portExtraTestGlobs: ["evals/**/*.test.{ts,tsx}"],
    implPackages: ["db-sqlite"],
    implImportPatterns: ["**/apps/**"],
    providerLockinExemptions: ["plugins/theme/src/assets.ts"],
  });

  it("registers the @physal/arch-lint jsPlugin", () => {
    expect(fragment.jsPlugins).toEqual([{ name: "arch", specifier: "@physal/arch-lint" }]);
  });

  it("covers all nine arch rules", () => {
    const ids = new Set(archRuleUsages(fragment).map((u) => u.id));
    expect([...ids].sort()).toEqual([...ARCH_RULE_IDS].sort());
  });

  it("enables every rule as error on its source globs", () => {
    for (const id of ARCH_RULE_IDS) {
      const usages = archRuleUsages(fragment).filter((u) => u.id === id);
      expect(
        usages.some((u) =>
          Array.isArray(u.setting) ? u.setting[0] === "error" : u.setting === "error",
        ),
        `${id} has no "error" override`,
      ).toBe(true);
    }
  });

  it("turns test-scoped rules off on the test globs", () => {
    const usages = archRuleUsages(fragment);
    for (const id of ["arch/provider-lockin", "arch/tenant-scope", "arch/no-hardcoded-colors"]) {
      expect(
        usages.some((u) => u.id === id && u.setting === "off"),
        `${id} has no "off" override`,
      ).toBe(true);
    }
  });

  it("keeps the port/domain import restrictions on the port globs", () => {
    const portBlock = fragment.overrides.find((o) =>
      (o.files as string[]).includes("plugins/**/*.{ts,tsx}"),
    );
    expect(portBlock).toBeDefined();
    const restricted = (portBlock!.rules as any)["no-restricted-imports"];
    expect(restricted[0]).toBe("error");
    expect(restricted[1].patterns).toEqual(
      expect.arrayContaining([
        "@physal/db-sqlite",
        "@physal/db-sqlite/**",
        "**/apps/**",
        "node:*",
        "cloudflare:*",
      ]),
    );
    const globals = (portBlock!.rules as any)["no-restricted-globals"];
    expect(globals[0]).toBe("error");
    expect(globals.slice(1).map((g: any) => g.name)).toEqual(["process", "Bun", "Deno"]);
  });

  it("carries the provider-lockin file exemptions", () => {
    const exemption = fragment.overrides.find(
      (o) =>
        (o.rules as any)?.["arch/provider-lockin"] === "off" &&
        (o.files as string[]).includes("plugins/theme/src/assets.ts"),
    );
    expect(exemption).toBeDefined();
  });

  it("passes rule options through to arch rules", () => {
    const tenant = fragment.overrides.find((o) =>
      Array.isArray((o.rules as any)?.["arch/tenant-scope"]),
    );
    expect((tenant!.rules as any)["arch/tenant-scope"][1]).toEqual({});
  });
});

describe("arch.physal()", () => {
  const fragment = physal();

  it("targets the packages/* layout with @physal scope", () => {
    expect(fragment.jsPlugins).toEqual([{ name: "arch", specifier: "@physal/arch-lint" }]);
    const allFiles = fragment.overrides.flatMap((o) => o.files as string[]);
    expect(allFiles).toContain(
      "packages/{authz,codegen,config,cron-port,crypto,db,dsl,i18n,jobs-port,json-schema,media,outbox,pubsub-port,queues-port,scheduler-port,seed,statemachine,tenant}/src/**/*.{ts,tsx}",
    );
    expect(allFiles).not.toContain("plugins/**/*.{ts,tsx}");
    expect(allFiles).toContain("packages/**/*.{ts,tsx}");
  });

  it("bans adapter packages on port globs", () => {
    const portBlock = fragment.overrides.find((o) =>
      (o.files as string[]).some((f) => f.includes("scheduler-port")),
    );
    const restricted = (portBlock!.rules as any)["no-restricted-imports"];
    expect(restricted[1].patterns).toEqual(
      expect.arrayContaining([
        "@physal/db-sqlite",
        "@physal/jobs-transport-redis/**",
        "@physal/scheduler-do",
      ]),
    );
  });

  it("configures tenant-scope for @physal/tenant", () => {
    const usages = archRuleUsages(fragment).filter((u) => u.id === "arch/tenant-scope");
    const configured = usages.find((u) => Array.isArray(u.setting));
    expect(configured).toBeDefined();
    expect((configured!.setting as any[])[1]).toMatchObject({
      tenantPackageDirs: ["packages"],
      importScope: "@physal/",
    });
  });
});

describe("arch.ui()", () => {
  it("enables only no-hardcoded-colors with default globs", () => {
    const fragment = ui();
    expect(fragment.jsPlugins).toEqual([{ name: "arch", specifier: "@physal/arch-lint" }]);
    expect(fragment.overrides).toHaveLength(2);
    expect(fragment.overrides[0].rules).toEqual({
      "arch/no-hardcoded-colors": "error",
    });
    expect(fragment.overrides[0].files).toEqual(
      expect.arrayContaining(["src/**/*.{ts,tsx}", "*.stories.*"]),
    );
    expect(fragment.overrides[1].rules).toEqual({
      "arch/no-hardcoded-colors": "off",
    });
    expect(fragment.overrides[1].files).toEqual(expect.arrayContaining(["**/*.test.{ts,tsx}"]));
  });

  it("accepts custom source/test globs", () => {
    const fragment = ui({
      sources: ["app/**/*.tsx"],
      tests: ["app/**/*.test.tsx"],
    });
    expect(fragment.overrides[0].files).toEqual(["app/**/*.tsx"]);
    expect(fragment.overrides[1].files).toEqual(["app/**/*.test.tsx"]);
  });

  it("is reachable through the arch namespace", () => {
    expect(arch.physal).toBe(physal);
    expect(arch.consumer).toBe(consumer);
    expect(arch.ui).toBe(ui);
  });
});
