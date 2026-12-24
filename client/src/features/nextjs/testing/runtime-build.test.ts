// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { NextSample } from "../core/types";
import { openLab, type Lab } from "./harness";

/** next buildの分かれ方と、作り置きの画面の返し方が、本物のNext.js 16.5.3と同じになるか */

const LAYOUT = `import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body>{children}</body></html>;
}`;

const CONFIG = { "next.config.ts": `export default { cacheComponents: true };` };

const COUNT = {
  url: "https://api.example.com/count",
  label: "数",
  delay: 100,
  reply: (_: unknown, count: number) => ({ json: { n: count } }),
};

let lab: Lab | null = null;
const open = async (files: Record<string, string>, rest: Partial<NextSample> = {}) =>
  (lab = await openLab({
    id: "test",
    title: "",
    lead: "",
    files: { "app/layout.tsx": LAYOUT, "app/page.tsx": `export default function Home() { return <p>top</p>; }`, ...files },
    missions: [],
    answer: {},
    mode: "production",
    ...rest,
  }));
afterEach(() => lab?.close());

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const codes = (l: Lab) => l.state().problems.map(({ code }) => code);
const rows = (l: Lab) =>
  (l.state().build ?? []).filter(({ path }) => path !== "/").map(({ path, kind, revalidate }) => [path, kind, revalidate].filter(Boolean).join(" "));
const logs = (l: Lab) => l.state().log.flatMap(({ kind, text }) => (kind === "console" ? [text] : []));

const PRODUCT = `export default async function P({ params }: { params: Promise<object> }) { return <p>{Object.values(await params).flat().join("+") || "なし"}</p>; }`;
const PASS = `export default function L({ children }: { children: React.ReactNode }) { return children; }`;

describe("revalidate", () => {
  it("layoutとpageのうち、いちばん短い物に合わせる", async () => {
    const pair = (name: string, layout: string, page: string) => ({
      [`app/${name}/layout.tsx`]: `export const revalidate = ${layout}; ${PASS}`,
      [`app/${name}/page.tsx`]: `export const revalidate = ${page}; export default function P() { return <p>x</p>; }`,
    });
    const l = await open({ ...pair("a", "0", "60"), ...pair("b", "60", "300"), ...pair("c", "60", "0"), ...pair("d", "60", "false"), ...pair("e", "300", "60") });
    expect(rows(l)).toEqual(["/a dynamic", "/b static 1m", "/c dynamic", "/d static 1m", "/e static 1m"]);
  });
});

describe("after()", () => {
  it("前もって作る画面では、作ったときに1度だけ動く", async () => {
    const l = await open({
      "app/a/page.tsx": `import { after } from "next/server"; export const revalidate = 60;
export default function P() { after(() => console.log("数えました")); return <p>A</p>; }`,
      "app/b/page.tsx": `import { after } from "next/server"; import { cookies } from "next/headers";
export default async function P() { after(() => console.log("動的")); return <p>{(await cookies()).size}</p>; }`,
    });
    expect(logs(l)).toEqual(["数えました"]);
    await l.run({ go: "/a" });
    expect(logs(l)).toEqual(["数えました"]);
    await l.run({ clock: 61 });
    await l.run({ reload: true });
    expect(logs(l)).toEqual(["数えました", "数えました"]);
    await l.run({ go: "/b" });
    expect(logs(l)).toEqual(["数えました", "数えました", "動的"]);
  });
});

describe("generateStaticParams", () => {
  it("親が返した値ごとに、子を呼ぶ", async () => {
    const l = await open({
      "app/shop/[category]/layout.tsx": `export function generateStaticParams({ params }: { params: object }) { console.log("親" + JSON.stringify(params)); return [{ category: "books" }, { category: "toys" }]; } ${PASS}`,
      "app/shop/[category]/[product]/page.tsx": `export function generateStaticParams({ params }: { params: { category: string } }) { console.log("子" + JSON.stringify(params)); return [{ product: params.category + "-1" }]; } ${PRODUCT}`,
    });
    expect(codes(l)).toEqual([]);
    expect(logs(l)).toEqual(["親{}", `子{"category":"books"}`, `子{"category":"toys"}`]);
    expect(rows(l)).toEqual(["/shop/books/books-1 static", "/shop/toys/toys-1 static"]);
    await l.run({ go: "/shop/toys/toys-1" });
    expect(l.state().text).toBe("toys+toys-1");
  });

  it("日本語や空白の値は、URLではエンコードし、表ではそのまま出す", async () => {
    const l = await open({
      "app/blog/[slug]/page.tsx": `export function generateStaticParams() { return [{ slug: "あ い" }]; } ${PRODUCT}`,
    });
    expect(l.state().build?.map(({ path }) => path)).toEqual(["/", "/blog/あ い"]);
    await l.run({ go: "/blog/あ い" });
    expect(l.state().text).toBe(encodeURIComponent("あ い"));
    expect(l.state().log.some(({ kind, cache }) => kind === "cache" && cache === "hit")).toBe(true);
  });

  it("そろわない値があると、ビルドでは作らない。いちばん深い区切りに関数があれば、開かれたときに作って残す", async () => {
    const l = await open({
      "app/a/[x]/layout.tsx": `export function generateStaticParams() { return [{ x: "1" }]; } ${PASS}`,
      "app/a/[x]/[y]/page.tsx": PRODUCT,
      "app/b/[x]/[y]/page.tsx": `export function generateStaticParams() { return [{ y: "1" }]; } ${PRODUCT}`,
    });
    expect(codes(l)).toEqual([]);
    expect(rows(l)).toEqual(["/a/[x]/[y] dynamic", "/b/[x]/[y] static"]);
  });

  it("[[...slug]]は、空の配列やundefinedで、省いたURLになる。{}は、開かれたときに作る", async () => {
    const page = (list: string) => `export function generateStaticParams() { return ${list}; } ${PRODUCT}`;
    const l = await open({
      "app/a/[[...slug]]/page.tsx": page(`[{ slug: [] }, { slug: ["x", "y"] }]`),
      "app/b/[[...slug]]/page.tsx": page(`[{ slug: undefined }]`),
      "app/c/[[...slug]]/page.tsx": page(`[{}]`),
    });
    expect(codes(l)).toEqual([]);
    expect(rows(l)).toEqual(["/a static", "/a/x/y static", "/b static", "/c/[[...slug]] static"]);
    await l.run({ go: "/a" });
    expect(l.state().text).toBe("なし");
    await l.run({ go: "/c" });
    expect([l.state().status, l.state().text]).toEqual([200, "なし"]);
  });

  it("文字ではない値は、ビルドを止める", async () => {
    const l = await open({ "app/a/[x]/page.tsx": `export function generateStaticParams() { return [{ x: 1 }]; } ${PRODUCT}` });
    expect(codes(l)).toEqual(["static-params"]);
  });

  it("空の配列を返すと、はじめに開かれたときに作って残す。関数が無ければ、毎回作る", async () => {
    const page = `let n = 0; export default async function P({ params }: { params: Promise<{ x: string }> }) { return <p>{(await params).x}{++n}</p>; }`;
    const l = await open({
      "app/a/[x]/page.tsx": `export function generateStaticParams() { return []; } ${page}`,
      "app/b/[x]/page.tsx": page,
    });
    expect(rows(l)).toEqual(["/a/[x] static", "/b/[x] dynamic"]);
    const texts: string[] = [];
    for (const url of ["/a/1", "/a/1", "/a/2", "/b/1", "/b/1"]) {
      await l.run({ go: url });
      texts.push(l.state().text);
    }
    expect(texts).toEqual(["11", "11", "22", "11", "12"]);
  });

  it("開かれたときに作る画面がcookies()を使うと、500になる", async () => {
    const l = await open({
      "app/a/[x]/page.tsx": `import { cookies } from "next/headers"; export function generateStaticParams() { return []; }
export default async function P() { return <p>{(await cookies()).size}</p>; }`,
    });
    await l.run({ go: "/a/1" });
    expect([l.state().status, codes(l)]).toEqual([500, ["static-to-dynamic"]]);
  });

  it("1つでも動的な画面になったら、残りのURLは毎回作る", async () => {
    const l = await open({
      "app/a/[x]/page.tsx": `import { cookies } from "next/headers"; let n = 0;
export function generateStaticParams() { return [{ x: "1" }, { x: "2" }, { x: "3" }]; }
export default async function P({ params }: { params: Promise<{ x: string }> }) { const { x } = await params; return <p>{x === "2" ? (await cookies()).size : x}/{++n}</p>; }`,
    });
    await l.run({ go: "/a/2" });
    expect([l.state().status, l.state().text.split("/")[0]]).toEqual([200, "0"]);
    await l.run({ go: "/a/4" });
    const before = l.state().text;
    await l.run({ reload: true });
    expect(l.state().text).not.toBe(before);
  });

  it("Cache Componentsでは、値の決まった区切りまでの型枠も作り、一覧に無いURLは、はじめに開かれたときに作って残す", async () => {
    const l = await open({
      ...CONFIG,
      "lib/data.ts": `import { cacheLife } from "next/cache"; export async function getNames() { "use cache"; cacheLife("hours"); return ["1", "2"]; }`,
      "app/a/[x]/layout.tsx": `import { getNames } from "@/lib/data"; export async function generateStaticParams() { return (await getNames()).map((x) => ({ x })); } ${PASS}`,
      "app/a/[x]/[y]/page.tsx": `let n = 0; export function generateStaticParams({ params }: { params: { x: string } }) { return [{ y: params.x + params.x }]; }
export default async function P({ params }: { params: Promise<object> }) { return <p>{Object.values(await params).join("+")}/{++n}</p>; }`,
    });
    expect(codes(l)).toEqual([]);
    expect(rows(l)).toEqual(["/a/[x]/[y] partial", "/a/1/[y] partial", "/a/1/11 static", "/a/2/[y] partial", "/a/2/22 static"]);
    await l.run({ go: "/a/1/9" });
    expect(l.state().text).toMatch(/^1\+9/);
    const { text } = l.state();
    await l.run({ reload: true });
    expect(l.state().text).toBe(text);
  });

  it("Cache Componentsで空の配列を返すと、ビルドが止まる", async () => {
    const l = await open({ ...CONFIG, "app/a/[x]/page.tsx": `export function generateStaticParams() { return []; } export default function P() { return <p>x</p>; }` });
    expect(codes(l)).toEqual(["empty-static-params"]);
  });
});

describe("ビルドが止まる理由", () => {
  it.each([["ふつうのビルド", {}], ["Cache Components", CONFIG]])("部品が投げたエラーを知らせる（%s）", async (_, config) => {
    const l = await open({ ...config, "app/a/page.tsx": `export default function P() { throw new Error("だめ"); }` });
    expect(l.state().problems.map(({ file, message }) => [file, message])).toEqual([["app/a/page.tsx", "だめ"]]);
    expect(l.state().status).toBe(0);
  });

  it("generateStaticParamsが投げたエラーを知らせる", async () => {
    const l = await open({ "app/a/[x]/page.tsx": `export function generateStaticParams() { throw new Error("だめ"); } ${PRODUCT}` });
    expect(l.state().problems.map(({ file, message }) => [file, message])).toEqual([["app/a/[x]/page.tsx", "だめ"]]);
  });
});

describe("作り置きの画面", () => {
  it("同じ結果を使った、ほかのページにもタグが付く", async () => {
    const page = `import { getCount } from "@/lib/data"; export default async function P() { return <p>{await getCount()}番</p>; }`;
    const l = await open(
      {
        ...CONFIG,
        "lib/data.ts": `import { cacheTag } from "next/cache";
export async function getCount() { "use cache"; cacheTag("count"); return (await (await fetch("https://api.example.com/count")).json()).n; }`,
        "app/a/page.tsx": page,
        "app/b/page.tsx": page,
        "app/api/up/route.ts": `import { revalidateTag } from "next/cache"; export async function GET() { revalidateTag("count", { expire: 0 }); return Response.json("ok"); }`,
      },
      { apis: [COUNT] },
    );
    await l.run({ go: "/b" });
    expect(l.state().text).toBe("1番");
    await l.run({ go: "/api/up" });
    await l.run({ go: "/b" });
    expect(l.state().text).toBe("2番");
    await l.run({ go: "/a" });
    expect(l.state().text).toBe("2番");
  });

  it("続けてビルドしたとき、あとのビルドの結果だけを使う", async () => {
    const page = (text: string) => `export default async function P() { const r = await fetch("https://api.example.com/count", { next: { revalidate: 60 } }); return <p>${text}{(await r.json()).n > 0 ? "" : "?"}</p>; }`;
    const l = await open({ "app/page.tsx": page("old") }, { apis: [{ ...COUNT, delay: 4000 }] });
    const { session } = l;
    session.setControl(COUNT.url, { delay: 6000 });
    await l.run({ clock: 61 });
    const builds: number[] = [];
    let seen = l.state().build;
    session.subscribe(({ build }) => {
      if (build && build !== seen) builds.push(build.length);
      seen = build;
    });
    session.build();
    await pause(100);
    session.setControl(COUNT.url, { delay: 0 });
    session.setFiles({ ...l.state().files, "app/page.tsx": page("new") });
    session.build();
    await pause(600);
    expect(l.state().text).toBe("new");
    expect(builds).toHaveLength(1);
    await l.run({ reload: true });
    expect(l.state().text).toBe("new");
  });

  it("途中でやめたビルドの間違いは知らせない", async () => {
    const page = (value: string) => `export async function generateStaticParams() { await fetch("https://api.example.com/count"); return [{ slug: ${value} }]; }
export default async function P({ params }: { params: Promise<{ slug: string }> }) { return <p>{(await params).slug}</p>; }`;
    const l = await open({}, { apis: [{ ...COUNT, delay: 4000 }] });
    const { session } = l;
    session.setFiles({ ...l.state().files, "app/blog/[slug]/page.tsx": page("1") });
    session.build();
    await pause(80);
    session.setControl(COUNT.url, { delay: 2000 });
    session.setFiles({ ...l.state().files, "app/blog/[slug]/page.tsx": page(`"a"`) });
    session.build();
    await pause(900);
    expect(codes(l)).toEqual([]);
    expect(rows(l)).toEqual(["/blog/a static"]);
  });

  const search = {
    "components/q.tsx": `"use client"; import { useSearchParams } from "next/navigation"; export function Q() { return <b>q={useSearchParams().get("q")}</b>; }`,
    "app/q/page.tsx": `import { Suspense } from "react"; import { Q } from "@/components/q"; export default function P() { return <Suspense fallback={<i>待ち</i>}><Q /></Suspense>; }`,
    "app/page.tsx": `import Link from "next/link"; export default function Home() { return <Link href="/q?q=a" prefetch={false}>探す</Link>; }`,
  };

  it.each([["ふつうのビルド", {}], ["Cache Components", CONFIG]])("useSearchParamsは、開いたURLの値を返す（%s）", async (_, config) => {
    const l = await open({ ...search, ...config });
    expect(codes(l)).toEqual([]);
    expect(rows(l)).toEqual(["/q static"]);
    await l.run({ click: "探す" });
    expect([l.state().url, l.state().text]).toEqual(["/q?q=a", "q=a"]);
    await l.run({ go: "/q?q=b" });
    expect([l.state().url, l.state().text]).toEqual(["/q?q=b", "q=b"]);
    expect(l.state().delivered.html.map(({ text }) => text).join("")).toContain("待ち");
    expect(codes(l)).toEqual([]);
  });

  it.each([["ふつうのビルド", {}], ["Cache Components", CONFIG]])("useSearchParamsを<Suspense>で囲まないと、ビルドが止まる（%s）", async (_, config) => {
    const l = await open({ ...search, ...config, "app/q/page.tsx": `import { Q } from "@/components/q"; export default function P() { return <Q />; }` });
    expect(l.state().problems.map(({ code, file }) => [code, file])).toEqual([["search-suspense", "app/q/page.tsx"]]);
  });
});
