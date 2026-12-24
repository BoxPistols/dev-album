import { expect, it } from "vitest";
import { countKinds, fourResults, sentence, type Words } from "./words";

const VAGUE: Words = { color: "vague", part: "vague", limit: "none" };
const EXACT: Words = { color: "token", part: "component", limit: "written" };
const BRAND = "#2563EB";
const kinds = (words: Words) => countKinds(fourResults(words, BRAND));

it("名前で決めた所だけが、4回ともそろう", () => {
  expect(kinds(VAGUE)).toEqual({ colors: 4, shapes: 4, extras: 2 });
  expect(kinds({ ...VAGUE, color: "token" })).toEqual({
    colors: 1,
    shapes: 4,
    extras: 2,
  });
  expect(kinds({ ...VAGUE, part: "component" }).shapes).toBe(1);
  expect(kinds(EXACT)).toEqual({ colors: 1, shapes: 1, extras: 0 });
});

it("トークンの色を変えると、トークンで頼んだ結果だけが追従する", () => {
  const colors = (words: Words) =>
    fourResults(words, "#047857").map(({ color }) => color);
  expect(new Set(colors(EXACT))).toEqual(new Set(["#047857"]));
  expect(colors(VAGUE)).not.toContain("#047857");
});

it("指示の文に、選んだ言葉が入る", () => {
  expect(sentence(VAGUE)).toBe(
    "予約ボタンみたいなのを置いて、青っぽくしてください。",
  );
  expect(sentence(EXACT)).toBe(
    "既存のButton（Primary、Medium）を置き、背景はcolor/actionを使ってください。新しい色や部品は作らないでください。",
  );
});
