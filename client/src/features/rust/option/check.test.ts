import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initSync } from "@tutorials/rust/meisai/docs/pkg/meisai.js";
import finished from "@tutorials/rust/meisai/src/csv.rs?raw";
import csvSource from "@tutorials/rust/step-07-option/src/csv.rs?raw";
import { rustItem } from "../core/rust-source";
import { EXAMPLES, FIELDS, checkRow, type Cells } from "./check";

const WASM = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/meisai/docs/pkg/meisai_bg.wasm",
);

describe("1行を順に調べる図", () => {
  beforeAll(() => {
    initSync({ module: readFileSync(WASM) });
  });

  it("図で動かす完成形と、ページに載せるコードで、値の読み方が同じ", () => {
    for (const start of [
      "pub fn new",
      "fn read_month",
      "fn read_yen",
      "fn split_line",
    ]) {
      expect(rustItem(csvSource, start)).toBe(rustItem(finished, start));
    }
  });

  it("欄の並びは、read_rowが調べる順番と同じ", () => {
    const code = rustItem(csvSource, "fn read_row");
    const calls = { shop: "is_empty()", date: "read_month(", yen: "read_yen(" };
    const order = FIELDS.map(({ field }) => code.indexOf(calls[field]));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order).not.toContain(-1);
  });

  it("例ごとの、欄の値", () => {
    const shown = EXAMPLES.map(({ label, value }) => [
      label,
      ...checkRow(value).values,
    ]);
    expect(shown).toEqual([
      [
        "カンマ入りの金額",
        '"スーパーみどり"',
        "Month { year: 2026, month: 6 }",
        "4280",
      ],
      ["合計の行", null, null, "107250"],
      ["13月の日付", '"動画見放題"', null, "1290"],
      ["返金", '"家電のひかり"', "Month { year: 2026, month: 9 }", "-18400"],
    ]);
  });

  it("3つの欄がすべてSomeのときだけ、行を読める", () => {
    const dates = ["2026/9/1", "2026年10月5日", "2026-13-01", "20261005", ""];
    const shops = ["本, 雑誌のあおぞら", '"', "  "];
    const yens = ["¥1,280", "1280円", "-300", "無料", "1.5", "9".repeat(30)];
    const rows = dates.flatMap((date) =>
      shops.flatMap((shop) => yens.map((yen): Cells => ({ date, shop, yen }))),
    );
    const oks = rows.map((cells) => {
      const { values, ok } = checkRow(cells);
      expect(ok).toBe(!values.includes(null));
      return ok;
    });
    // 2つの日付×1つの店名×3つの金額
    expect(oks.filter(Boolean)).toHaveLength(6);
  });
});
