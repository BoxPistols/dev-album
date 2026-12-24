import type { Scenario } from "../core/scenario";
import { BRANCH, CONFLICT } from "./branch";
import { COMMIT } from "./commit";
import { CONFIG } from "./config";
import { FIRST_REPO } from "./first-repo";
import { HISTORY, UNDO } from "./history";
import { HOME_TRIAL } from "./home";
import { PUSH_PULL } from "./push-pull";
import { REACT_MODIFY } from "./react-modify";

export const SCENARIOS = {
  home: HOME_TRIAL,
  config: CONFIG,
  "first-repo": FIRST_REPO,
  commit: COMMIT,
  "push-pull": PUSH_PULL,
  history: HISTORY,
  undo: UNDO,
  branch: BRANCH,
  conflict: CONFLICT,
  "react-modify": REACT_MODIFY,
} as const satisfies Record<string, Scenario>;

export type ScenarioId = keyof typeof SCENARIOS;
