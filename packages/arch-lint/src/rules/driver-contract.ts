/**
 * arch/driver-contract — any file exporting a `*Driver`/`*Drivers`
 * descriptor (object or array literal) must import `Driver` from the
 * driver-framework package, keeping port→impl selection typed.
 * Function exports that merely end in *Driver(s) — e.g. the framework's
 * own `resolveDriver` helpers — are not descriptors and are ignored.
 *
 * Options (`options[0]`):
 * - `frameworkPackage?: string` — package name (or scope suffix) the
 *   `Driver` type must come from (default `"driver-framework"`, which
 *   matches `driver-framework`, `@scope/driver-framework`, …).
 *
 * Enable via `lint.jsPlugins` + `lint.overrides` on source trees that
 * declare driver descriptors.
 */

import {
  exportedNames,
  namedImports,
  ruleOptions,
  topLevelDeclarators,
  type AstNode,
  type Rule,
  type RuleContext,
  type Visitor,
} from "../shared.ts";

export interface DriverContractOptions {
  /** Driver-framework package name — exact or `@scope/`-suffixed. */
  frameworkPackage?: string;
}

const DEFAULT_FRAMEWORK_PACKAGE = "driver-framework";
const DRIVER_NAME_RE = /Drivers?$/;

/** Package name segment of an import specifier (`@scope/pkg` aware). */
const packageNameOf = (source: string): string => {
  const parts = source.split("/");
  return source.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
};

/** Whether `source` resolves to the configured framework package. */
const isFrameworkSource = (source: string, frameworkPackage: string): boolean => {
  const pkg = packageNameOf(source);
  return pkg === frameworkPackage || pkg.endsWith(`/${frameworkPackage}`);
};

export const createDriverContractRule = (): Rule => ({
  create(context: RuleContext): Visitor {
    const frameworkPackage =
      ruleOptions<DriverContractOptions>(context).frameworkPackage ?? DEFAULT_FRAMEWORK_PACKAGE;
    return {
      Program(node: AstNode) {
        const decls = topLevelDeclarators(node);
        const exported = exportedNames(node);

        // Driver descriptors are data: object literals (`recallDriver`)
        // or arrays of them (`llmDrivers`). Function exports that merely
        // end in *Driver(s) — e.g. driver-framework's own `resolveDriver`
        // helpers — are not descriptors and are ignored.
        const descriptors = [];
        for (const name of exported) {
          if (!DRIVER_NAME_RE.test(name)) continue;
          const declarator = decls.get(name);
          const init = declarator?.init;
          if (init?.type === "ObjectExpression" || init?.type === "ArrayExpression") {
            descriptors.push(declarator);
          }
        }
        if (descriptors.length === 0) return;

        const importsDriver = [...namedImports(node).values()].some(
          (entry) =>
            entry.imported === "Driver" && isFrameworkSource(entry.source, frameworkPackage),
        );
        if (importsDriver) return;

        for (const d of descriptors) {
          context.report({
            node: d,
            message: `files exporting *Driver(s) descriptors must import \`Driver\` from the driver-framework package ("${frameworkPackage}") (arch/driver-contract)`,
          });
        }
      },
    };
  },
});
