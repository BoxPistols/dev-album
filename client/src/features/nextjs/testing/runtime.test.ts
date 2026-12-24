// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { NextSample } from "../core/types";
import { openLab, type Lab } from "./harness";

const LAYOUT = `import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body><nav><Link href="/">home</Link> <Link href="/a">a</Link> <Link href="/b">b</Link></nav>{children}</body></html>;
}`;

const sample = (files: Record<string, string>, rest: Partial<NextSample> = {}): NextSample => ({
  id: "test",
  title: "",
  lead: "",
  files: { "app/layout.tsx": LAYOUT, ...files },
  missions: [],
  answer: {},
  ...rest,
});

let lab: Lab | null = null;
const open = async (...args: Parameters<typeof sample>) => (lab = await openLab(sample(...args)));
afterEach(() => lab?.close());

const ran = (l: Lab) =>
  l.state().log.filter((e) => ["render", "ssr", "metadata", "action", "handler", "proxy"].includes(e.kind)).map((e) => `${e.kind}:${e.name}`);

describe("画面を出す", () => {
  it("サーバーで作ったHTMLを届け、'use client'の部品だけをブラウザで動かす", async () => {
    const l = await open({
      "app/page.tsx": `import Counter from "@/components/Counter";
export const metadata = { title: "はじめ" };
export default async function Page() {
  return <main><h1>こんにちは</h1><Counter start={3} /></main>;
}`,
      "components/Counter.tsx": `"use client";
import { useState } from "react";
export default function Counter({ start }: { start: number }) {
  const [n, setN] = useState(start);
  return <button onClick={() => setN(n + 1)}>{n}回</button>;
}`,
    });
    expect(l.state().problems).toEqual([]);
    expect(l.state().text.split(" ")).toEqual(["home", "a", "b", "こんにちは", "3回"]);
    expect(l.state().title).toBe("はじめ");
    expect(ran(l)).toEqual(["render:RootLayout", "render:Page", "ssr:Counter"]);
    expect(l.state().delivered.clientFiles).toEqual(["components/Counter.tsx"]);
    expect(l.state().delivered.html[0].text).toContain("<button>3");
    expect(l.state().delivered.hydratedAt).toBeGreaterThan(0);
    await l.run({ click: "3回" });
    expect(l.state().text).toContain("4回");
    expect(l.state().clicks).toEqual([{ text: "3回", hydrated: true, failing: false }]);
  });
});

const PLAIN = (name: string, body = `<h1>${name}</h1>`) =>
  `export default function ${name}() { return <main>${body}</main>; }`;

describe("ページの移動", () => {
  const files = {
    "app/page.tsx": PLAIN("Home"),
    "app/(shop)/layout.tsx": `"use client";
import { useState } from "react";
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const [n, setN] = useState(0);
  return <section><button onClick={() => setN(n + 1)}>開いた数{n}</button>{children}</section>;
}`,
    "app/(shop)/a/page.tsx": PLAIN("PageA"),
    "app/(shop)/b/page.tsx": PLAIN("PageB"),
    "app/blog/[slug]/page.tsx": `import { notFound } from "next/navigation";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { return { title: (await params).slug }; }
export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "none") notFound();
  return <h1>記事{slug}</h1>;
}`,
    "app/blog/[slug]/not-found.tsx": PLAIN("NoPost"),
    "app/docs/[...path]/page.tsx": `export default async function Docs({ params }: { params: Promise<{ path: string[] }> }) { return <h1>{(await params).path.join(">")}</h1>; }`,
    "app/not-found.tsx": PLAIN("NoPage"),
  };

  it("同じlayoutの中の移動では、layoutの状態が残り、ページだけがサーバーで動く", async () => {
    const l = await open(files);
    await l.run({ click: "a" });
    expect(l.state().url).toBe("/a");
    expect(l.state().text).toContain("PageA");
    await l.run({ click: "開いた数0" });
    const before = ran(l).length;
    await l.run({ click: "b" });
    expect(l.state().text).toContain("開いた数1");
    expect(l.state().text).toContain("PageB");
    expect(ran(l).slice(before)).toEqual(["render:PageB"]);
    expect(l.state().visits.map((v) => v.via)).toEqual(["document", "navigation", "navigation"]);
  });

  it("戻る・進むでは、サーバーに聞かずに前の画面を出す", async () => {
    const l = await open(files);
    await l.run({ click: "a" });
    await l.run({ click: "b" });
    const before = l.state().log.length;
    await l.run({ back: true });
    expect(l.state().url).toBe("/a");
    expect(l.state().text).toContain("PageA");
    await l.run({ forward: true });
    expect(l.state().text).toContain("PageB");
    expect(l.state().log.length).toBe(before);
    expect(l.state().canGoForward).toBe(false);
  });

  it("[slug]と[...path]の値を受け取り、generateMetadataで題が変わる", async () => {
    const l = await open(files);
    await l.run({ go: "/blog/hello" });
    expect(l.state().text).toContain("記事hello");
    expect(l.state().title).toBe("hello");
    await l.run({ go: "/docs/a/b" });
    expect(l.state().text).toContain("a>b");
  });

  it("ページのparamsは、URLの書き方のまま届く。/を%2Fと書くと、別の区切りにならない", async () => {
    const l = await open(files);
    await l.run({ go: "/docs/a%2Fb" });
    expect(l.state().text).toContain("a%2Fb");
    await l.run({ go: "/docs/a/b" });
    expect(l.state().text).toContain("a>b");
    await l.run({ go: "/blog/日本" });
    expect(l.state().text).toContain("記事%E6%97%A5%E6%9C%AC");
  });

  it("notFound()は近いnot-foundを、合わないURLはapp/not-foundを、404で出す", async () => {
    const l = await open(files);
    await l.run({ go: "/blog/none" });
    expect(l.state()).toMatchObject({ status: 404, problems: [] });
    expect(l.state().text).toContain("NoPost");
    expect(l.state().delivered.html[0].text).toContain("NoPost");
    await l.run({ go: "/nothing" });
    expect(l.state().status).toBe(404);
    expect(l.state().text).toContain("NoPage");
  });

  it("not-foundが無ければ、既定の404の画面を出す", async () => {
    const l = await open({ "app/page.tsx": PLAIN("Home"), "app/x/page.tsx": `import { notFound } from "next/navigation"; export default function X() { notFound(); }` });
    await l.run({ go: "/x" });
    expect(l.state().status).toBe(404);
    expect(l.state().text).toContain("This page could not be found.");
    await l.run({ go: "/y" });
    expect(l.state().text).toContain("This page could not be found.");
  });

  it("ファイルを足すと、URLが増える", async () => {
    const l = await open({ "app/page.tsx": PLAIN("Home") });
    await l.run({ go: "/about" });
    expect(l.state().status).toBe(404);
    await l.run({ edit: { "app/about/page.tsx": PLAIN("About") } });
    expect(l.state()).toMatchObject({ url: "/about", status: 200 });
    expect(l.state().text).toContain("About");
  });
});

const API = { url: "https://api.example.com/time", label: "時刻", delay: 400, reply: (_: unknown, count: number) => ({ json: { n: count } }) };

describe("データの取得", () => {
  const reader = (init: string) => `async function get() { const r = await fetch("https://api.example.com/time"${init}); return (await r.json()).n; }
export default async function Page() { return <h1>{await get()}回目</h1>; }`;
  const fetches = (l: Lab) => l.state().log.filter((e) => e.kind === "fetch").map((e) => e.cache ?? "network");

  it("既定では残さず、開くたびに聞く", async () => {
    const l = await open({ "app/page.tsx": reader("") }, { apis: [API] });
    await l.run({ reload: true });
    expect(l.state().text).toContain("2回目");
    expect(fetches(l)).toEqual(["network", "network"]);
  });

  it("force-cacheは残し、revalidateは期限のあと、古い物を出しながら作り直す", async () => {
    const l = await open({ "app/page.tsx": reader(`, { next: { revalidate: 60 } }`), "app/a/page.tsx": reader(`, { cache: "force-cache" }`) }, { apis: [API] });
    await l.run({ reload: true });
    expect(fetches(l)).toEqual(["miss", "hit"]);
    await l.run({ clock: 61 });
    await l.run({ reload: true });
    expect(l.state().text).toContain("1回目");
    expect(fetches(l).slice(2)).toEqual(["stale", "network"]);
    await l.run({ reload: true });
    expect(l.state().text).toContain("2回目");
  });

  it("cacheの書き方を変えると、別の答えとして残す", async () => {
    const l = await open({ "app/page.tsx": reader(`, { cache: "force-cache" }`) }, { apis: [API] });
    await l.run({ edit: { "app/page.tsx": reader(`, { next: { revalidate: 60 } }`) } });
    await l.run({ reload: true });
    expect(l.state().text).toContain("2回目");
    expect(fetches(l).at(-1)).toBe("hit");
  });

  it("1回のリクエストの中の同じfetchは、1回にまとめる", async () => {
    const l = await open({ "app/page.tsx": `async function N() { const r = await fetch("https://api.example.com/time"); return <b>{(await r.json()).n}</b>; }
export default function Page() { return <main><N /><N /></main>; }` }, { apis: [API] });
    expect(fetches(l)).toEqual(["network", "dedupe"]);
    expect(l.state().text).toContain("1 1".replace(" ", ""));
  });

  it("loading.tsxを先に届け、中身をあとから届ける", async () => {
    const l = await open({ "app/page.tsx": reader(""), "app/loading.tsx": PLAIN("Loading", "読み込み中") }, { apis: [API] });
    const { html } = l.state().delivered;
    expect(html[0].text).toContain("読み込み中");
    expect(html[0].text).not.toContain("1回目".slice(1));
    expect(html.at(-1)?.at).toBeGreaterThan(html[0].at);
    expect(l.state().text.split(" ")).toEqual(["home", "a", "b", "1回目"]);
    expect(l.state().problems).toEqual([]);
  });

  it("HTMLが大きくても、タグや文字の途中では分けずに届ける", async () => {
    const l = await open(
      {
        "app/page.tsx": `import { Suspense } from "react";
async function Late() { await fetch("${API.url}"); return <ul>{Array.from({ length: 300 }, (_, i) => <li key={i}>後{i}&amp;</li>)}</ul>; }
export default function Page() { return <main>{Array.from({ length: 300 }, (_, i) => <p key={i}>先{i}&amp;</p>)}<Suspense><Late /></Suspense></main>; }`,
      },
      { apis: [API] },
    );
    const { html } = l.state().delivered;
    expect(html).toHaveLength(2);
    expect(html[0].text).toMatch(/^<!DOCTYPE html>[\s\S]*先<!-- -->299[\s\S]*>$/);
    expect(html[1].text).toMatch(/^<div hidden[\s\S]*後<!-- -->299[\s\S]*<\/html>$/);
  });

  it("無いAPIと、省略したURLを知らせる", async () => {
    const l = await open({ "app/page.tsx": `export default async function Page() { await fetch("/api/x"); return null; }` });
    expect(l.state().problems.map((p) => [p.code, p.file, p.line])).toEqual([["relative-fetch", "app/page.tsx", 1]]);
    expect(l.state().status).toBe(500);
  });
});

describe("エラーの受け止め", () => {
  const broken = {
    "app/page.tsx": PLAIN("Home"),
    "app/a/page.tsx": `export default async function PageA() {
  throw new Error("在庫を読めませんでした");
}`,
  };
  const view = `"use client";
export default function ErrorView({ error, reset, retry }: { error: Error; reset: () => void; retry: () => void }) {
  return <div role="alert">{error.message}<button onClick={reset}>reset</button><button onClick={retry}>retry</button></div>;
}`;

  it("近いerror.tsxが受け止め、layoutは残る", async () => {
    const l = await open({ ...broken, "app/error.tsx": view });
    await l.run({ go: "/a" });
    expect(l.state().status).toBe(500);
    expect(l.state().text.split(" ")).toEqual(["home", "a", "b", "在庫を読めませんでした", "reset", "retry"]);
    expect(l.state().problems.map((p) => [p.message, p.file, p.line])).toEqual([["在庫を読めませんでした", "app/a/page.tsx", 2]]);
    const before = ran(l).length;
    await l.run({ click: "reset" });
    expect(ran(l).length).toBe(before);
    await l.run({ click: "retry" });
    expect(ran(l).slice(before)).toContain("render:PageA");
    expect(l.state().text).toContain("在庫を読めませんでした");
  });

  it("画面を読み込み直さない移動でも受け止める。error.tsxが無ければ、既定の画面になる", async () => {
    const l = await open({ ...broken, "app/error.tsx": view });
    await l.run({ click: "a" });
    expect(l.state().text).toContain("在庫を読めませんでした");
    await l.run({ click: "home" });
    expect(l.state().text).toContain("Home");
    l.close();
    const m = await open(broken);
    await m.run({ go: "/a" });
    expect(m.state().status).toBe(500);
    expect(m.state().text).toContain("This page couldn’t load");
  });
});

describe("動かして分かる誤り", () => {
  const problems = async (page: string, more: Record<string, string> = {}) => {
    const l = await open({ "app/page.tsx": page, ...more });
    return l.state().problems.map((p) => (p.code === "unknown" ? p.message : [p.code, p.file, p.line]));
  };
  const button = { "components/Button.tsx": `"use client";
export default function Button(props: { onSelect?: () => void; at?: unknown }) { return <button onClick={props.onSelect}>押す</button>; }` };

  it("サーバーの部品のonClick", async () => {
    expect(await problems(`export default function Page() {\n  return (\n    <button onClick={() => alert(1)}>押す</button>\n  );\n}`)).toEqual([["event-handler", "app/page.tsx", 3]]);
  });
  it("ブラウザの部品へ、関数やクラスから作った物を渡す", async () => {
    expect(await problems(`import Button from "@/components/Button";\nexport default function Page() {\n  return <Button onSelect={() => {}} />;\n}`, button)).toEqual([["function-prop", "app/page.tsx", 3]]);
    lab?.close();
    expect(await problems(`import Button from "@/components/Button";\nclass A {}\nexport default function Page() {\n  return <Button at={new A()} />;\n}`, button)).toEqual([["class-prop", "app/page.tsx", 4]]);
  });
  it("export defaultが無いページと、<html>の無いlayout", async () => {
    expect(await problems(`export function Page() { return null; }`)).toEqual([["no-default-export", "app/page.tsx", undefined]]);
    lab?.close();
    expect(await problems(PLAIN("Page"), { "app/layout.tsx": `export default function L({ children }: { children: React.ReactNode }) { return <div>{children}</div>; }` })).toEqual([["missing-html", "app/layout.tsx", undefined]]);
  });
  it("CSSが大きくても、layoutの<body>を見落とさない", async () => {
    expect(
      await problems(PLAIN("Page"), {
        "app/globals.css": ".a { color: red; }\n".repeat(400),
        "app/layout.tsx": `import "./globals.css"; export default function L({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }`,
      }),
    ).toEqual([]);
  });
  it("asyncを付けたブラウザの部品", async () => {
    expect(await problems(`"use client";\nexport default async function Page() { return <p>a</p>; }`)).toEqual([["async-client", "app/page.tsx", undefined]]);
  });
  it("awaitの無いparams", async () => {
    const l = await open({ "app/page.tsx": PLAIN("Home"), "app/p/[id]/page.tsx": `export default function P({ params }: { params: { id: string } }) { return <p>値は{String(params.id)}</p>; }` });
    await l.run({ go: "/p/3" });
    const told = [["sync-dynamic", "app/p/[id]/page.tsx"]];
    expect(l.state().problems.map((p) => [p.code, p.file])).toEqual(told);
    expect(l.state().text).toContain("undefined");
    // 開き直しても、もう一度知らせる
    await l.run({ reload: true });
    expect(l.state().problems.map((p) => [p.code, p.file])).toEqual(told);
  });
  it.each([
    ["awaitの無いparams", "sync-dynamic", `export default function P({ params }: { params: { id: string } }) { return <p>値は{String(params.id)}</p>; }`],
    ["サーバーの部品のkeyの付け忘れ", "missing-key", `export default function P() { return <ul>{["a"].map((x) => <li>{x}</li>)}</ul>; }`],
    ["ブラウザの部品のkeyの付け忘れ", "missing-key", `"use client";\nexport default function P() { return <ul>{["a"].map((x) => <li>{x}</li>)}</ul>; }`],
  ])("直していない注意は、リンクで開くたびにもう一度知らせる: %s", async (_, code, page) => {
    const home = `import Link from "next/link";\nexport default function Home() { return <main><Link href="/p/3">3</Link><Link href="/p/4">4</Link></main>; }`;
    const l = await open({ "app/page.tsx": home, "app/p/[id]/page.tsx": page });
    const codes = () => l.state().problems.map((p) => p.code);
    await l.run({ click: "3" });
    expect(codes()).toEqual([code]);
    // 注意の無い画面へ移ると消える
    await l.run({ click: "home" });
    expect(codes()).toEqual([]);
    await l.run({ click: "4" });
    expect(codes()).toEqual([code]);
    await l.run({ reload: true });
    expect(codes()).toEqual([code]);
  });
  it("はじめのHTMLを作るときのwindow", async () => {
    expect(await problems(`"use client";\nexport default function Page() {\n  return <p>幅{window.innerWidth}</p>;\n}`)).toEqual([["window-server", "app/page.tsx", 3]]);
    expect(lab?.state().text).toContain("幅");
  });
  it("keyの付け忘れ", async () => {
    expect(await problems(`export default function Page() {\n  return <ul>\n    {["a", "b"].map((x) => <li>{x}</li>)}\n  </ul>;\n}`)).toEqual([["missing-key", "app/page.tsx", 3]]);
  });
});
