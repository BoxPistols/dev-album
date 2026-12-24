import { expect, it } from "vitest";
import { RATIOS, readScale, sizesOf } from "./scale";

it("1段ごとに、同じ倍率を掛ける", () => {
  const sizes = sizesOf(16, 1.25);
  expect(sizes.body).toBe(16);
  expect(sizes.subheading).toBe(20);
  expect(sizes.heading).toBe(25);
  expect(sizes.title).toBe(31.25);
  expect(sizes.caption).toBe(12.8);
});

it("本文が16pxのとき、両立できる倍率は1.333だけ", () => {
  // ミッション「大見出しが本文の2倍以上で、1行に8文字以上」の答え
  const both = RATIOS.filter((ratio) => {
    const { titleRatio, titleChars } = readScale(16, ratio);
    return titleRatio >= 2 && titleChars >= 8;
  });
  expect(both).toEqual([1.333]);
});
