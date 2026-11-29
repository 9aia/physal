/**
 * The `arch` oxlint JS plugin — all nine architecture rules under one
 * plugin id, so consumers get a unified `arch/<rule>` namespace:
 *
 * - arch/no-hardcoded-colors
 * - arch/provider-lockin
 * - arch/package-boundary
 * - arch/tenant-scope
 * - arch/plugin-contract
 * - arch/plugin-route-gate
 * - arch/plugin-api-route-gate
 * - arch/client-contract
 * - arch/driver-contract
 *
 * Rules read their per-rule options object (`options[0]`) for
 * org-specific names — package dirs, kernel/server-fns packages,
 * tenant package, provider patterns. The preset factories in
 * `./presets.ts` wire sensible defaults per layout.
 */

import { createClientContractRule } from "./rules/client-contract.ts";
import { createDriverContractRule } from "./rules/driver-contract.ts";
import { createNoHardcodedColorsRule } from "./rules/no-hardcoded-colors.ts";
import { createPackageBoundaryRule } from "./rules/package-boundary.ts";
import { createPluginContractRule } from "./rules/plugin-contract.ts";
import { createProviderLockinRule } from "./rules/provider-lockin.ts";
import { createRouteGateRule } from "./rules/route-gate.ts";
import { createTenantScopeRule } from "./rules/tenant-scope.ts";

const plugin = {
  meta: { name: "arch" },
  rules: {
    "no-hardcoded-colors": createNoHardcodedColorsRule(),
    "provider-lockin": createProviderLockinRule(),
    "package-boundary": createPackageBoundaryRule(),
    "tenant-scope": createTenantScopeRule(),
    "plugin-contract": createPluginContractRule(),
    "plugin-route-gate": createRouteGateRule(
      "routes",
      "plugin-route-gate",
      "createPluginFileRoute",
    ),
    "plugin-api-route-gate": createRouteGateRule(
      "api-routes",
      "plugin-api-route-gate",
      "createPluginApiRoute",
    ),
    "client-contract": createClientContractRule(),
    "driver-contract": createDriverContractRule(),
  },
};

export default plugin;
