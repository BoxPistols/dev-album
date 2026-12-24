import type { ReactSample } from "../types";
import * as api from "./api";
import { KEEP_OLD_NAME, LIFT_STATE } from "./architecture";
import { BUTTON_API, TOKENS_SPREAD } from "./design-system";
import * as portfolio from "./portfolio";
import * as routing from "./routing";

/** テストが、すべての見本を動かして確かめるための一覧 */
export const SAMPLES: readonly ReactSample[] = [
  ...[routing, api, portfolio].flatMap((group): ReactSample[] => Object.values(group)),
  TOKENS_SPREAD,
  BUTTON_API,
  LIFT_STATE,
  KEEP_OLD_NAME,
];
