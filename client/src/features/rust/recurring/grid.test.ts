import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initSync } from "@tutorials/rust/meisai/docs/pkg/meisai.js";
import { analyze } from "../core/meisai";
import {
  MARKET,
  MONTHS,
  PAYMENTS,
  judge,
  paidMonths,
  toCsv,
  toggle,
} from "./grid";

const WASM = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/meisai/docs/pkg/meisai_bg.wasm",
);
const NONE = "-".repeat(MONTHS.length);

/** 6か月の、払った・払っていないのすべての組み合わせ */
const PATTERNS = Array.from({ length: 2 ** MONTHS.length }, (_, n) =>
  n
    .toString(2)
    .padStart(MONTHS.length, "0")
    .replace(/1/g, "o")
    .replace(/0/g, "-"),
);

describe("毎月続いているかを見る図", () => {
  beforeAll(() => {
    initSync({ module: readFileSync(WASM) });
  });

  it("どの組み合わせでも、理由の文とRustの判定が食い違わない", () => {
    for (const pattern of PATTERNS) {
      const paid = `${pattern} ${NONE}`;
      const seen = judge(paidMonths(paid, 0));
      const expected = seen?.long && seen.ongoing;
      expect(analyze(toCsv(paid)).recurring, pattern).toEqual(
        expected ? [{ ...PAYMENTS[0], months: seen.run }] : [],
      );
    }
  });

  it("金額が変わると、別の支払いとして見る", () => {
    const { recurring } = analyze(toCsv("ooo--- ---ooo"));
    expect(recurring).toEqual([{ ...PAYMENTS[1], months: 3 }]);
  });

  it("毎月違う額の店は、最後の月を11月に決めるだけで、結果に出ない", () => {
    const { months, recurring } = analyze(toCsv(`${NONE} ${NONE}`));
    expect(months.at(-1)).toEqual({
      name: "2026-11",
      yen: MARKET.yens.at(-1),
    });
    expect(recurring).toEqual([]);
  });

  it("押したマスだけが切り替わる", () => {
    expect(toggle("ooo--- ---ooo", 1, 0)).toBe("ooo--- o--ooo");
    expect(toggle("ooo--- ---ooo", 0, 2)).toBe("oo---- ---ooo");
  });
});
