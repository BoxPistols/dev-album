import { describe, expect, it } from "vitest";
import csvSource from "@tutorials/rust/step-06-struct/src/csv.rs?raw";
import { RUNS } from "./data";
import { FIELDS, LINES, readRow } from "./row";

describe("列を型に入れる図", () => {
  it("実物のread_rowと同じRowになる", () => {
    const rust = RUNS.debug.output.match(/Row \{.*/g);
    const shown = LINES.map((cells) => {
      const { year, month, shop, yen } = readRow(cells);
      return `Row { month: Month { year: ${year.to}, month: ${month.to} }, shop: ${shop.to}, yen: ${yen.to} }`;
    });
    expect(shown).toEqual(rust);
  });

  it("画面に出す型は、csv.rsの型と同じ", () => {
    for (const { place, type } of FIELDS) {
      expect(csvSource).toContain(`${place}: ${type},`);
    }
  });
});
