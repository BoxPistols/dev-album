import { describe, expect, it } from "vitest";
import { ISSUES } from "./issues";
import {
  ALL_FIXED,
  NEW_BOOKING,
  NO_FIX,
  readsAsTheDay,
  step,
  type Action,
  type Fixes,
} from "./screen";

const play = (actions: Action[], fixes: Fixes) =>
  actions.reduce((state, action) => step(state, action, fixes), NEW_BOOKING);

const date = (value: string, now = 0): Action => ({ type: "date", value, now });
const submit = (now = 0): Action => ({ type: "submit", now });

describe("日付の読み方", () => {
  it.each([
    "1/9",
    "01/09",
    "2027/1/9",
    "2027-01-09",
    "1月9日",
    "１／９",
    "1月9日（土）",
  ])("直した画面は%sを読む", (text) => {
    expect(readsAsTheDay(text, true)).toBe(true);
    expect(readsAsTheDay(text, false)).toBe(false);
  });

  it("直す前の画面は、1つの書き方だけを読む", () => {
    expect(readsAsTheDay("2027/01/09", false)).toBe(true);
  });

  it.each(["", "1/10", "11/9", "9/1", "2026/1/9"])(
    "%sは、どちらも読まない",
    (text) => {
      expect(readsAsTheDay(text, true)).toBe(false);
      expect(readsAsTheDay(text, false)).toBe(false);
    },
  );
});

describe("予約の画面", () => {
  it("書き方が違うと、直す前の画面は理由を言わずに止まる", () => {
    const state = play([date("1/9"), submit()], NO_FIX);
    expect(state).toMatchObject({
      message: "入力エラー",
      errors: 1,
      sending: false,
    });
  });

  it("反応を待たずにもう一度押すと、予約が2件になる", () => {
    const state = play(
      [
        date("2027/01/09", 1000),
        submit(2000),
        submit(3000),
        { type: "finish", now: 6000 },
      ],
      NO_FIX,
    );
    expect(state).toMatchObject({ bookings: [1, 1], submits: 2, seconds: 5 });
  });

  it("反応を待つあいだにクリアしても、送信した人数は変わらない", () => {
    const state = play(
      [
        date("2027/01/09"),
        { type: "people", value: 2 },
        submit(),
        { type: "reset" },
        // 日付が空なので、もう一度押しても予約は増えない
        submit(),
        { type: "finish", now: 0 },
      ],
      NO_FIX,
    );
    expect(state).toMatchObject({ bookings: [2], errors: 1, seconds: 0 });
  });

  it("直した画面は、続けて押しても1件のまま", () => {
    const state = play(
      [date("1/9"), submit(), submit(), { type: "finish", now: 0 }],
      ALL_FIXED,
    );
    expect(state).toMatchObject({ bookings: [1], submits: 1, seconds: 0 });
  });

  it("クリアは入力だけを消し、記録は残す", () => {
    const state = play(
      [date("1/9"), submit(), { type: "people", value: 2 }, { type: "reset" }],
      NO_FIX,
    );
    expect(state).toMatchObject({ date: "", people: 1, resets: 1, errors: 1 });
  });

  it("終わったあとの操作では変わらず、やり直すと最初に戻る", () => {
    const done = play(
      [date("1/9"), submit(), { type: "finish", now: 0 }],
      ALL_FIXED,
    );
    expect(step(done, submit(), ALL_FIXED)).toBe(done);
    expect(step(done, { type: "restart" }, ALL_FIXED)).toBe(NEW_BOOKING);
  });
});

it("問題の一覧が、画面で直せる問題と1対1で合う", () => {
  expect(ISSUES.map(({ id }) => id).sort()).toEqual(Object.keys(NO_FIX).sort());
});
