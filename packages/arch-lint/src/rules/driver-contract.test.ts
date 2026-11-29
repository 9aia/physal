import { describe, expect, it } from "vite-plus/test";

import { createDriverContractRule } from "./driver-contract.ts";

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

const importDecl = (source: string, names: string[]) => ({
  type: "ImportDeclaration",
  importKind: "value",
  source: literal(source),
  specifiers: names.map((n) => ({
    type: "ImportSpecifier",
    local: id(n),
    imported: id(n),
  })),
});

const exportConst = (name: string, init: unknown) => ({
  type: "ExportNamedDeclaration",
  declaration: {
    type: "VariableDeclaration",
    declarations: [{ type: "VariableDeclarator", id: id(name), init }],
  },
});

const program = (body: unknown[]) => ({ type: "Program", body });

const runProgram = (filename: string, body: unknown[], options: unknown[] = []) => {
  const ctx = makeContext(filename, options);
  createDriverContractRule().create(ctx).Program!(program(body));
  return ctx.reports;
};

const descriptor = exportConst("recallDriver", { type: "ObjectExpression", properties: [] });

describe("arch/driver-contract", () => {
  it("flags untyped driver descriptors", () => {
    expect(runProgram("/repo/packages/bot/src/drivers.ts", [descriptor])).toHaveLength(1);
  });

  it("accepts descriptors when Driver is imported from a *-suffixed framework package", () => {
    expect(
      runProgram("/repo/packages/bot/src/drivers.ts", [
        importDecl("@physal/driver-framework", ["Driver"]),
        descriptor,
      ]),
    ).toHaveLength(0);
    expect(
      runProgram("/repo/packages/bot/src/drivers.ts", [
        importDecl("driver-framework", ["Driver"]),
        descriptor,
      ]),
    ).toHaveLength(0);
  });

  it("ignores Driver imports from unrelated packages", () => {
    expect(
      runProgram("/repo/packages/bot/src/drivers.ts", [
        importDecl("@physal/other", ["Driver"]),
        descriptor,
      ]),
    ).toHaveLength(1);
  });

  it("honours a custom frameworkPackage option", () => {
    expect(
      runProgram(
        "/repo/packages/bot/src/drivers.ts",
        [importDecl("@acme/drivers", ["Driver"]), descriptor],
        [{ frameworkPackage: "@acme/drivers" }],
      ),
    ).toHaveLength(0);
  });

  it("ignores function exports but still flags descriptors in any file", () => {
    const fnExport = {
      type: "ExportNamedDeclaration",
      declaration: {
        type: "FunctionDeclaration",
        id: id("resolveDriver"),
      },
    };
    expect(runProgram("/repo/packages/bot/src/drivers.ts", [fnExport])).toHaveLength(0);
    expect(runProgram("/repo/packages/bot/src/other.ts", [descriptor])).toHaveLength(1);
  });
});
