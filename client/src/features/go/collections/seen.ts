/** 前回までに見た記事 */
export const SEEN = ["年末年始の営業時間"];
/** 今回読んだ記事 */
export const TITLES = [
  "焼きりんごのタルト",
  "冬のブレンド",
  "年末年始の営業時間",
];

export interface SeenState {
  seen: string[];
  fresh: string[];
}

export interface SeenStep extends SeenState {
  title: string;
  /** もうseenに入っていた記事 */
  known: boolean;
}

/** GoのpickNewと同じ手順で、記事を1つずつ調べる */
export function tracePickNew(
  titles: readonly string[],
  seen: readonly string[],
): SeenStep[] {
  let state: SeenState = { seen: [...seen], fresh: [] };
  return titles.map((title) => {
    const known = state.seen.includes(title);
    if (!known) {
      state = {
        seen: [...state.seen, title],
        fresh: [...state.fresh, title],
      };
    }
    return { ...state, title, known };
  });
}
