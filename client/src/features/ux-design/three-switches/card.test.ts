import { expect, it } from "vitest";
import { ALL_OFF, measure } from "./card";

it("切ると差が無く、入れると差が付く", () => {
  const off = measure(ALL_OFF);
  expect(off.space).toBe(1);
  expect(off.size).toBe(1);
  expect(off.title).toBe(off.text);

  const on = measure({ space: true, size: true, color: true });
  expect(on.space).toBe(6);
  expect(on.size).toBeGreaterThan(1.5);
  expect(on.title / on.text).toBeGreaterThan(2);
});

it.each([true, false])("どの状態でも、文字はAAを満たす（色: %s）", (color) => {
  const { title, text, button } = measure({ ...ALL_OFF, color });
  for (const ratio of [title, text, button]) {
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  }
});
