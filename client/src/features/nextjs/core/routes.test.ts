import { describe, expect, it } from "vitest";
import { buildRoutes, matchRoute, segmentKey } from "./routes";

const pages = (...dirs: string[]) => dirs.map((dir) => `app/${dir}/page.tsx`);
const codes = (...dirs: string[]) => buildRoutes(pages(...dirs)).problems.map(({ code, message }) => [code, message]);
const slugNames = (a: string, b: string) => [
  ["slug-names", `You cannot use different slug names for the same dynamic path ('${a}' !== '${b}').`],
];

describe("同じ場所の、違う名前の動的なフォルダ", () => {
  it("(…)のフォルダをまたいでも見つける", () => {
    expect(codes("blog/[slug]", "blog/[id]/edit")).toEqual(slugNames("slug", "id"));
    expect(codes("(a)/blog/[slug]", "(b)/blog/[id]/edit")).toEqual(slugNames("slug", "id"));
    expect(codes("docs/[...path]", "(b)/docs/[...rest]")).toEqual(slugNames("path", "rest"));
  });

  it("名前が同じか、置き場所や種類が違えば、並べられる", () => {
    expect(codes("(a)/blog/[slug]", "(b)/blog/[slug]/edit")).toEqual([]);
    expect(codes("(a)/blog/[slug]", "(b)/shop/[id]")).toEqual([]);
    expect(codes("blog/[slug]", "blog/[...rest]")).toEqual([]);
  });
});

describe("URLから取り出す値", () => {
  const { routes } = buildRoutes([...pages("docs/[...path]", "日本/[slug]"), "app/api/[id]/route.ts"]);
  const paramsOf = (url: string) => matchRoute(routes, url)?.params;

  it("ページではURLの書き方のまま、route.tsでは元の文字になる", () => {
    expect(paramsOf("/docs/a%2Fb")).toEqual({ path: ["a%2Fb"] });
    expect(paramsOf("/docs/a/b")).toEqual({ path: ["a", "b"] });
    expect(paramsOf("/%E6%97%A5%E6%9C%AC/%E6%98%A5")).toEqual({ slug: "%E6%98%A5" });
    expect(paramsOf("/api/a%2F%E6%98%A5")).toEqual({ id: "a/春" });
  });

  it("区切りの数が違う値は、別の画面として扱う", () => {
    const keyOf = (url: string) => {
      const match = matchRoute(routes, url);
      return match && segmentKey(match.route.segments[2], match.params);
    };
    expect(keyOf("/docs/a%2Fb")).not.toBe(keyOf("/docs/a/b"));
  });
});
