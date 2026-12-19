// 演習の一覧。ページはidで演習を引き、Workerも同じ一覧から世界を作る。

import type { Scenario } from "../engine/types";
import { csrf } from "./csrf";
import { idor } from "./idor";
import { jwt } from "./jwt";
import { osCommand } from "./osCommand";
import { pathTraversal } from "./pathTraversal";
import { sessionFixation } from "./sessionFixation";
import { sqlLogin, sqlUnion } from "./sqlInjection";
import { ssrf } from "./ssrf";
import { xssReflected, xssStored } from "./xss";

export const SCENARIOS: Scenario[] = [
  sqlLogin,
  sqlUnion,
  xssStored,
  xssReflected,
  osCommand,
  idor,
  pathTraversal,
  csrf,
  ssrf,
  sessionFixation,
  jwt,
];

export function getScenario(id: string): Scenario {
  const scenario = SCENARIOS.find((s) => s.id === id);
  if (!scenario) throw new Error(`演習が見つかりません: ${id}`);
  return scenario;
}
