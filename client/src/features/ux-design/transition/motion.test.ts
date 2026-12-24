import { expect, it } from "vitest";
import { KINDS, motionOf, waitingSeconds } from "./motion";

it("戻るときは、進むときの逆をたどる", () => {
  for (const { value } of KINDS) {
    const go = motionOf(value, true);
    const back = motionOf(value, false);
    for (const layer of ["list", "detail", "photo"] as const) {
      expect(back[layer]).toEqual(go[layer] && [...go[layer]].reverse());
    }
  }
});

it("プッシュは2枚とも動き、ムーブインは新しい画面だけが動く", () => {
  expect(motionOf("push", true).list).not.toBeNull();
  expect(motionOf("moveIn", true).list).toBeNull();
  expect(motionOf("moveIn", true).detail).toEqual(
    motionOf("push", true).detail,
  );
});

it("写真をつなぐのは、スマートアニメートだけ", () => {
  const withPhoto = KINDS.filter(({ value }) => motionOf(value, true).photo);
  expect(withPhoto.map(({ value }) => value)).toEqual(["smart"]);
});

it("20往復で待つ秒数", () => {
  expect(waitingSeconds("push", 300)).toBe(12);
  expect(waitingSeconds("instant", 300)).toBe(0);
});
