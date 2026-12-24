import { expect, it } from "vitest";
import { foundRate, peopleFor } from "./model";

it("本文のグラフと同じ値になる", () => {
  const percent = [1, 2, 3, 4, 5].map((n) =>
    Math.round(foundRate(n, 0.31) * 100),
  );
  expect(percent).toEqual([31, 52, 67, 77, 84]);
});

it("出会う割合が10%だと、5人では半分に届かない", () => {
  expect(Math.round(foundRate(5, 0.1) * 100)).toBe(41);
  expect(peopleFor(0.8, 0.1)).toBe(16);
  expect(peopleFor(0.8, 0.31)).toBe(5);
});
