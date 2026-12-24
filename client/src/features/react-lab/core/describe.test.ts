import { describe, expect, it } from "vitest";
import { moveText, statusText } from "./describe";
import { initialState } from "./session";
import type { SentRequest } from "../types";

const STATE = initialState({ id: "s", title: "", lead: "", files: {}, open: "", missions: [], answer: {} });

describe("画面の切り替わり方の文", () => {
  it("リンクでの移動と、読み込み直しを言い分ける", () => {
    expect(moveText(STATE)).toContain("リンクを押すと");
    expect(moveText({ ...STATE, visits: [{ url: "/about", via: "link" }] })).toBe(
      "/about: 読み込み直さずに、画面の一部だけを切り替えました",
    );
    expect(
      moveText({
        ...STATE,
        visits: [
          { url: "/about", via: "link" },
          { url: "/", via: "document" },
        ],
      }),
    ).toBe("/: 画面全体を読み込み直しました");
  });

  it("外のサイトは、開かないことを知らせる", () => {
    expect(moveText({ ...STATE, outside: "https://example.com" })).toContain("外のサイト");
  });
});

describe("通信の結果の文", () => {
  const sent = (status: SentRequest["status"]) => statusText({ status, ms: 1500 } as SentRequest);

  it("待っている間・届かない・返事を言い分ける", () => {
    expect(sent(undefined)).toBe("返事を待っています");
    expect(sent("offline")).toBe("届きませんでした");
    expect(sent(404)).toBe("404（1.5秒）");
  });
});
