import { describe, expect, it } from "vitest";
import { orderQuizOptions } from "./quiz-order";

describe("orderQuizOptions", () => {
  const options = ["あ", "い", "う", "え"];

  it("同じ問題はいつも同じ並びになり、選択肢は減らない", () => {
    const first = orderQuizOptions("問い", options);
    expect(orderQuizOptions("問い", options)).toEqual(first);
    expect([...first].sort()).toEqual([...options].sort());
    expect(options).toEqual(["あ", "い", "う", "え"]);
  });

  it("2番目に置いた正解が、どの位置にもおおむね均等に散る", () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 800; i++) counts[orderQuizOptions(`問い${i}`, options).indexOf("い")]++;
    for (const count of counts) {
      expect(count).toBeGreaterThan(140);
      expect(count).toBeLessThan(260);
    }
  });
});
