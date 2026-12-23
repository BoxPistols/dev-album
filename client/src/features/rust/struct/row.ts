import sample from "@tutorials/rust/step-06-struct/sample.csv?raw";
import { traceSplit } from "../split/trace";

/** 見出しを除いた明細の行を、split_lineで分けた列 */
export const LINES = sample
  .trim()
  .split("\n")
  .slice(1)
  .map((line) => traceSplit(line).at(-1)?.cells ?? []);

/** Rowの中の場所。yearとmonthは、Monthの中にある */
export type Place = "year" | "month" | "shop" | "yen";

/** Rowの中の場所と型。reasonは、その型にした理由 */
export const FIELDS: { place: Place; type: string; reason: string }[] = [
  {
    place: "year",
    type: "u16",
    reason:
      "0〜65535の整数が入る型。西暦には、255までしか入らないu8では足りない。",
  },
  {
    place: "month",
    type: "u8",
    reason:
      "0〜255の整数が入る型。月は12までなので、いちばん小さい型で足りる。",
  },
  {
    place: "shop",
    type: "String",
    reason:
      "文字列の持ち主になる型。分けた列が片付いたあとも、店名はRowの中に残る。",
  },
  {
    place: "yen",
    type: "i64",
    reason:
      "負の数も入る整数の型。返金は、マイナスの金額で明細に載ることがある。",
  },
];

export const DAY_NOTE = "集計は月ごとなので、日は使わない";

export interface Link {
  /** 分けた文字列 */
  from: string;
  /** Rowに入る値。文字列は"で囲む */
  to: string;
}

/** src/csv.rsのread_rowと同じように、分けた列から値を取り出す */
export function readRow([date, shop, yen]: string[]): Record<Place, Link> {
  const [year, month] = date.split("/");
  const number = (from: string) => ({ from, to: String(Number(from)) });
  return {
    year: number(year),
    month: number(month),
    shop: { from: shop, to: JSON.stringify(shop) },
    yen: number(yen),
  };
}
