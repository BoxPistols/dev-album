import { describe, expect, it } from "vitest";
import { CacheStore, formatSeconds, isShortLived, lifetimeOf, PROFILES, shortest } from "./cache";
import { drawAsset, estimateKb, imageAttributes, imageUrl, readImageUrl, widthsFor } from "./image";
import { matchesPath } from "./matcher";

describe("キャッシュの期限", () => {
  const life = { stale: 0, revalidate: 60, expire: 300 };
  const store = () => {
    const s = new CacheStore<string>();
    s.set("a", { value: "1", storedAt: 100, life, tags: ["posts"] });
    return s;
  };
  it("期限までは新しく、過ぎると古く、もっと過ぎると出さない", () => {
    const s = store();
    expect(s.get("a", 159)?.freshness).toBe("fresh");
    expect(s.get("a", 160)?.freshness).toBe("stale");
    expect(s.get("a", 400)).toBeNull();
    expect(s.get("b", 100)).toBeNull();
  });
  it("タグで古くする・捨てる", () => {
    const s = store();
    s.mark("other", 110, "expired");
    expect(s.get("a", 120)?.freshness).toBe("fresh");
    s.mark("posts", 110, "stale");
    expect(s.get("a", 120)?.freshness).toBe("stale");
    s.mark("posts", 115, "expired");
    expect(s.get("a", 120)).toBeNull();
    s.set("a", { value: "2", storedAt: 121, life, tags: ["posts"] });
    expect(s.get("a", 122)).toMatchObject({ value: "2", freshness: "fresh" });
  });
  it("同じ時刻に作った物とタグの印は、起きた順で比べる", () => {
    const s = store();
    s.mark("posts", 100, "expired");
    expect(s.get("a", 100)).toBeNull();
    s.set("a", { value: "2", storedAt: 100, life, tags: ["posts"] });
    expect(s.get("a", 100)).toMatchObject({ value: "2", freshness: "fresh" });
  });
  it("あとから付いた印が、前の印に替わる。同じリクエストで印を付けたタグは、古くするだけの印でも捨てる", () => {
    const s = store();
    s.mark("posts", 110, "expired");
    s.mark("posts", 110, "stale");
    expect(s.get("a", 120)).toMatchObject({ value: "1", freshness: "stale" });
    expect(s.get("a", 120, { justMarked: new Set(["posts"]) })).toBeNull();
  });
  it("計算の途中で印が付いた値は、残したときには、もう捨てた扱いになる", () => {
    const s = store();
    const started = s.moment(100);
    s.mark("posts", 100, "expired");
    s.set("a", { value: "2", storedAt: 101, life, tags: ["posts"] }, started);
    expect(s.get("a", 101)).toBeNull();
  });
  it("読むときに期限を渡すと、残したときの期限の代わりに使う", () => {
    const s = store();
    expect(s.get("a", 111, { revalidate: 10 })).toMatchObject({ freshness: "stale", life: { revalidate: 10 } });
    expect(s.get("a", 111, { revalidate: 60 })?.freshness).toBe("fresh");
    expect(s.get("a", 111)?.freshness).toBe("fresh");
  });
  it("ページの道でも捨てられる", () => {
    const s = store();
    s.mark("path:/blog", 110, "expired");
    expect(s.get("a", 120, { softTags: ["path:/"] })?.freshness).toBe("fresh");
    expect(s.get("a", 120, { softTags: ["path:/blog"] })).toBeNull();
  });
  it("名前と数で期限を決める", () => {
    expect(lifetimeOf("hours")).toEqual(PROFILES.hours);
    expect(lifetimeOf({ revalidate: 10 }).revalidate).toBe(10);
    expect(() => lifetimeOf("none")).toThrow("none");
    expect(shortest(PROFILES.hours, PROFILES.minutes).revalidate).toBe(60);
    expect(isShortLived(PROFILES.seconds)).toBe(true);
    expect(isShortLived(PROFILES.minutes)).toBe(false);
  });
  it("next buildの一覧と同じ短い形にする", () => {
    expect([5, 60, 3600, 86400, 604800, 31536000, Infinity].map(formatSeconds)).toEqual(
      ["5s", "1m", "1h", "1d", "1w", "1y", ""],
    );
  });
});

describe("proxyのmatcher", () => {
  it.each([
    [undefined, "/x", true],
    ["/dashboard/:path*", "/dashboard", true],
    ["/dashboard/:path*", "/dashboard/a/b", true],
    ["/dashboard/:path*", "/dash", false],
    ["/blog/:slug", "/blog/a", true],
    ["/blog/:slug", "/blog/a/b", false],
    [["/a", "/b"], "/b", true],
    ["/((?!api|_next/static).*)", "/about", true],
    ["/((?!api|_next/static).*)", "/api/posts", false],
    [{ source: "/a" }, "/a", true],
    ["/a.b", "/aXb", false],
    ["/post/:id(\\d+)", "/post/12", true],
    ["/post/:id(\\d+)", "/post/a1", false],
    ["/:lang(ja|en)/:path*", "/en/a/b", true],
    ["/:lang(ja|en)/:path*", "/fr", false],
    ["/:id(\\d+)*", "/1/2", true],
    ["/:id(\\d+)*", "/1/a", false],
    ["/a/:x+", "/a", false],
    ["/a/:x?", "/a", true],
    ["/files/:name.pdf", "/files/x.pdf", true],
    ["/files/:name.pdf", "/files/x", false],
    ["/a/(.*)", "/a", false],
  ])("%jは%sに%s", (matcher, path, expected) => {
    expect(matchesPath(matcher, path)).toBe(expected);
  });
});

describe("画像", () => {
  const config = { remotePatterns: [{ protocol: "https", hostname: "**.example.com" }] };
  it("幅を決めた画像は、1倍と2倍の画面の分を用意する", () => {
    expect(widthsFor(300, undefined)).toEqual({ widths: [384, 640], kind: "x" });
    const attributes = imageAttributes({ src: "/hero.png", alt: "", width: 300, height: 200 }, config);
    expect(attributes.srcSet).toBe(
      `${imageUrl("/hero.png", 384, 75)} 1x, ${imageUrl("/hero.png", 640, 75)} 2x`,
    );
    expect(attributes.loading).toBe("lazy");
  });
  it("sizesを書くと、画面の幅ごとの画像を用意する", () => {
    expect(widthsFor(1200, "100vw").widths).toEqual([640, 750, 828, 1080, 1200, 1920, 2048, 3840]);
    expect(widthsFor(1200, "(max-width: 768px) 100vw, 50vw").widths[0]).toBe(384);
  });
  it("幅が無い・許していない置き場所は、誤りとして知らせる", () => {
    expect(() => imageAttributes({ src: "/a.png", alt: "" }, config)).toThrow(
      'Image with src "/a.png" is missing required "width" property.',
    );
    expect(() =>
      imageAttributes({ src: "https://cdn.test/a.png", alt: "", width: 1, height: 1 }, config),
    ).toThrow('hostname "cdn.test" is not configured');
    expect(() =>
      imageAttributes({ src: "https://img.example.com/a.png", alt: "", width: 1, height: 1 }, config),
    ).not.toThrow();
  });
  it.each([
    ["/images/logo.png", "/images/logo.png", true],
    ["/images/logo.png", "/images/logo.png.bak", false],
    ["/images/*.png", "/images/a.png", true],
    ["/images/*.png", "/images/x/a.png", false],
    ["/images/*", "/images/", false],
    ["/images/**", "/images/x/a.png", true],
    ["/images/**", "/imagesx/a.png", false],
    ["/a/**/b.png", "/a/b.png", true],
    ["/", "/a.png", false],
  ])("pathnameが%sなら、%sは%s", (pathname, path, allowed) => {
    const show = () =>
      imageAttributes(
        { src: `https://img.example.com${path}`, alt: "", width: 1, height: 1 },
        { remotePatterns: [{ hostname: "*.example.com", pathname }] },
      );
    if (allowed) expect(show).not.toThrow();
    else expect(show).toThrow("is not configured");
  });
  it("届いた幅を絵に書く", () => {
    const asset = { width: 4000, height: 2000, kb: 2400, label: "景色" };
    expect(decodeURIComponent(drawAsset(asset, 640))).toContain("640×320");
    expect(estimateKb(asset, 640)).toBeLessThan(100);
    expect(readImageUrl(imageUrl("/hero.png", 640, 75))).toEqual({ src: "/hero.png", width: 640 });
    expect(readImageUrl("data:image/png")).toBeNull();
  });
});
