import { expect, it } from "vitest";
import { FIXES, applyFix, readCurve } from "./scenes";

const [shipping, , letter] = FIXES;
const CURVE = [1, -1, -2, 2, -1];

it("平均がふつうに近くても、いちばん低い場面が読み取れる", () => {
  expect(readCurve(CURVE)).toEqual({
    average: -0.2,
    lowest: -2,
    lowestPhases: ["購入"],
    steepest: 3,
    steepestAt: "利用→推奨",
  });
});

it("谷を直すと、次に低い場面が出てくる", () => {
  const { lowest, lowestPhases } = readCurve(applyFix(CURVE, shipping));
  expect(lowest).toBe(-1);
  expect(lowestPhases).toEqual(["検討", "推奨"]);
});

it("良い場面を伸ばしても、谷は変わらない", () => {
  const curve = [1, -1, -2, 1, -1];
  const after = readCurve(applyFix(curve, letter));
  expect(after.average).toBeGreaterThan(readCurve(curve).average);
  expect(after.lowest).toBe(-2);
});

it("上限を超えて上がらない。平らな曲線には、下がる場面が無い", () => {
  expect(applyFix([0, 0, 0, 2, 0], letter)[3]).toBe(2);
  expect(readCurve([0, 0, 0, 0, 0]).steepestAt).toBeNull();
});
