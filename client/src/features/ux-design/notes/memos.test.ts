import { expect, it } from "vitest";
import { CLAIMS, MEMOS, supports } from "./memos";

it("解釈の支えは、すべて事実のメモから選ばれている", () => {
  for (const { basis } of CLAIMS) {
    for (const id of basis) {
      expect(MEMOS.find((memo) => memo.id === id)?.kind).toBe("fact");
    }
  }
});

it("足りない事実と、関係のない事実を数える", () => {
  const [unsure] = CLAIMS;
  expect(supports(unsure, new Set(["said", "stop"]))).toEqual({
    missing: 2,
    unrelated: 1,
  });
  expect(supports(unsure, new Set(unsure.basis))).toEqual({
    missing: 0,
    unrelated: 0,
  });
});
