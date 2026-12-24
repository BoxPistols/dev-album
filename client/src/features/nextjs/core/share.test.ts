import { describe, expect, it } from "vitest";
import { assetPathOf, readShare } from "./share";

describe("検索とSNSに使われる値", () => {
  it("題と説明だけなら、カードもその2つで補う", () => {
    const html = `<html><head><meta charset="utf-8"><title>本屋</title><meta name="description" content="A &amp; B &quot;C&quot;"></head><body></body></html>`;
    expect(readShare(html, "本屋")).toEqual({
      title: "本屋",
      description: 'A & B "C"',
      card: { title: "本屋", description: 'A & B "C"', image: null, siteName: null },
      tags: [["title", "本屋"], ["description", 'A & B "C"']],
    });
  });

  it("og:のタグがあれば、カードはそちらを使う", () => {
    const html = [
      `<meta name="description" content="本文の説明">`,
      `<meta property="og:title" content="カードの題">`,
      `<meta property="og:image" content="https://bookshop.example/ogp/a.png">`,
      `<meta property="og:site_name" content="まちの本屋">`,
      `<meta name="twitter:title" content="別の題">`,
    ].join("");
    expect(readShare(html, "題").card).toEqual({
      title: "カードの題",
      description: "本文の説明",
      image: "https://bookshop.example/ogp/a.png",
      siteName: "まちの本屋",
    });
  });

  it("何も無ければ、空のまま返す", () => {
    expect(readShare("<html><head></head></html>", "")).toEqual({
      title: null,
      description: null,
      card: { title: null, description: null, image: null, siteName: null },
      tags: [],
    });
  });

  it("文字の番号の書き方も読む", () => {
    expect(readShare(`<meta name="description" content="&#x672C;&#23627;&unknown;">`, "").description).toBe("本屋&unknown;");
  });

  it("画像のURLは、public/の中の道にそろえる", () => {
    expect(assetPathOf("https://bookshop.example/ogp/a.png?v=2")).toBe("/ogp/a.png");
    expect(assetPathOf("/ogp/a.png")).toBe("/ogp/a.png");
    expect(assetPathOf("https://")).toBe("https://");
  });
});
