import { describe, expect, it } from "vitest";
import { traceNavigation } from "./middleware";
import { matchPage, routeOfPage, type PageRoute } from "./pages-router";
import {
  renderReducer,
  startRendering,
  type RenderEvent,
  type RenderMode,
} from "./rendering";
import { envNameOf, parseEnv, resolveConfig } from "./runtime-config";

const route = (file: string): PageRoute => {
  const result = routeOfPage(file);
  if (!result.ok) throw new Error(result.reason);
  return result.route;
};

describe("ファイル名からURL", () => {
  it.each([
    ["index.vue", "/"],
    ["about.vue", "/about"],
    ["users/index.vue", "/users"],
    ["users/[id].vue", "/users/:id"],
    ["[[slug]].vue", "/:slug?"],
    ["[[slug]]/index.vue", "/:slug?"],
    ["[...slug].vue", "/:slug(.*)*"],
    ["users-[group]/[id].vue", "/users-:group/:id"],
    ["(marketing)/about.vue", "/about"],
    ["app/pages/users/[id].vue", "/users/:id"],
  ])("%s → %s", (file, path) => {
    expect(route(file).path).toBe(path);
  });

  it.each([
    ["", "空"],
    ["about", ".vue"],
    ["users/[id.vue", "角かっこ"],
    ["users//a.vue", "/の前"],
    ["my page.vue", "空白"],
  ])("書きかけの「%s」は、直し方を返す", (file, reason) => {
    const result = routeOfPage(file);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.reason).toContain(reason);
  });

  const routes = [
    "[...slug].vue",
    "users/[id].vue",
    "users/new.vue",
    "users/index.vue",
    "index.vue",
  ].map(route);

  it.each([
    ["/", "index.vue", {}],
    ["/users", "users/index.vue", {}],
    ["/users/42", "users/[id].vue", { id: "42" }],
    ["/users/42?tab=posts", "users/[id].vue", { id: "42" }],
    ["/users/new", "users/new.vue", {}],
    ["/docs/a/b", "[...slug].vue", { slug: ["docs", "a", "b"] }],
  ])("%sを開くと%s", (url, file, params) => {
    expect(matchPage(routes, url)).toMatchObject({ route: { file }, params });
  });

  it("[...slug]は、何も続かないURLにも合い、名前は入らない", () => {
    expect(matchPage([route("[...slug].vue")], "/")?.params).toEqual({});
  });

  it("[[slug]]は、値があっても無くても合う", () => {
    const optional = [route("[[slug]].vue")];
    expect(matchPage(optional, "/")?.params).toEqual({});
    expect(matchPage(optional, "/test")?.params).toEqual({ slug: "test" });
    expect(matchPage(optional, "/a/b")).toBeNull();
  });

  it("合うファイルが無ければ、見つからない", () => {
    expect(matchPage([route("index.vue")], "/about")).toBeNull();
  });
});

describe("HTMLができる時点", () => {
  const play = (mode: RenderMode, events: RenderEvent[]) =>
    events.reduce(renderReducer, startRendering(mode));

  it("SSRは、直した記事が次の人にすぐ届く", () => {
    expect(play("ssr", ["edit", "open"]).visit).toMatchObject({
      html: 2,
      maker: "server",
    });
  });

  it("SSGは、ビルドし直すまで前の記事のまま", () => {
    expect(play("ssg", ["edit", "open"]).visit).toMatchObject({
      html: 1,
      maker: "build",
    });
    expect(play("ssg", ["edit", "build", "open"]).visit?.html).toBe(2);
  });

  it("ISRは、期限を過ぎた最初の人には前の記事を返し、次の人から新しくなる", () => {
    const first = play("isr", ["open", "edit", "wait", "open"]);
    expect(first.visit).toMatchObject({
      html: 1,
      maker: "cache",
      regenerated: true,
    });
    expect(renderReducer(first, "open").visit).toMatchObject({
      html: 2,
      maker: "cache",
      regenerated: false,
    });
  });

  it("ISRで古い記事を返してから作り直したときだけ、refreshedになる", () => {
    expect(play("isr", ["open", "edit", "wait", "open"]).refreshed).toBe(true);
    expect(play("isr", ["edit", "wait", "open", "open"]).refreshed).toBe(false);
  });

  it("ISRは、期限の前なら作り直さない", () => {
    expect(play("isr", ["open", "edit", "open", "open"]).visit).toMatchObject({
      html: 1,
      regenerated: false,
    });
  });

  it("SPAは、最初のHTMLに記事が入らない", () => {
    expect(play("spa", ["edit", "open"]).visit).toEqual({
      html: null,
      shown: 2,
      maker: "browser",
      regenerated: false,
    });
  });
});

describe("ミドルウェアの通り道", () => {
  const base = { loggedIn: false, global: false, skipsLogin: true };

  it("ログインしていないと、/loginへ送られる", () => {
    const steps = traceNavigation("/dashboard", base);
    expect(steps.at(-1)).toMatchObject({ kind: "arrived", path: "/login" });
    expect(steps.filter(({ redirected }) => redirected)).toHaveLength(1);
  });

  it("付けていないページでは、authは走らない", () => {
    const files = traceNavigation("/", base).map(({ file }) => file);
    expect(files).toContain("analytics.global.ts");
    expect(files).not.toContain("auth.ts");
  });

  it(".globalを付けると、どのページでも走る", () => {
    const steps = traceNavigation("/", { ...base, global: true });
    expect(steps.map(({ file }) => file)).toContain("auth.global.ts");
    expect(steps.at(-1)?.path).toBe("/login");
  });

  it("グローバルで/loginを除かないと、送り続けて終わらない", () => {
    const steps = traceNavigation("/", {
      loggedIn: false,
      global: true,
      skipsLogin: false,
    });
    expect(steps.at(-1)?.kind).toBe("loop");
  });

  it("ログインしていれば、そのまま開く", () => {
    const steps = traceNavigation("/dashboard", { ...base, loggedIn: true });
    expect(steps.at(-1)).toMatchObject({ kind: "arrived", path: "/dashboard" });
  });
});

describe("環境変数とruntimeConfig", () => {
  it.each([
    ["apiSecret", "NUXT_API_SECRET"],
    ["public.apiBase", "NUXT_PUBLIC_API_BASE"],
  ])("%s → %s", (path, name) => {
    expect(envNameOf(path)).toBe(name);
  });

  it("名前の合う環境変数だけが、値を上書きする", () => {
    const lines = parseEnv(
      '# 本番\nNUXT_API_SECRET="abc"\nAPI_BASE=x\nNUXT_SITE_NAME=y\n壊れた行',
    );
    expect(lines.map(({ target }) => target)).toEqual([
      "apiSecret",
      undefined,
      undefined,
      undefined,
    ]);
    expect(resolveConfig(lines)).toMatchObject([
      { path: "apiSecret", value: "abc", fromEnv: true, isPublic: false },
      { path: "public.apiBase", value: "/api", fromEnv: false, isPublic: true },
    ]);
  });

  it("NUXT_を付け忘れた名前には、正しい名前を添える", () => {
    expect(parseEnv("API_SECRET=abc")[0].reason).toContain("NUXT_API_SECRET");
  });
});
