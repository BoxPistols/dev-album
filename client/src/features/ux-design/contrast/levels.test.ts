import { expect, it } from "vitest";
import { EXAMPLES, check } from "./levels";

const passes = (value: { text: string; background: string }) =>
  check(value).results.map(({ pass }) => pass);

it("例は、合格の数が違う組になっている", () => {
  const [gray, green, orange] = EXAMPLES.map(({ value }) => passes(value));
  // 並びは、通常AA・通常AAA・大きいAA・大きいAAA
  expect(gray).toEqual([false, false, false, false]);
  expect(green).toEqual([false, false, true, false]);
  expect(orange).toEqual([false, false, false, false]);
});

it("ちょうど基準の値は合格、わずかに下は不合格", () => {
  expect(passes({ text: "#767676", background: "#FFFFFF" })[0]).toBe(true);
  expect(passes({ text: "#777777", background: "#FFFFFF" })[0]).toBe(false);
});
