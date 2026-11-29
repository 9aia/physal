/**
 * arch/provider-lockin — string literals in port/domain files may not
 * name a provider (model ids, endpoints, product prefixes); they belong
 * in adapters or deploy config. Scans `Literal` nodes and
 * `TemplateLiteral` quasis.
 *
 * Options (`options[0]`):
 * - `patterns?: string[]` — extra provider literal regex sources,
 *   appended to the built-in defaults (major hosted-provider
 *   endpoints/model prefixes). Use this for org- or deployment-specific
 *   providers.
 *
 * Enable per-glob via `lint.jsPlugins` + `lint.overrides` — port/domain
 * source trees, tests relaxed or off.
 */

import { ruleOptions, type AstNode, type Rule, type RuleContext, type Visitor } from "../shared.ts";

export interface ProviderLockinOptions {
  /** Extra regex sources matched against string literals. */
  patterns?: string[];
}

/**
 * Built-in provider literals — model ids, endpoints, product prefixes
 * shared across deployments. Domain code must not hardcode these; they
 * belong in adapters or deploy config. Extend per-consumer via the
 * `patterns` option.
 */
const DEFAULT_PROVIDER_LITERAL_PATTERNS: RegExp[] = [
  /^@cf\//, // Workers-AI-style model ids
  /\bapi\.anthropic\.com\b/,
  /\bapi\.openai\.com\b/,
  /\bgoogleapis\.com\b/, // fonts.googleapis.com css2 + generativelanguage.googleapis.com LLM endpoint
];

const MESSAGE =
  "provider-named literal in port/domain code — move it to an adapter or deploy config";

export const createProviderLockinRule = (): Rule => ({
  create(context: RuleContext): Visitor {
    const extra = ruleOptions<ProviderLockinOptions>(context).patterns ?? [];
    const patterns = [
      ...DEFAULT_PROVIDER_LITERAL_PATTERNS,
      ...extra.map((source) => new RegExp(source)),
    ];
    const check = (node: AstNode, value: unknown) => {
      if (typeof value !== "string") return;
      if (!patterns.some((re) => re.test(value))) return;
      context.report({ node, message: MESSAGE });
    };
    return {
      Literal(node: AstNode) {
        check(node, node.value);
      },
      // Template literals hide provider endpoints the same way —
      // e.g. `https://fonts.googleapis.com/css2?family=${x}` — so
      // every quasi's cooked text is scanned too.
      TemplateLiteral(node: AstNode) {
        for (const quasi of node.quasis ?? []) {
          const cooked = quasi.value?.cooked ?? quasi.value?.raw;
          if (typeof cooked === "string" && patterns.some((re) => re.test(cooked))) {
            context.report({ node: quasi, message: MESSAGE });
            return;
          }
        }
      },
    };
  },
});
