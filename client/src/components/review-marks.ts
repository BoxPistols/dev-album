import { BLANK } from "@/lib/challenge-check";
import { strayBlanks, type Grade, type Trouble } from "@/lib/challenge-grade";
import { findSpots, placeSpots, spotProgress } from "@/lib/challenge-spots";
import { isOpen, markOf, type LineMark } from "./editor-marks";

/** 書き忘れやすい物。タグの無いコードでは、タグを挙げない */
export const easyToMiss = (code: string) =>
  `括弧・引用符・カンマ${/<\/?[A-Za-z>]/.test(code) ? "・タグ" : ""}`;

/** 誤りのある所の、状態と説明。説明が無ければ、状態の説明をそのまま使う */
const TROUBLES: Record<
  Trouble["kind"],
  { state: LineMark["state"]; label?: (text: string) => string }
> = {
  blank: { state: "todo", label: () => "空欄（___）が残っています" },
  faulty: {
    state: "wrong",
    label: (text) => `この行の、${easyToMiss(text)}を見直してください`,
  },
  // 読むのが止まった行。原因は、その上の行にあることも多い
  stopped: {
    state: "wrong",
    label: () =>
      "ここで読めなくなっています。この行か、その上の行を見直してください",
  },
  gone: { state: "gone" },
};

/** 書き換える行のほかに残っている空欄など、書き換える行に無い所の印 */
export function troubleMark({ kind, start, end, text }: Trouble): LineMark {
  return {
    start,
    end,
    state: TROUBLES[kind].state,
    parts:
      kind === "blank"
        ? Array.from(text.matchAll(BLANK), ({ 0: blank, index }) => [
            index,
            index + blank.length,
          ])
        : [],
    code: text.trim(),
  };
}

/**
 * 空欄のあった行と、書き足して残っている空欄の印。上の行から並べる。
 * 行ごとには採点しない枠（VueとNext.js）で使う。合っているかは、動かした結果で確かめる
 */
export function progressMarks(
  initialCode: string,
  answer: string,
  code: string,
  passed = false,
): LineMark[] {
  const placed = placeSpots(findSpots(initialCode, answer), initialCode, code);
  return [
    ...placed.map((spot) =>
      markOf(
        spot,
        passed ? "ok" : spotProgress(spot, initialCode),
        initialCode,
      ),
    ),
    ...strayBlanks(placed, initialCode, code).map(troubleMark),
  ].sort((a, b) => a.start - b.start);
}

interface Review {
  /** 書き換える行の印。見出しのボタンに並べる */
  spots: LineMark[];
  /** エディタに付ける印。書き換える行のほかに、誤りのある行が入ることがある */
  editor: LineMark[];
  /** 採点のあとに見せる、済んでいない行。上の行から並べる */
  unfinished: { mark: LineMark; label?: string }[];
}

/** 採点の結果から、どの行に印を付け、どの行を一覧に出すかを決める */
export function reviewMarks(
  marks: readonly LineMark[],
  grade: Pick<Grade, "result" | "troubles"> | null,
): Review {
  const status = grade?.result.status;
  // 元のコードがほとんど無いときは、行ごとに案内しても役に立たない
  if (!grade || status === "correct" || status === "short")
    return { spots: [...marks], editor: [...marks], unfinished: [] };

  const found = grade.troubles.map((trouble) => {
    const { kind, start, end, text } = trouble;
    const own = marks.find(
      (mark) => mark.start === start && mark.end > start === end > start,
    );
    const above = marks.some(
      (mark) => isOpen(mark) && mark.start < start && mark.end <= start,
    );
    const { state, label } = TROUBLES[kind];
    return {
      own,
      mark: own ? { ...own, state } : troubleMark(trouble),
      label: label?.(text),
      // 上に見直す行があれば、原因はそちらかもしれないので、止まった行には印を付けない
      quiet: kind === "stopped" && above,
    };
  });
  const loud = found.filter(({ quiet }) => !quiet);
  const spots = marks.map(
    (mark) => loud.find(({ own }) => own === mark)?.mark ?? mark,
  );
  const rest = marks.filter(
    (mark) => isOpen(mark) && !found.some(({ own }) => own === mark),
  );
  return {
    spots,
    editor: [...loud.flatMap(({ own, mark }) => (own ? [] : [mark])), ...spots],
    unfinished: [
      ...rest.map((mark): Review["unfinished"][number] => ({ mark })),
      ...found.map(({ own, mark, label, quiet }) => ({
        mark: quiet && own ? own : mark,
        label,
      })),
    ].sort((a, b) => a.mark.start - b.mark.start),
  };
}
