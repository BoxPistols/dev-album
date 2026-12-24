import type { LabState, Mission } from "./types";

/** いま新しく達成したミッションの名前。一度付いた印は、書き換えても消さない */
export const newlyDone = (missions: readonly Mission[], achieved: ReadonlySet<string>, state: LabState): string[] =>
  missions.filter(({ id, done }) => !achieved.has(id) && done(state)).map(({ id }) => id);
