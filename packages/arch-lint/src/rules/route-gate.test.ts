import { describe, expect, it } from "vite-plus/test";

import { createRouteGateRule } from "./route-gate.ts";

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

const importDecl = (source: string, names: string[], importKind = "value") => ({
  type: "ImportDeclaration",
  importKind,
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

const pageGate = () => createRouteGateRule("routes", "plugin-route-gate", "createPluginFileRoute");
const apiGate = () =>
  createRouteGateRule("api-routes", "plugin-api-route-gate", "createPluginApiRoute");

const runScenario = (
  rule: ReturnType<typeof pageGate>,
  routeFile: string,
  helperName: string,
  helperSource = "@physal/server-fns",
) => {
  const helperImport = () => importDecl(helperSource, [helperName]);
  const routeExport = () =>
    exportConst("Route", {
      type: "CallExpression",
      callee: id(helperName),
      arguments: [literal("demo.routes")],
    });

  const bareImportCtx = makeContext(routeFile);
  const bareVisitor = rule.create(bareImportCtx);
  bareVisitor.Program!(
    program([
      importDecl("@tanstack/react-router", ["createFileRoute"]),
      helperImport(),
      routeExport(),
    ]),
  );

  const noHelperCtx = makeContext(routeFile);
  rule.create(noHelperCtx).Program!(program([routeExport()]));

  const wrongIdCtx = makeContext(routeFile);
  const wrongVisitor = rule.create(wrongIdCtx);
  wrongVisitor.Program!(program([helperImport(), routeExport()]));
  wrongVisitor.CallExpression!({
    type: "CallExpression",
    callee: id(helperName),
    arguments: [literal("other.routes")],
  });

  const okCtx = makeContext(routeFile);
  const okVisitor = rule.create(okCtx);
  okVisitor.Program!(program([helperImport(), routeExport()]));
  okVisitor.CallExpression!({
    type: "CallExpression",
    callee: id(helperName),
    arguments: [literal("demo.routes")],
  });

  return { bareImportCtx, noHelperCtx, wrongIdCtx, okCtx };
};

describe("arch/plugin-route-gate", () => {
  const routeFile = "/repo/plugins/demo/src/routes/index.tsx";

  it("flags bare createFileRoute imports", () => {
    expect(
      runScenario(pageGate(), routeFile, "createPluginFileRoute").bareImportCtx.reports,
    ).toHaveLength(1);
  });

  it("flags Route exports without the helper import", () => {
    expect(
      runScenario(pageGate(), routeFile, "createPluginFileRoute").noHelperCtx.reports,
    ).toHaveLength(1);
  });

  it("flags wrong gate id literals", () => {
    expect(
      runScenario(pageGate(), routeFile, "createPluginFileRoute").wrongIdCtx.reports,
    ).toHaveLength(1);
  });

  it("accepts a correctly gated route", () => {
    expect(runScenario(pageGate(), routeFile, "createPluginFileRoute").okCtx.reports).toHaveLength(
      0,
    );
  });

  it("ignores api-routes and test files", () => {
    for (const file of [
      "/repo/plugins/demo/src/api-routes/jobs.ts",
      "/repo/plugins/demo/src/routes/index.test.tsx",
    ]) {
      const ctx = makeContext(file);
      const visitor = pageGate().create(ctx);
      visitor.Program?.(program([importDecl("@tanstack/react-router", ["createFileRoute"])]));
      expect(ctx.reports).toHaveLength(0);
    }
  });
});

describe("arch/plugin-api-route-gate", () => {
  const routeFile = "/repo/plugins/demo/src/api-routes/jobs.ts";

  it("flags bare createFileRoute imports", () => {
    expect(
      runScenario(apiGate(), routeFile, "createPluginApiRoute").bareImportCtx.reports,
    ).toHaveLength(1);
  });

  it("flags Route exports without the helper import", () => {
    expect(
      runScenario(apiGate(), routeFile, "createPluginApiRoute").noHelperCtx.reports,
    ).toHaveLength(1);
  });

  it("flags wrong gate id literals", () => {
    expect(
      runScenario(apiGate(), routeFile, "createPluginApiRoute").wrongIdCtx.reports,
    ).toHaveLength(1);
  });

  it("accepts a correctly gated route", () => {
    expect(runScenario(apiGate(), routeFile, "createPluginApiRoute").okCtx.reports).toHaveLength(0);
  });

  it("ignores page routes and test files", () => {
    for (const file of [
      "/repo/plugins/demo/src/routes/index.tsx",
      "/repo/plugins/demo/src/api-routes/jobs.test.ts",
    ]) {
      const ctx = makeContext(file);
      const visitor = apiGate().create(ctx);
      visitor.Program?.(program([importDecl("@tanstack/react-router", ["createFileRoute"])]));
      expect(ctx.reports).toHaveLength(0);
    }
  });

  it("honours custom helperModule/routerPackage options", () => {
    const ctx = makeContext(routeFile, [
      { helperModule: "@acme/server-fns", routerPackage: "@acme/router" },
    ]);
    const visitor = apiGate().create(ctx);
    visitor.Program!(
      program([
        importDecl("@acme/router", ["createFileRoute"]),
        importDecl("@acme/server-fns", ["createPluginApiRoute"]),
        exportConst("Route", {
          type: "CallExpression",
          callee: id("createPluginApiRoute"),
          arguments: [literal("demo.routes")],
        }),
      ]),
    );
    // bare createFileRoute from the custom router package is banned
    expect(ctx.reports).toHaveLength(1);
  });
});
