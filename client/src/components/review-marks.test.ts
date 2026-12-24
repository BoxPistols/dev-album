import { describe, expect, it } from "vitest";
import type { Trouble } from "@/lib/challenge-grade";
import type { LineMark } from "./editor-marks";
import { easyToMiss, reviewMarks } from "./review-marks";

const mark = (
  start: number,
  state: LineMark["state"],
  end = start + 1,
): LineMark => ({ start, end, state, parts: [], code: `row${start + 1}` });
const trouble = (
  kind: Trouble["kind"],
  start: number,
  end = start + 1,
): Trouble => ({ kind, start, end, text: `row${start + 1}` });
const syntax = { status: "syntax", message: "" } as const;
const show = (review: ReturnType<typeof reviewMarks>) => ({
  editor: review.editor.map(({ start, state }) => `${start + 1}:${state}`),
  unfinished: review.unfinished.map(
    ({ mark: { start, state }, label = "" }) =>
      `${start + 1}:${state}${label && `（${label.slice(0, 6)}）`}`,
  ),
});

describe("reviewMarks: 印を付ける行と、一覧に出す行", () => {
  it("誤りのある行が書き換える行なら、その行の印を替える", () => {
    const marks = [mark(1, "edited"), mark(4, "wrong")];
    expect(
      show(
        reviewMarks(marks, {
          result: syntax,
          troubles: [trouble("faulty", 4)],
        }),
      ),
    ).toEqual({
      editor: ["2:edited", "5:wrong"],
      unfinished: ["5:wrong（この行の、括）"],
    });
  });

  it("読むのが止まった行より上に、済んでいない行があれば、止まった行には印を付けない", () => {
    const troubles = [trouble("stopped", 6)];
    expect(
      show(reviewMarks([mark(1, "todo")], { result: syntax, troubles })),
    ).toEqual({
      editor: ["2:todo"],
      unfinished: ["2:todo", "7:wrong（ここで読めな）"],
    });
    expect(
      show(reviewMarks([mark(1, "edited")], { result: syntax, troubles })),
    ).toEqual({
      editor: ["7:wrong", "2:edited"],
      unfinished: ["7:wrong（ここで読めな）"],
    });
  });

  it("消えた行は、書き方の誤りではなく、消えた行として示す", () => {
    const { unfinished } = reviewMarks([mark(3, "gone", 3)], {
      result: syntax,
      troubles: [trouble("gone", 3, 3)],
    });
    expect(unfinished).toEqual([{ mark: mark(3, "gone", 3) }]);
  });

  it("書き換える行のほかに残った空欄を、空欄の場所と一緒に示す", () => {
    const text = "  // ___ と ___1";
    const { editor, unfinished } = reviewMarks([mark(0, "ok")], {
      result: { status: "blank", remaining: 2 },
      troubles: [{ kind: "blank", start: 2, end: 3, text }],
    });
    expect(editor[0].parts.map(([from, to]) => text.slice(from, to))).toEqual([
      "___",
      "___1",
    ]);
    expect(unfinished).toHaveLength(1);
  });

  it("タグの無いコードでは、タグの書き忘れを挙げない", () => {
    expect(easyToMiss("<p>a</p>")).toContain("タグ");
    expect(easyToMiss("if (a < b) {")).not.toContain("タグ");
  });
});
