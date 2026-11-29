import { describe, expect, it } from "vite-plus/test";

import { createPluginContractRule } from "./plugin-contract.ts";

const makeContext = (filename: string, options: unknown[] = []) => {
  const reports: { node: unknown; message: string }[] = [];
  return {
    filename,
    options,
    reports,
    report: (d: { node: unknown; message: string }) => reports.push(d),
  };
};

const id = (name: string) => ({ type: "Identifier", name });
const literal = (value: unknown) => ({ type: "Literal", value });

const importDecl = (source: string, names: (string | { imported: string; local?: string })[]) => ({
  type: "ImportDeclaration",
  importKind: "value",
  source: literal(source),
  specifiers: names.map((n) => {
    const imported = typeof n === "string" ? n : n.imported;
    const local = typeof n === "string" ? n : (n.local ?? n.imported);
    return { type: "ImportSpecifier", local: id(local), imported: id(imported) };
  }),
});

const exportConst = (name: string, init: unknown) => ({
  type: "ExportNamedDeclaration",
  declaration: {
    type: "VariableDeclaration",
    declarations: [{ type: "VariableDeclarator", id: id(name), init }],
  },
});

const program = (body: unknown[]) => ({ type: "Program", body });
const callExpr = (callee: string) => ({
  type: "CallExpression",
  callee: id(callee),
  arguments: [{ type: "ObjectExpression", properties: [] }],
});

const runProgram = (filename: string, body: unknown[], options: unknown[] = []) => {
  const ctx = makeContext(filename, options);
  createPluginContractRule().create(ctx).Program!(program(body));
  return ctx.reports;
};

describe("arch/plugin-contract", () => {
  it("accepts a definePlugin entry", () => {
    const reports = runProgram("/repo/plugins/demo/src/index.ts", [
      importDecl("@physal/kernel", [{ imported: "definePlugin", local: "definePlugin" }]),
      exportConst("plugins", { type: "ArrayExpression", elements: [callExpr("definePlugin")] }),
    ]);
    expect(reports).toHaveLength(0);
  });

  it("accepts a clientStub entry in client.ts", () => {
    const reports = runProgram("/repo/plugins/demo/src/client.ts", [
      importDecl("@physal/kernel", [{ imported: "clientStub", local: "clientStub" }]),
      exportConst("plugins", { type: "ArrayExpression", elements: [callExpr("clientStub")] }),
    ]);
    expect(reports).toHaveLength(0);
  });

  it("rejects a clientStub entry in index.ts", () => {
    const reports = runProgram("/repo/plugins/demo/src/index.ts", [
      importDecl("@physal/kernel", [{ imported: "clientStub", local: "clientStub" }]),
      exportConst("plugins", { type: "ArrayExpression", elements: [callExpr("clientStub")] }),
    ]);
    expect(reports).toHaveLength(1);
  });

  it("flags missing/empty plugins export", () => {
    const reports = runProgram("/repo/plugins/demo/src/index.ts", [
      exportConst("plugins", { type: "ArrayExpression", elements: [] }),
    ]);
    expect(reports).toHaveLength(1);
  });

  it("flags non-definePlugin entries", () => {
    const reports = runProgram("/repo/plugins/demo/src/index.ts", [
      importDecl("@physal/kernel", [{ imported: "definePlugin", local: "definePlugin" }]),
      exportConst("plugins", {
        type: "ArrayExpression",
        elements: [{ type: "Identifier", name: "notAPlugin" }],
      }),
    ]);
    expect(reports).toHaveLength(1);
  });

  it("ignores non-entry files", () => {
    const reports = runProgram("/repo/plugins/demo/src/other.ts", [
      exportConst("plugins", { type: "ArrayExpression", elements: [] }),
    ]);
    expect(reports).toHaveLength(0);
  });

  it("honours custom kernelPackage and pluginDir options", () => {
    const reports = runProgram(
      "/repo/modules/shop/src/index.ts",
      [
        importDecl("@acme/kernel", [{ imported: "definePlugin", local: "definePlugin" }]),
        exportConst("plugins", {
          type: "ArrayExpression",
          elements: [callExpr("definePlugin")],
        }),
      ],
      [{ kernelPackage: "@acme/kernel", pluginDir: "modules" }],
    );
    expect(reports).toHaveLength(0);
  });
});
