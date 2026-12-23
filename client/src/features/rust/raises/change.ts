import { formatYen } from "../core/meisai";

/** 図に並べる月（2026年） */
export const MONTHS = [6, 7, 8, 9, 10, 11];

const SHOP = "動画見放題";
/** 前の金額 */
export const BEFORE = 990;
/** 同じ店での、ほかの買い物の金額 */
const OTHER = 480;

/** 前の金額が終わった次の月に払うもの */
export type NextMonth = "after" | "none" | "both";

/** 6月から払い始めた支払いの、金額の変わり方 */
export interface Change {
  /** 新しい金額 */
  after: number;
  /** 前の金額を払った月の数 */
  run: number;
  /** 次の月に、新しい金額だけを払う・払わない・ほかの買い物もする */
  next: NextMonth;
}

export interface Span {
  /** その月に払った金額。払わなかった月は空 */
  yens: number[];
  /** 同じ払い方が続く月 */
  months: number[];
}

/** 6か月を、同じ払い方が続く区間に分ける */
export function spansOf({ after, run, next }: Change): Span[] {
  const rest = next === "after" ? run : run + 1;
  const nextYens = next === "none" ? [] : [after, OTHER];
  return [
    { yens: [BEFORE], months: MONTHS.slice(0, run) },
    { yens: nextYens, months: MONTHS.slice(run, rest) },
    { yens: [after], months: MONTHS.slice(rest) },
  ].filter(({ months }) => months.length > 0);
}

/** 図の支払いを、アプリに渡す明細にする */
export const toCsv = (change: Change) =>
  [
    "日付,店名,金額",
    ...spansOf(change).flatMap(({ yens, months }) =>
      months.flatMap((month) =>
        yens.map((yen) => `2026-${month}-03,${SHOP},${yen}`),
      ),
    ),
  ].join("\n");

export interface Rule {
  text: string;
  /** 決まりに合うかと、そう言える理由 */
  check: (change: Change) => { ok: boolean; seen: string };
}

/** 値上げとみなす決まり。src/summary.rsのfind_raisesと同じ */
export const RULES: Rule[] = [
  {
    text: "前の金額を、3か月以上続けて払った",
    check: ({ run }) => ({
      ok: run >= 3,
      seen:
        run === 1
          ? `${MONTHS[0]}月だけ`
          : `${MONTHS[0]}月から${MONTHS[run - 1]}月の${run}か月`,
    }),
  },
  {
    text: "すぐ次の月に、新しい金額を1つだけ払った",
    check: ({ after, run, next }) => {
      const month = `${MONTHS[run]}月`;
      const yen = formatYen(after);
      if (next === "none") return { ok: false, seen: `${month}は払っていない` };
      if (next === "both")
        return { ok: false, seen: `${month}は${yen}と${formatYen(OTHER)}` };
      return after === BEFORE
        ? { ok: false, seen: `${month}も${yen}のまま` }
        : { ok: true, seen: `${month}は${yen}だけ` };
    },
  },
  {
    text: "新しい金額のほうが高い",
    check: ({ after }) => ({
      ok: after > BEFORE,
      seen:
        after === BEFORE
          ? "同じ金額"
          : `${formatYen(Math.abs(after - BEFORE))}${after > BEFORE ? "高い" : "安い"}`,
    }),
  },
];
