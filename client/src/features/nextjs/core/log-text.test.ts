import { describe, expect, it } from "vitest";
import { formatMs, groupLog, headingOf, rowOf, serverOnlyFiles } from "./log-text";
import type { LogEntry } from "./types";

const entry = (patch: Partial<LogEntry> & Pick<LogEntry, "kind">): LogEntry => ({ id: 1, at: 0, ...patch });

describe("サーバーの記録の文", () => {
  it("部品は、動いた場所とファイルの名前で表す", () => {
    expect(rowOf(entry({ kind: "render", file: "app/page.tsx", name: "Page" }))).toEqual({
      title: "サーバーで動いた",
      code: "app/page.tsx（Page）",
      tone: "server",
    });
    expect(rowOf(entry({ kind: "ssr", file: "app/like.tsx", name: "Like" })).title).toContain("サーバーでも動いた");
  });

  it("fetchは、残してあった答えを使ったかで分ける", () => {
    const row = (patch: Partial<LogEntry>) => rowOf(entry({ kind: "fetch", url: "https://a.test/x", ...patch }));
    expect(row({}).title).toBe("APIに聞いた");
    expect(row({ cache: "hit" })).toMatchObject({ title: "残してあった答えを使った", tone: "cache" });
    expect(row({ status: 500 }).title).toBe("APIに聞いた（500が返った）");
    expect(row({ text: "background" }).title).toBe("裏で、APIに聞き直した");
  });

  it("見出しは、開き方と結果を出す", () => {
    expect(headingOf(entry({ kind: "request", url: "/a", via: "navigation", status: 200 }))).toMatchObject({
      title: "画面の中で移動した",
      code: "GET /a",
      result: "200",
    });
    expect(headingOf(entry({ kind: "request", url: "next build", via: "build", text: "done" }))).toMatchObject({
      title: "ビルド",
      result: "終わった",
    });
  });
});

describe("記録のまとめ方", () => {
  const log = [
    entry({ id: 1, kind: "request", url: "/", via: "document" }),
    entry({ id: 2, kind: "render", file: "app/layout.tsx", request: 1 }),
    entry({ id: 3, kind: "request", url: "/a", via: "document" }),
    entry({ id: 4, kind: "render", file: "app/a/page.tsx", request: 3 }),
    entry({ id: 5, kind: "render", file: "app/like.tsx", request: 3 }),
    entry({ id: 6, kind: "render", file: "app/layout.tsx", request: 1 }),
  ];

  it("新しいリクエストから並べ、中は起きた順のままにする", () => {
    expect(groupLog(log).map(({ head, rows }) => [head.url, ...rows.map((r) => r.id)])).toEqual([
      ["/a", 4, 5],
      ["/", 2, 6],
    ]);
  });

  it("いまのページのためにサーバーだけで動いたファイルを数える", () => {
    const delivered = { html: [], clientFiles: ["app/like.tsx"], browserRuns: {} };
    expect(serverOnlyFiles({ log, delivered })).toEqual(["app/a/page.tsx", "app/layout.tsx"]);
  });

  it("時間は、1秒から秒で書く", () => {
    expect([formatMs(12.4), formatMs(999), formatMs(1240)]).toEqual(["12ミリ秒", "999ミリ秒", "1.2秒"]);
  });
});
