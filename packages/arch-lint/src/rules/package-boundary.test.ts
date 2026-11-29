import { describe, expect, it } from "vite-plus/test";

import { createPackageBoundaryRule } from "./package-boundary.ts";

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
const importDecl = (source: string) => ({
  type: "ImportDeclaration",
  source: literal(source),
  specifiers: [],
});

const run = (filename: string, source: string, options: unknown[] = []) => {
  const ctx = makeContext(filename, options);
  // Exempt files get an empty visitor set — optional-call keeps the
  // smoke test honest (no visitors ⇒ no reports).
  createPackageBoundaryRule().create(ctx).ImportDeclaration?.(importDecl(source));
  return ctx.reports;
};

describe("arch/package-boundary", () => {
  it("flags relative imports escaping the package root", () => {
    expect(run("/repo/plugins/demo/src/index.ts", "../../other/src/schema.ts")).toHaveLength(1);
    expect(
      run("/repo/plugins/demo/src/index.ts", "../../../packages/db/src/table.ts"),
    ).toHaveLength(1);
  });

  it("allows in-package, ./ and package specifiers", () => {
    expect(run("/repo/plugins/demo/src/routes/x.tsx", "../../guard.ts")).toHaveLength(0);
    expect(run("/repo/plugins/demo/src/index.ts", "./schema.ts")).toHaveLength(0);
    expect(run("/repo/plugins/demo/src/index.ts", "@physal/db/schema")).toHaveLength(0);
  });

  it("exempts schema.ts, generated aggregations and test files", () => {
    expect(run("/repo/plugins/demo/src/schema.ts", "../../groups/src/schema.ts")).toHaveLength(0);
    expect(
      run("/repo/packages/db/src/schema.gen.ts", "../../../plugins/audit/src/schema.ts"),
    ).toHaveLength(0);
    expect(
      run("/repo/packages/app-host/src/index.test.ts", "../../../plugins/audit/src/index.ts"),
    ).toHaveLength(0);
  });

  it("honours a custom packageDirs option", () => {
    // With only "libs" configured, plugins/ is not a package root, so a
    // relative import out of libs/demo still resolves inside the file's
    // own dir tree but crossing into another libs package is flagged.
    expect(
      run("/repo/libs/demo/src/index.ts", "../../other/src/x.ts", [{ packageDirs: ["libs"] }]),
    ).toHaveLength(1);
    expect(
      run("/repo/libs/demo/src/index.ts", "../sibling/src/x.ts", [{ packageDirs: ["libs"] }]),
    ).toHaveLength(0);
  });
});
