import type { Total } from "../core/meisai";

/** 明細の1行。src/csv.rsのRowにあたる */
export interface Row {
  month: string;
  shop: string;
  yen: number;
}

/** 図で読む明細。月の順に関係なく足せることを見せるため、11月を先に読む */
export const STATEMENTS: { file: string; rows: Row[] }[] = [
  {
    file: "11月.csv",
    rows: [
      { month: "2026-11", shop: "動画見放題", yen: 1290 },
      { month: "2026-11", shop: "スーパーみどり", yen: 5340 },
      { month: "2026-11", shop: "クラウド保存", yen: 250 },
    ],
  },
  {
    file: "10月.csv",
    rows: [
      { month: "2026-10", shop: "動画見放題", yen: 1290 },
      { month: "2026-10", shop: "スーパーみどり", yen: 4510 },
      { month: "2026-10", shop: "クラウド保存", yen: 250 },
    ],
  },
];

/** 1行を足したあとの様子 */
export interface TotalState {
  /** いまの行を足す箱の名前 */
  key: string;
  /** 足す前の額。箱がまだ無ければnull */
  before: number | null;
  after: number;
  /** 箱の中身。BTreeMapと同じく、名前の順に並べる */
  boxes: Total[];
}

const byName = (a: Total, b: Total) => (a.name < b.name ? -1 : 1);

/** src/summary.rsのtotal_byと同じ順に足し、1行ごとの箱の中身を返す */
export function traceTotals(
  rows: readonly Row[],
  keyOf: (row: Row) => string,
): TotalState[] {
  let boxes: Total[] = [];
  return rows.map((row) => {
    const key = keyOf(row);
    const before = boxes.find((box) => box.name === key)?.yen ?? null;
    const after = (before ?? 0) + row.yen;
    boxes = [
      ...boxes.filter((box) => box.name !== key),
      { name: key, yen: after },
    ].sort(byName);
    return { key, before, after, boxes };
  });
}

/** total_by_shopの並べ替え。金額の大きい順にする */
export const sortByYen = (totals: readonly Total[]): Total[] =>
  [...totals].sort((a, b) => b.yen - a.yen);
