---
url: /physal/how-to/extend-arch-lint.md
---
# Extend arch-lint for your repo

Goal: keep physal's generic boundary rules and add consumer-specific
ones (e.g. "no clinical imports", "apps may import plugins/\*").

## Prerequisites

* `@physal/framework/arch-lint` installed (lands with the arch-lint package;
  until then the rule set lives in this repo's gate scripts)

## Steps

1. Import the physal preset in your lint config:

   ```ts
   import { arch } from "@physal/framework/arch-lint";

   export default arch.physal({
     // consumer overrides, e.g. the composition-root carve-out
     allow: ["apps/web/**"],
   });
   ```

2. Add repo-local rules through the same config — physal ships the
   generic floor (port/adapter boundaries, no provider literals in
   domain code, no foreign-org imports); your repo adds its own
   domain rules on top.

3. Run your check command — violations fail the same way physal's
   own gate fails.

## Verification

Introduce a deliberate violation (e.g. a port importing an adapter)
and confirm lint fails; remove it and confirm green.

## Deeper

* [Boundaries](/explanation/boundaries)
