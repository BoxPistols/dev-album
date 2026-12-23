/** 図に並べる月（2026年） */
export const MONTHS = [6, 7, 8, 9, 10, 11];

/** 払った月を切り替えられる支払い。同じ店の、値上げの前と後の金額 */
export const PAYMENTS = [
  { shop: "動画見放題", yen: 990 },
  { shop: "動画見放題", yen: 1290 },
];

/** 毎月、違う額を払う店。11月にもあるので、明細の最後の月はいつも11月になる */
export const MARKET = {
  shop: "スーパーみどり",
  yens: [4280, 5120, 3960, 4730, 4510, 5340],
};

/** 払った月。PAYMENTSの順に、6月から11月までを並べる（oが払った月） */
export type Paid = string;

/** at番目の支払いについて、月ごとに払ったかどうか */
export const paidMonths = (paid: Paid, at: number): boolean[] =>
  [...paid.split(" ")[at]].map((mark) => mark === "o");

/** at番目の支払いの、month番目の月を切り替える */
export function toggle(paid: Paid, at: number, month: number): Paid {
  const marks = [...paid];
  const i = at * (MONTHS.length + 1) + month;
  marks[i] = marks[i] === "o" ? "-" : "o";
  return marks.join("");
}

/** 図の支払いを、アプリに渡す明細にする */
export function toCsv(paid: Paid): string {
  const rows = MONTHS.flatMap((month, i) =>
    [
      ...PAYMENTS.filter((_, at) => paidMonths(paid, at)[i]),
      { shop: MARKET.shop, yen: MARKET.yens[i] },
    ].map(({ shop, yen }) => `2026-${month}-03,${shop},${yen}`),
  );
  return ["日付,店名,金額", ...rows].join("\n");
}

export interface Judgement {
  /** 最後に払った月の番目 */
  last: number;
  /** lastからさかのぼって、間を空けずに続く月の数 */
  run: number;
  /** 3か月以上続いている */
  long: boolean;
  /** 明細の最後の月か、その前の月に払っている */
  ongoing: boolean;
}

/** src/summary.rsのfind_recurringと同じ決まりで見る。1度も払っていなければnull */
export function judge(paid: readonly boolean[]): Judgement | null {
  const last = paid.lastIndexOf(true);
  if (last < 0) return null;
  const run = last - paid.lastIndexOf(false, last);
  return { last, run, long: run >= 3, ongoing: last >= paid.length - 2 };
}
