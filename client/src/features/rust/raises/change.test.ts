import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initSync } from "@tutorials/rust/meisai/docs/pkg/meisai.js";
import { analyze } from "../core/meisai";
import { RULES, parseYen, spansOf, toCsv, type Change } from "./change";

const WASM = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/meisai/docs/pkg/meisai_bg.wasm",
);

const CHANGE: Change = { before: 990, after: 1290, run: 3, gap: 0 };

/** 図で選べる組み合わせ。金額は、上がる・同じ・下がるの3通り */
const CHANGES: Change[] = [1, 2, 3, 4].flatMap((run) =>
  [0, 1].flatMap((gap) =>
    [1290, 990, 790].map((after) => ({ before: 990, after, run, gap })),
  ),
);

describe("値上げの決まりを試す図", () => {
  beforeAll(() => {
    initSync({ module: readFileSync(WASM) });
  });

  it("どの組み合わせでも、3つの決まりとRustの判定が食い違わない", () => {
    for (const change of CHANGES) {
      const rules = RULES.map(({ check }) => check(change).ok);
      const { raises } = analyze(toCsv(change));
      expect(raises.length === 1, JSON.stringify(change)).toBe(
        rules.every(Boolean),
      );
    }
  });

  it("値上げした月と金額を、Rustが見つける", () => {
    expect(analyze(toCsv(CHANGE)).raises).toEqual([
      { shop: "動画見放題", before: 990, after: 1290, since: "2026-09" },
    ]);
  });

  it("新しい金額が3か月続く前でも、値上げは見つかる", () => {
    const { raises, recurring } = analyze(toCsv({ ...CHANGE, run: 4 }));
    expect(raises).toHaveLength(1);
    expect(recurring).toEqual([]);
  });

  it("払わなかった月を、区間として残す", () => {
    expect(spansOf({ ...CHANGE, gap: 1 })).toEqual([
      { yen: 990, months: [6, 7, 8] },
      { yen: null, months: [9] },
      { yen: 1290, months: [10, 11] },
    ]);
  });

  it("金額は、全角の数字やカンマ付きでも読む", () => {
    expect(["1290", "１２９０", "1,290円"].map(parseYen)).toEqual([
      1290, 1290, 1290,
    ]);
    expect(["", "0", "-5", "100000", "abc"].map(parseYen)).toEqual([
      null,
      null,
      null,
      null,
      null,
    ]);
  });
});
