import { describe, expect, it } from "vitest";
import { formatMs, groupLog, headingOf, rowOf, serverOnlyFiles, summaryOf } from "./log-text";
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

describe("いま表示している物の1文", () => {
  const visits = [
    { url: "/none", via: "document", status: 404 },
    { url: "/a", via: "navigation", status: 200 },
  ] as const;
  const at = (url: string) => ({ loading: false, build: null, restored: false, url, status: 200, visits });
  const [first, second] = visits.map(({ url }) => url);

  it("開いたときは、開き方と結果を出す", () => {
    expect(summaryOf({ ...at(second), visits: [] })).toBe("動かす準備をしています");
    expect(summaryOf({ ...at(second), loading: true })).toBe("サーバーの返事を待っています");
    expect(summaryOf(at(second))).toBe(`${second} へ、画面の中で移動しました（200）`);
  });

  it("戻る・進むのあとは、いまのURLと、出し直した画面の結果を出す", () => {
    // 同じURLを、あとで開き直して200になっていても、戻った先の画面は404のまま
    const again = [visits[0], { ...visits[0], status: 200 }, visits[1]];
    const back = { ...at(first), restored: true, visits: again, status: 404 };
    expect(summaryOf(back)).toBe(`${first} へ、戻る・進むで移動しました（404）`);
    // 進むで、最後に開いたURLへ戻ったとき
    expect(summaryOf({ ...at(second), restored: true })).toBe(`${second} へ、戻る・進むで移動しました（200）`);
  });

  it("返事の無かったURLは、開けなかったと伝える", () => {
    expect(summaryOf(at("/loop"))).toContain("/loop");
    expect(summaryOf(at("/loop"))).toContain("を開けませんでした");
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
