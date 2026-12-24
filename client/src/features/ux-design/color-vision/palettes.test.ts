import { expect, it } from "vitest";
import { CLEAR, PALETTES, look, smallestDifference } from "./palettes";

const [redGreen, blueYellow, byLightness] = PALETTES.map(({ value }) => value);

it("緑・黄・赤は、2型の近似で空きありと満席がほぼ同じ色になる", () => {
  expect(look(redGreen, "normal").closest.difference).toBeGreaterThan(CLEAR);
  const { names, difference } = look(redGreen, "deutan").closest;
  expect(names).toEqual(["空きあり", "満席"]);
  expect(difference).toBeLessThan(0.02);
});

it("青・黄・赤茶は、明るさだけにすると近い2色が残る", () => {
  for (const vision of ["normal", "protan", "deutan", "tritan"] as const) {
    expect(look(blueYellow, vision).closest.difference).toBeGreaterThan(CLEAR);
  }
  expect(look(blueYellow, "luminance").closest.difference).toBeLessThan(0.02);
});

it("明るさに差を付けた配色だけが、どの見え方でも目安を超える", () => {
  expect(smallestDifference(redGreen)).toBeLessThan(CLEAR);
  expect(smallestDifference(blueYellow)).toBeLessThan(CLEAR);
  expect(smallestDifference(byLightness)).toBeGreaterThan(CLEAR);
});
