import { expect, it } from "vitest";
import { parseHex } from "../core/color";
import {
  OLD,
  PARTS,
  START,
  allRight,
  changeToken,
  fixOne,
  needsHand,
  replaceAll,
  stateOf,
} from "./parts";

const NEXT = "#047857";

it("一括置換は、書き方の違う2か所を残し、関係のない1か所まで変える", () => {
  const paint = replaceAll(START, NEXT);
  const states = Object.fromEntries(
    PARTS.map((part) => [part.id, stateOf(paint, part, NEXT)]),
  );
  expect(states).toEqual({
    button: "right",
    link: "right",
    tab: "left",
    badge: "left",
    chart: "spilled",
  });
  // 1か所ずつ直すボタンを出す部品と、うまくいかなかった部品が合う
  expect(PARTS.filter(needsHand).map(({ id }) => id)).toEqual([
    "tab",
    "badge",
    "chart",
  ]);
});

it("直書きは4回、トークンは1回で、全部が正しい色になる", () => {
  const direct = ["tab", "badge", "chart"].reduce(
    (paint, id) => fixOne(paint, id, NEXT),
    replaceAll(START, NEXT),
  );
  expect(allRight(direct, NEXT)).toBe(true);
  expect(direct.operations).toBe(4);

  const token = changeToken(NEXT);
  expect(allRight(token, NEXT)).toBe(true);
  expect(token.operations).toBe(1);
  expect(token.colors.chart).toBe(OLD);
});

it("rgb()で書いた色は、16進の色と同じ", () => {
  expect(parseHex(OLD)).toEqual([37, 99, 235]);
});
