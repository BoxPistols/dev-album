import { describe, expect, it } from "vitest";
import type { LabState, LogEntry } from "../core/types";
import { finishedFetches, firstHtml, oneByOne, sideBySide } from "./requests";

const row = (at: number, ms: number) => ({ at, ms });

describe("問い合わせの並び", () => {
  it("前の返事のあとに次が始まっていれば、順番に待っている", () => {
    const rows = [row(0, 1000), row(1001, 1000), row(2002, 1000)];
    expect(oneByOne(rows)).toBe(true);
    expect(sideBySide(rows)).toBe(false);
  });

  it("前の行の時刻だけが遅れて付いても、順番に待っていると数える", () => {
    expect(oneByOne([row(60, 1000), row(1001, 1000)])).toBe(true);
    expect(oneByOne([row(60, 1000), row(500, 1000)])).toBe(false);
  });

  it("どれも最初の返事より前に始まっていれば、並べて待っている", () => {
    const rows = [row(0, 1000), row(1, 3000), row(2, 1000)];
    expect(sideBySide(rows)).toBe(true);
    expect(oneByOne(rows)).toBe(false);
  });

  it("2つだけ並べて、残りを後から始めたときは、どちらでもない", () => {
    const rows = [row(0, 1000), row(1, 1000), row(1002, 1000)];
    expect(sideBySide(rows)).toBe(false);
    expect(oneByOne(rows)).toBe(false);
  });

  it("1つだけの問い合わせは、どちらにも数えない", () => {
    expect([oneByOne([row(0, 10)]), sideBySide([row(0, 10)]), oneByOne([]), sideBySide([])]).toEqual([false, false, false, false]);
  });
});

describe("記録から問い合わせを取り出す", () => {
  const entry = (id: number, kind: LogEntry["kind"], rest: Partial<LogEntry> = {}): LogEntry => ({ id, at: id * 10, kind, ...rest });
  const stateOf = (log: LogEntry[]) => ({ log }) as unknown as LabState;

  it("いちばん新しいリクエストの、戻ってきた問い合わせだけを始まった順に並べる", () => {
    const log = [
      entry(1, "request", { via: "document" }),
      entry(2, "fetch", { request: 1, ms: 5 }),
      entry(3, "request", { via: "navigation" }),
      entry(5, "fetch", { request: 3, ms: 7 }),
      entry(4, "fetch", { request: 3, ms: 9 }),
      entry(6, "fetch", { request: 3 }),
      entry(7, "fetch", { request: 3, ms: 0, cache: "hit" }),
      entry(8, "render", { request: 3, ms: 9 }),
    ];
    expect(finishedFetches(stateOf(log))).toEqual([row(40, 9), row(50, 7)]);
  });

  it("届いたHTMLは、区切りをつないで読む", () => {
    const state = { delivered: { html: [{ at: 0, text: "見出し" }, { at: 9, text: "本文" }] } } as unknown as LabState;
    expect(firstHtml(state)).toBe("見出し本文");
  });
});
