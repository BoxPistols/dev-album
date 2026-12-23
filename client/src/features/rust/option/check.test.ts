import { beforeAll, describe, expect, it } from "vitest";
import csvSource from "@tutorials/rust/step-07-option/src/csv.rs?raw";
import { loadMeisai } from "../core/load-meisai";
import { rustItem } from "../core/rust-source";
import { EXAMPLES, FIELDS, checkRow } from "./check";
import recorded from "./recorded.json";
import { TRIED } from "./runs";

describe("1行を順に調べる図", () => {
  beforeAll(loadMeisai);

  it("ページに載せたコードと、同じ値を読む", () => {
    const rust = recorded.runs.tried.output.split("\n");
    TRIED.forEach((cells, i) => {
      const { values, ok } = checkRow(cells);
      expect(ok, JSON.stringify(cells)).toBe(!values.includes(null));
      expect(ok ? `Some((${values.join(", ")}))` : "None").toBe(rust[i]);
    });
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
});
