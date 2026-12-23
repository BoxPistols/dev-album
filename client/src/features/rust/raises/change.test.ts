import { beforeAll, describe, expect, it } from "vitest";
import { loadMeisai } from "../core/load-meisai";
import { analyze } from "../core/meisai";
import { BEFORE, RULES, spansOf, toCsv, type Change } from "./change";

const CHANGE: Change = { after: 1290, run: 3, next: "after" };

/** 図で選べる組み合わせ */
const CHANGES: Change[] = [1, 2, 3, 4].flatMap((run) =>
  (["after", "none", "both"] as const).flatMap((next) =>
    [1290, 991, BEFORE, 790].map((after) => ({ after, run, next })),
  ),
);

describe("値上げの決まりを試す図", () => {
  beforeAll(loadMeisai);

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
      { shop: "動画見放題", before: BEFORE, after: 1290, since: "2026-09" },
    ]);
  });

  it("新しい金額が3か月続く前でも、値上げは見つかる", () => {
    const { raises, recurring } = analyze(toCsv({ ...CHANGE, run: 4 }));
    expect(raises).toHaveLength(1);
    expect(recurring).toEqual([]);
  });

  it("払わなかった月と、ほかの買い物もした月を、区間に分ける", () => {
    const next = (change: Partial<Change>) =>
      spansOf({ ...CHANGE, ...change }).map(({ yens, months }) => [
        ...yens,
        `${months.length}か月`,
      ]);
    expect(next({})).toEqual([
      [990, "3か月"],
      [1290, "3か月"],
    ]);
    expect(next({ next: "none" })).toEqual([
      [990, "3か月"],
      ["1か月"],
      [1290, "2か月"],
    ]);
    expect(next({ next: "both" })).toEqual([
      [990, "3か月"],
      [1290, 480, "1か月"],
      [1290, "2か月"],
    ]);
  });
});
