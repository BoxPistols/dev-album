/** 図に並べる月（2026年） */
export const MONTHS = [6, 7, 8, 9, 10, 11];

const SHOP = "動画見放題";
/** 図のマスに入る、いちばん大きい金額 */
export const MAX_YEN = 99_999;

export const formatYen = (value: number) =>
  `${value.toLocaleString("ja-JP")}円`;

/** 6月から払い始めた支払いの、金額の変わり方 */
export interface Change {
  before: number;
  after: number;
  /** 前の金額を払った月の数 */
  run: number;
  /** 前の金額とあとの金額の間に、払わなかった月の数 */
  gap: number;
}

export interface Span {
  /** 払った金額。払わなかった月はnull */
  yen: number | null;
  /** 同じ金額が続く月 */
  months: number[];
}

/** 6か月を、同じ金額が続く区間に分ける */
export const spansOf = ({ before, after, run, gap }: Change): Span[] =>
  [
    { yen: before, months: MONTHS.slice(0, run) },
    { yen: null, months: MONTHS.slice(run, run + gap) },
    { yen: after, months: MONTHS.slice(run + gap) },
  ].filter(({ months }) => months.length > 0);

/** 図の支払いを、アプリに渡す明細にする */
export const toCsv = (change: Change) =>
  [
    "日付,店名,金額",
    ...spansOf(change).flatMap(({ yen, months }) =>
      yen === null
        ? []
        : months.map((month) => `2026-${month}-03,${SHOP},${yen}`),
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
    text: "すぐ次の月から、あとの金額を払っている",
    check: ({ run, gap }) => ({
      ok: gap === 0,
      seen:
        gap === 0 ? `${MONTHS[run]}月から` : `${MONTHS[run]}月は払っていない`,
    }),
  },
  {
    text: "あとの金額のほうが高い",
    check: ({ before, after }) => ({
      ok: after > before,
      seen:
        after === before
          ? "同じ金額"
          : `${formatYen(Math.abs(after - before))}${after > before ? "高い" : "安い"}`,
    }),
  },
];

/** 入力した文字を金額にする。全角の数字と、カンマ・円も受け取る */
export function parseYen(text: string): number | null {
  const digits = text.normalize("NFKC").replace(/[,¥円\s]/g, "");
  const value = /^\d+$/.test(digits) ? Number(digits) : 0;
  return value >= 1 && value <= MAX_YEN ? value : null;
}
