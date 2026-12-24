import type { PreviewState } from "./preview-state";
import type { Mission, MissionState, VueFile } from "./types";

export const codeOf = (files: readonly VueFile[]): Record<string, string> =>
  Object.fromEntries(files.map(({ name, code }) => [name, code]));

/** ミッションの判定に渡す状態を、プレビューの様子から組み立てる */
export function missionStateOf(
  preview: PreviewState,
  files: readonly VueFile[],
  initial: readonly VueFile[],
  seenProblems: readonly string[],
): MissionState {
  return {
    ...preview.snapshot,
    first: preview.first,
    code: codeOf(files),
    edited: files.some(({ code }, i) => code !== initial[i]?.code),
    logs: preview.logs.map(({ text }) => text),
    path: preview.route?.path ?? "",
    canForward: preview.route?.canForward ?? false,
    seenProblems,
    healthy:
      preview.shown !== null &&
      preview.pending === null &&
      !preview.stale &&
      preview.problems.length === 0,
  };
}

/** 新しく達成したミッションのid */
export function newlyDone(
  missions: readonly Mission[],
  achieved: ReadonlySet<string>,
  state: MissionState,
): string[] {
  return missions
    .filter(({ id, done }) => !achieved.has(id) && done(state))
    .map(({ id }) => id);
}
