import { describe, expect, it } from "vite-plus/test";

import { createTenantScopeRule } from "./tenant-scope.ts";

// Fake Oxlint context: visitors are looked up by node type on the object
// returned from rule.create(context); context.report collects diagnostics.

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
const callExpr = (callee: string) => ({
  type: "CallExpression",
  callee: id(callee),
  arguments: [{ type: "ObjectExpression", properties: [] }],
});

const memberCall = (method: string, argName: string | null) => ({
  type: "CallExpression",
  callee: {
    type: "MemberExpression",
    computed: false,
    property: id(method),
  },
  arguments: argName === null ? [] : [id(argName)],
});

// Fresh rule instance per test — the rule keeps cross-file state on
// itself, so sharing one instance would leak between cases.
const rule = () => createTenantScopeRule();

describe("arch/tenant-scope", () => {
  it("records tenantTable exports from schema modules", () => {
    const ctx = makeContext("/repo/plugins/demo/src/schema.ts");
    rule()
      .create(ctx)
      .Program(
        program([
          importDecl("@physal/tenant", ["tenantTable"]),
          exportConst("docs", callExpr("tenantTable")),
        ]),
      );
    expect(ctx.reports).toHaveLength(0);
  });

  it("flags raw queries on imported tenant tables", () => {
    const r = rule();
    const schemaCtx = makeContext("/repo/plugins/demo/src/schema.ts");
    r.create(schemaCtx).Program!(
      program([
        importDecl("@physal/tenant", ["tenantTable"]),
        exportConst("docs", callExpr("tenantTable")),
      ]),
    );

    const ctx = makeContext("/repo/plugins/demo/src/service.ts");
    const visitor = r.create(ctx);
    visitor.Program!(program([importDecl("./schema.ts", ["docs"])]));
    visitor.CallExpression!(memberCall("from", "docs"));
    visitor.CallExpression!(memberCall("insert", "docs"));
    expect(ctx.reports).toHaveLength(2);
  });

  it("flags db.query.<tenantTable> relational access", () => {
    const r = rule();
    const schemaCtx = makeContext("/repo/plugins/demo/src/schema.ts");
    r.create(schemaCtx).Program!(
      program([
        importDecl("@physal/tenant", ["tenantTable"]),
        exportConst("docs", callExpr("tenantTable")),
      ]),
    );

    const ctx = makeContext("/repo/plugins/demo/src/rel.ts");
    const visitor = r.create(ctx);
    visitor.Program!(program([importDecl("./schema.ts", ["docs"])]));
    visitor.MemberExpression!({
      type: "MemberExpression",
      computed: false,
      property: id("docs"),
      object: {
        type: "MemberExpression",
        computed: false,
        property: id("query"),
        object: id("db"),
      },
    });
    expect(ctx.reports).toHaveLength(1);
  });

  it("flags .delete(tenantTable) but not other tables", () => {
    const r = rule();
    const schemaCtx = makeContext("/repo/plugins/demo/src/schema.ts");
    r.create(schemaCtx).Program!(
      program([
        importDecl("@physal/tenant", ["tenantTable"]),
        exportConst("docs", callExpr("tenantTable")),
      ]),
    );

    const ctx = makeContext("/repo/plugins/demo/src/ok.ts");
    const visitor = r.create(ctx);
    visitor.Program!(program([importDecl("./schema.ts", ["docs"])]));
    visitor.CallExpression!(memberCall("from", "otherTable"));
    visitor.CallExpression!(memberCall("delete", "docs"));
    expect(ctx.reports).toHaveLength(1);
  });

  it("exempts test files", () => {
    const schemaCtx = makeContext("/repo/plugins/demo/src/schema.ts");
    const r = rule();
    r.create(schemaCtx).Program!(
      program([
        importDecl("@physal/tenant", ["tenantTable"]),
        exportConst("docs", callExpr("tenantTable")),
      ]),
    );

    const ctx = makeContext("/repo/plugins/demo/src/service.test.ts");
    const visitor = r.create(ctx);
    visitor.Program!(program([importDecl("./schema.ts", ["docs"])]));
    visitor.CallExpression!(memberCall("from", "docs"));
    expect(ctx.reports).toHaveLength(0);
  });

  it("honours custom tenantPackage/importScope options for scope imports", () => {
    const r = rule();
    // Schema module reached via a scoped package specifier.
    const schemaCtx = makeContext("/repo/packages/demo/src/schema.ts");
    r.create(schemaCtx).Program!(
      program([
        importDecl("@acme/tenant", ["tenantTable"]),
        exportConst("docs", callExpr("tenantTable")),
      ]),
    );

    const ctx = makeContext("/repo/packages/demo/src/service.ts", [
      { tenantPackage: "@acme/tenant", importScope: "@acme/", packageDirs: ["packages"] },
    ]);
    const visitor = r.create(ctx);
    visitor.Program!(program([importDecl("@acme/demo/schema", ["docs"])]));
    visitor.CallExpression!(memberCall("from", "docs"));
    expect(ctx.reports).toHaveLength(1);
  });
});
