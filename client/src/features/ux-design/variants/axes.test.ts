import { expect, it } from "vitest";
import { axesOf, combinations, declared } from "./axes";

const count = (danger: boolean, icon: boolean) => {
  const axes = axesOf({ danger, icon });
  return [declared(axes), combinations(axes).length];
};

it("宣言は足し算、組み合わせは掛け算になる", () => {
  expect(count(false, false)).toEqual([9, 27]);
  // 選択肢を1つ足すと、宣言は1つ、組み合わせは9つ増える
  expect(count(true, false)).toEqual([10, 36]);
  // 2択の軸を足すと、組み合わせは2倍になる
  expect(count(false, true)).toEqual([11, 54]);
  expect(count(true, true)).toEqual([12, 72]);
});

it("同じ組み合わせが2つ無い", () => {
  const all = combinations(axesOf({ danger: true, icon: true }));
  expect(new Set(all.map((c) => JSON.stringify(c))).size).toBe(all.length);
});
