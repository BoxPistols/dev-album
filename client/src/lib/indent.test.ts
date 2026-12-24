import { describe, expect, it } from "vitest";
import { indent } from "./indent";

describe("indent", () => {
  it("選んでいないときは、Tabでカーソルの場所に空白を2つ足す", () => {
    expect(indent({ code: "ab", start: 1, end: 1 }, false)).toEqual({
      code: "a  b",
      start: 3,
      end: 3,
    });
  });

  it("Shift+Tabは、行頭の空白を2つ減らす。減らせないときはnull", () => {
    expect(indent({ code: "a\n  b", start: 5, end: 5 }, true)).toEqual({
      code: "a\nb",
      start: 3,
      end: 3,
    });
    expect(indent({ code: "a\n  b", start: 3, end: 3 }, true)).toEqual({
      code: "a\nb",
      start: 2,
      end: 2,
    });
    expect(indent({ code: "b", start: 1, end: 1 }, true)).toBeNull();
  });

  it("行の中の文字を選んでTabを押しても、文字は消えずに行が動く", () => {
    expect(indent({ code: "const a = 1", start: 6, end: 7 }, false)).toEqual({
      code: "  const a = 1",
      start: 8,
      end: 9,
    });
  });

  it("何行かを選ぶと、かかっている行がすべて動く。空の行には空白を足さない", () => {
    const code = "if (a) {\nb\n\nc\n}";
    const moved = indent({ code, start: 9, end: 14 }, false);
    expect(moved).toEqual({
      code: "if (a) {\n  b\n\n  c\n}",
      start: 9,
      end: 18,
    });
    expect(indent(moved!, true)).toEqual({ code, start: 9, end: 14 });
  });

  it("次の行の先頭まで選んだときは、その行を動かさない", () => {
    expect(indent({ code: "a\nb", start: 0, end: 2 }, false)).toEqual({
      code: "  a\nb",
      start: 0,
      end: 4,
    });
  });

  it("字下げの深さが違う行を減らしても、選ぶ範囲が行の外へ出ない", () => {
    expect(indent({ code: "  a\nb\n    c", start: 1, end: 11 }, true)).toEqual({
      code: "a\nb\n  c",
      start: 0,
      end: 7,
    });
  });
});
