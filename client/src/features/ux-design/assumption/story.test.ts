import { expect, it } from "vitest";
import { OPTIONS, compare } from "./story";

it("いちばん良い案は1つだけ", () => {
  const best = Math.max(...OPTIONS.map(({ received }) => received));
  expect(OPTIONS.filter(({ received }) => received === best)).toHaveLength(1);
});

it("前と後の差を、向きのとおりに書く", () => {
  expect(compare("notice", "station")).toContain("6人多く");
  expect(compare("station", "notice")).toContain("前の案の方が、6人");
  expect(compare("notice", "point")).toContain("同じ");
  expect(compare("station", "station")).toContain("前と同じ案");
});
