import { describe, expect, it } from "vitest";
import { BOARDS, RUNS } from "./data";
import { readOutcomes } from "./outcome";

describe("cargo testの結果の図", () => {
  it("出力に書かれた数と同じだけ、テストの結果を読み取る", () => {
    for (const { output } of Object.values(RUNS)) {
      const tests = readOutcomes(output);
      const passed = tests.filter((test) => test.ok).length;
      expect(output).toMatch(
        new RegExp(`^running ${tests.length} tests?$`, "m"),
      );
      expect(output).toContain(
        `${passed} passed; ${tests.length - passed} failed`,
      );
    }
  });

  it("決まりを1つ壊すと、別々のテストが1つずつ失敗し、理由が出る", () => {
    const [unchanged, ...broken] = BOARDS;
    expect(unchanged.tests.every((test) => test.ok)).toBe(true);
    const failed = broken.map(({ tests }) => tests.filter((test) => !test.ok));
    expect(failed.map((tests) => tests.length)).toEqual(broken.map(() => 1));
    expect(new Set(failed.flat().map((test) => test.name)).size).toBe(
      broken.length,
    );
    for (const test of failed.flat()) expect(test.reason).toBeTruthy();
  });
});
