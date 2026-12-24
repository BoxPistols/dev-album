import { expect, it } from "vitest";
import { START, layout, moveBlock, type BlockId, type Placed } from "./blocks";

const order = (ids: BlockId[]): Placed[] =>
  ids.map((id) => ({ id, shown: true }));

it("最初の並びでは、ボタンが最後にあって見えない", () => {
  const { scroll, total } = layout(START, 640);
  expect(total).toBe(1196);
  expect(scroll).toBe(556);
});

it("写真を残したまま、640pxの画面にボタンを入れる並びがある", () => {
  const { rows, scroll } = layout(
    order(["header", "photo", "name", "slots", "button", "intro"]),
    640,
  );
  expect(scroll).toBe(0);
  expect(rows.filter(({ inView }) => inView).map(({ id }) => id)).toEqual([
    "header",
    "photo",
    "name",
    "slots",
    "button",
  ]);
});

it("560pxの画面では、同じ並びのボタンが入らない", () => {
  const wide = order(["header", "photo", "name", "slots", "button"]);
  expect(layout(wide, 560).scroll).toBe(56);
  const narrow = order(["header", "name", "slots", "button", "photo"]);
  expect(layout(narrow, 560).scroll).toBe(0);
});

it("外した部品は場所を取らない。ボタンを外すと、着けない", () => {
  const without = START.map((p) =>
    p.id === "button" ? { ...p, shown: false } : p,
  );
  expect(layout(without, 640).scroll).toBeNull();
  expect(layout(without, 640).total).toBe(1132);
});

it("端の部品は、外へ動かない", () => {
  expect(moveBlock(START, 0, -1)).toBe(START);
  expect(moveBlock(START, START.length - 1, 1)).toBe(START);
  expect(moveBlock(START, 1, -1)[0].id).toBe("photo");
});
