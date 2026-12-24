import type { LabState, Mission } from "./types";

/** 前の画面が残っている間は、画面の中身を空にして渡す。新しいURLやコードと、前の画面の文字を組み合わせて、達成にしないため */
const viewOf = (state: LabState): LabState => (state.stale ? { ...state, text: "", html: "", title: "" } : state);

/** いま新しく達成したミッションの名前。一度付いた印は、書き換えても消さない */
export function newlyDone(missions: readonly Mission[], achieved: ReadonlySet<string>, state: LabState): string[] {
  const view = viewOf(state);
  return missions.filter(({ id, done }) => !achieved.has(id) && done(view)).map(({ id }) => id);
}
