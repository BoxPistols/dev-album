import { expect, it } from "vitest";
import {
  CARDS,
  OTHERS,
  isComplete,
  isSplit,
  nextCard,
  renameBox,
} from "./cards";

it("どのカードも、5人分の行き先がある", () => {
  for (const counts of Object.values(OTHERS)) {
    expect(counts.reduce((a, b) => a + b, 0)).toBe(5);
  }
});

it("行き先が割れるのは3枚", () => {
  expect(CARDS.filter(({ id }) => isSplit(id)).map(({ id }) => id)).toEqual([
    "stroller",
    "map",
    "pass",
  ]);
});

it("次のカードと、全部入れたかが分かる", () => {
  expect(nextCard({})).toBe("hours");
  expect(nextCard({ hours: 0, parking: 1 })).toBe("price");
  const all = Object.fromEntries(CARDS.map(({ id }) => [id, 0 as const]));
  expect(nextCard(all)).toBeNull();
  expect(isComplete(all)).toBe(true);
  expect(isComplete({ hours: 0 })).toBe(false);
});

it("選んだ箱の名前だけが変わる", () => {
  expect(renameBox(["a", "b", "c"], 1, "x")).toEqual(["a", "x", "c"]);
});
