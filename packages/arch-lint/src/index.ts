/**
 * @physal/arch-lint — generic architecture lint rules for
 * physal-style plugin/port layouts.
 *
 * - `arch` (default export): the oxlint JS plugin — all nine rules
 *   under one plugin id (`arch/<rule>`).
 * - `arch.physal()` / `arch.consumer({...})` / `arch.ui()`: preset
 *   factories returning vite-plus `lint` config fragments.
 * - `create*Rule` factories + option types for custom wiring.
 */

export { default } from "./plugin.ts";
export { default as archPlugin } from "./plugin.ts";

export {
  arch,
  consumer,
  physal,
  ui,
  type ArchLintFragment,
  type ConsumerOptions,
  type UiPresetOptions,
} from "./presets.ts";

export type { AstNode, Rule, RuleContext, RuleOptions, Visitor } from "./shared.ts";

export { createClientContractRule, type ClientContractOptions } from "./rules/client-contract.ts";
export { createDriverContractRule, type DriverContractOptions } from "./rules/driver-contract.ts";
export { createNoHardcodedColorsRule } from "./rules/no-hardcoded-colors.ts";
export {
  createPackageBoundaryRule,
  type PackageBoundaryOptions,
} from "./rules/package-boundary.ts";
export { createPluginContractRule, type PluginContractOptions } from "./rules/plugin-contract.ts";
export { createProviderLockinRule, type ProviderLockinOptions } from "./rules/provider-lockin.ts";
export { createRouteGateRule, type RouteGateOptions } from "./rules/route-gate.ts";
export { createTenantScopeRule, type TenantScopeOptions } from "./rules/tenant-scope.ts";
