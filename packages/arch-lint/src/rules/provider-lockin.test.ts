import { describe, expect, it } from "vite-plus/test";

import { createProviderLockinRule } from "./provider-lockin.ts";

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

describe("arch/provider-lockin", () => {
  it("flags provider literals and ignores innocent strings", () => {
    const ctx = makeContext("packages/kernel/src/port.ts");
    const visitor = createProviderLockinRule().create(ctx);
    visitor.Literal!(literal("@cf/meta/llama-3.1-8b"));
    visitor.Literal!(literal("https://api.openai.com/v1/chat"));
    visitor.Literal!(literal("an innocent string"));
    visitor.Literal!(literal(42));
    expect(ctx.reports).toHaveLength(2);
  });

  it("flags provider literals in template literal quasis", () => {
    const ctx = makeContext("packages/kernel/src/port.ts");
    const visitor = createProviderLockinRule().create(ctx);
    visitor.TemplateLiteral!({
      type: "TemplateLiteral",
      quasis: [
        {
          type: "TemplateElement",
          value: { cooked: "https://fonts.googleapis.com/css2?family=", raw: "" },
        },
        { type: "TemplateElement", value: { cooked: "&display=swap", raw: "" } },
      ],
      expressions: [],
    });
    expect(ctx.reports).toHaveLength(1);
  });

  it("honours extra provider patterns from rule options", () => {
    const ctx = makeContext("packages/kernel/src/port.ts", [
      { patterns: ["\\bexample-provider\\.internal\\b"] },
    ]);
    const visitor = createProviderLockinRule().create(ctx);
    visitor.Literal!(literal("https://example-provider.internal/v1"));
    visitor.Literal!(literal("https://api.anthropic.com/v1"));
    expect(ctx.reports).toHaveLength(2);
  });
});
