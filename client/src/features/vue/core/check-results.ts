import { problemFrom, type Frame } from "./preview-state";
import type { CheckOutcome, CheckResult, Problem } from "./types";

/** 「App.vueの3行目: 」の形。場所が分からなければ空 */
export function placeOf({ file, line }: Problem): string {
  if (line) return `${file ?? "App.vue"}の${line}行目: `;
  return file ? `${file}: ` : "";
}

export const describeProblem = (problem: Problem) =>
  placeOf(problem) + problem.title;

/** 確かめる前に止まった項目に、日本語の理由を付ける */
export function readOutcome(
  frame: Pick<Frame, "app" | "files">,
  { name, ok, detail, error }: CheckOutcome,
): CheckResult {
  if (ok) return { name, ok };
  if (!error) return { name, ok, detail };
  return {
    name,
    ok,
    detail: describeProblem(problemFrom(frame, "runtime", error)),
  };
}

export interface Reason {
  /** どの項目か。全部の項目が同じ理由なら付けない */
  name?: string;
  detail: string;
}

/** 合わなかった理由を、同じものは1つにまとめて並べる */
export function reasonsOf(results: readonly CheckResult[]): Reason[] {
  const reasons: Reason[] = [];
  for (const { name, detail } of results) {
    if (!detail || reasons.some((reason) => reason.detail === detail)) continue;
    const shared = results.every((other) => other.detail === detail);
    reasons.push(shared ? { detail } : { name, detail });
  }
  return reasons;
}
