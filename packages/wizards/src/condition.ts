/**
 * Wizard step conditions — the shared condition DSL now lives in
 * `@physal/dsl` (./condition.ts there). This module is a compatibility
 * re-export so `@physal/wizards/condition` and the package index keep
 * their historical surface: `WizardCondition` (the pre-extraction name
 * for `Condition`), `resolveAnswerPath` (the pre-extraction name for
 * `getPath`) and the rest unchanged.
 */
export {
  assertCondition,
  evaluateCondition,
  jsonEquals,
  MAX_CONDITION_DEPTH,
} from "../../dsl/src/index.ts";
export type { Condition, ConditionOp } from "../../dsl/src/index.ts";
export type { Condition as WizardCondition } from "../../dsl/src/index.ts";
export { getPath as resolveAnswerPath } from "../../dsl/src/index.ts";
