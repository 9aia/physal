import { describe, expect, it } from "vite-plus/test";

import { createClientContractRule } from "./client-contract.ts";

const makeContext = (filename: string, options: unknown[] = []) => {
  const reports: { node: unknown; message: string }[] = [];
  return {
    filename,
    options,
    reports,
    report: (d: { node: unknown; message: string }) => reports.push(d),
  };
};

const literal = (value: unknown) => ({ type: "Literal", value });

const importDecl = (source: string, names: string[] = [], importKind = "value") => ({
  type: "ImportDeclaration",
  importKind,
  source: literal(source),
  specifiers: names.map((n) => ({
    type: "ImportSpecifier",
    local: { type: "Identifier", name: n },
    imported: { type: "Identifier", name: n },
  })),
});

const filename = "/repo/plugins/consultations/src/client.ts";
const visit = (source: string, importKind = "value", options: unknown[] = []) => {
  const ctx = makeContext(filename, options);
  createClientContractRule().create(ctx).ImportDeclaration!(importDecl(source, ["x"], importKind));
  return ctx.reports;
};

describe("arch/client-contract", () => {
  it("flags server-side value imports in client.ts", () => {
    expect(visit("@physal/db")).toHaveLength(1);
    expect(visit("@physal/server-fns")).toHaveLength(1);
    expect(visit("effect")).toHaveLength(1);
  });

  it("allows allowlisted value imports and type imports", () => {
    expect(visit("@physal/kernel")).toHaveLength(0);
    expect(visit("react")).toHaveLength(0);
    expect(visit("./view.tsx")).toHaveLength(0);
    expect(visit("@physal/db", "type")).toHaveLength(0);
  });

  it("honours extraAllowlist and allowlist overrides", () => {
    expect(visit("@acme/ui/button", "value", [{ extraAllowlist: ["@acme/"] }])).toHaveLength(0);
    expect(
      visit("@physal/kernel", "value", [{ allowlist: [], kernelPackage: "@other/kernel" }]),
    ).toHaveLength(1);
    expect(
      visit("@other/kernel", "value", [{ allowlist: [], kernelPackage: "@other/kernel" }]),
    ).toHaveLength(0);
  });

  it("ignores non-client entry files", () => {
    const ctx = makeContext("/repo/plugins/demo/src/index.ts");
    createClientContractRule().create(ctx).ImportDeclaration!(importDecl("@physal/db", ["db"]));
    expect(ctx.reports).toHaveLength(0);
  });
});
