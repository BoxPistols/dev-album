// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { NextSample } from "../core/types";
import { openLab, type Lab } from "./harness";

/** README.mdの「使える物」に並べたAPIのうち、ほかの検査に出てこない物を1つずつ動かす */

const LAYOUT = `import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body><nav><Link href="/">home</Link> <Link href="/a">a</Link></nav>{children}</body></html>;
}`;

let lab: Lab | null = null;
const open = async (files: Record<string, string>, rest: Partial<NextSample> = {}) =>
  (lab = await openLab({
    id: "test",
    title: "",
    lead: "",
    files: { "app/layout.tsx": LAYOUT, "app/page.tsx": `export default function Home() { return <p>top</p>; }`, ...files },
    missions: [],
    answer: {},
    ...rest,
  }));
afterEach(() => lab?.close());

const codes = (l: Lab) => l.state().problems.map(({ code, message }) => `${code}: ${message}`);

describe("ルーティングのAPI", () => {
  it("forbidden()とunauthorized()は、設定を書いたときに、403と401の画面を出す", async () => {
    const l = await open({
      "next.config.ts": `export default { experimental: { authInterrupts: true } };`,
      "app/forbidden.tsx": `export default function F() { return <p>権限がありません</p>; }`,
      "app/unauthorized.tsx": `export default function U() { return <p>ログインが必要です</p>; }`,
      "app/f/page.tsx": `import { forbidden } from "next/navigation"; export default function P() { forbidden(); }`,
      "app/u/page.tsx": `import { unauthorized } from "next/navigation"; export default function P() { unauthorized(); }`,
    });
    await l.run({ go: "/f" });
    expect([l.state().status, ...l.state().text.split(" ")]).toEqual([403, "home", "a", "権限がありません"]);
    await l.run({ go: "/u" });
    expect([l.state().status, ...l.state().text.split(" ")]).toEqual([401, "home", "a", "ログインが必要です"]);
    await l.run({ edit: { "next.config.ts": "export default {};" } });
    expect(l.state().problems.map(({ code }) => code)).toContain("auth-interrupts");
  });

  it("searchParamsと、useSearchParams・useParams・useSelectedLayoutSegment", async () => {
    const l = await open({
      "app/shop/layout.tsx": `import { Now } from "@/components/now"; import { Suspense } from "react";
export default function L({ children }: { children: React.ReactNode }) { return <><Suspense><Now /></Suspense>{children}</>; }`,
      "app/shop/[id]/page.tsx": `export default async function P({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return <p>server {(await searchParams).q}</p>; }`,
      "components/now.tsx": `"use client";
import { useParams, useSearchParams, useSelectedLayoutSegment } from "next/navigation";
export function Now() {
  return <b>{useSelectedLayoutSegment()} {String(useParams().id)} {useSearchParams().get("q")}</b>;
}`,
    });
    await l.run({ go: "/shop/7?q=pen" });
    expect(l.state().text).toBe("home a 7 7 pen server pen");
  });

  it("template.tsxは移動するたびに作り直し、layout.tsxは残る", async () => {
    const counter = `"use client"; import { useState } from "react";
export function Box({ label }: { label: string }) { const [n, set] = useState(0); return <button onClick={() => set(n + 1)}>{label}{n}</button>; }`;
    const link = `import Link from "next/link"; export default function P() { return <Link href="/s/two">next</Link>; }`;
    const l = await open({
      "components/box.tsx": counter,
      "app/s/layout.tsx": `import { Box } from "@/components/box"; export default function L({ children }: { children: React.ReactNode }) { return <><Box label="L" />{children}</>; }`,
      "app/s/template.tsx": `import { Box } from "@/components/box"; export default function T({ children }: { children: React.ReactNode }) { return <><Box label="T" />{children}</>; }`,
      "app/s/one/page.tsx": link,
      "app/s/two/page.tsx": `export default function P() { return <p>two</p>; }`,
    });
    await l.run({ go: "/s/one" });
    await l.run({ click: "L0" });
    await l.run({ click: "T0" });
    await l.run({ click: "next" });
    expect(l.state().text).toBe("home a L1 T0 two");
  });

  it("ルートグループと、_で始まるフォルダは、URLに出ない", async () => {
    const l = await open({
      "app/(shop)/layout.tsx": `export default function L({ children }: { children: React.ReactNode }) { return <div>shop {children}</div>; }`,
      "app/(shop)/a/page.tsx": `import { Price } from "./_parts/price"; export default function P() { return <Price />; }`,
      "app/(shop)/a/_parts/price.tsx": `export function Price() { return <b>100円</b>; }`,
      "app/(shop)/a/_parts/page.tsx": `export default function P() { return <p>private</p>; }`,
    });
    await l.run({ go: "/a" });
    expect(l.state().text.split(" ")).toEqual(["home", "a", "shop", "100円"]);
    await l.run({ go: "/a/_parts" });
    expect(l.state().status).toBe(404);
  });

  it("next/formの検索と、next/dynamicのssr: false", async () => {
    const l = await open({
      "app/page.tsx": `import Form from "next/form"; import { Late } from "@/components/late";
export default function P() { return <><Form action="/a"><input id="q" name="q" /><button>探す</button></Form><Late /></>; }`,
      "app/a/page.tsx": `export default async function P({ searchParams }: { searchParams: Promise<{ q?: string }> }) { return <p>結果 {(await searchParams).q}</p>; }`,
      "components/late.tsx": `"use client"; import dynamic from "next/dynamic";
const Width = dynamic(() => import("./width"), { ssr: false, loading: () => <i>待ち</i> });
export function Late() { return <Width />; }`,
      "components/width.tsx": `"use client"; export default function Width() { return <b>{typeof window}</b>; }`,
    });
    // Reactは、読み込み中の表示を300ミリ秒は出しておく
    await l.run({ wait: 400 });
    expect(l.state().text).toContain("object");
    expect(l.state().delivered.html.map(({ text }) => text).join("")).toContain("待ち");
    await l.run({ fill: "#q", value: "本" });
    await l.run({ click: "探す" });
    expect(l.state().url).toBe(`/a?q=${encodeURIComponent("本")}`);
    expect(l.state().visits.at(-1)?.via).toBe("navigation");
    expect(l.state().text).toContain("結果 本");
  });
});

describe("サーバーとブラウザのReact", () => {
  it("cache()は1回のリクエストの中で1度だけ動き、Promiseはuse()で受け取れる", async () => {
    const l = await open({
      "lib/user.ts": `import { cache } from "react"; let n = 0; export const getUser = cache(async (id: string) => { n++; return id + n; });`,
      "app/page.tsx": `import { Suspense } from "react"; import { getUser } from "@/lib/user"; import { Name } from "@/components/name";
export default async function P() { const a = await getUser("a"); return <p>{a} {await getUser("a")} <Suspense fallback="..."><Name user={getUser("b")} /></Suspense></p>; }`,
      "components/name.tsx": `"use client"; import { use } from "react"; export function Name({ user }: { user: Promise<string> }) { return <b>{use(user)}</b>; }`,
    });
    expect(codes(l)).toEqual([]);
    expect(l.state().text).toBe("home a a1 a1 b2");
  });

  it("useOptimisticは返事の前に出し、終わったら本当の値になる", async () => {
    const l = await open({
      "app/actions.ts": `"use server"; import { revalidatePath } from "next/cache"; import { likes } from "@/lib/likes";
export async function like() { await new Promise((r) => setTimeout(r, 200)); likes.n += 10; revalidatePath("/"); }`,
      "lib/likes.ts": `export const likes = { n: 0 };`,
      "app/page.tsx": `import { likes } from "@/lib/likes"; import { Like } from "@/components/like"; export default function P() { return <Like n={likes.n} />; }`,
      "components/like.tsx": `"use client"; import { useOptimistic } from "react"; import { like } from "@/app/actions";
export function Like({ n }: { n: number }) { const [now, add] = useOptimistic(n, (v: number, d: number) => v + d);
  return <form action={async () => { add(1); await like(); }}><button>like {now}</button></form>; }`,
    });
    const seen: string[] = [];
    const stop = l.session.subscribe(({ text }) => seen.push(text));
    await l.run({ click: "like 0" });
    stop();
    expect(seen.some((text) => text.includes("like 1") && !text.includes("like 10"))).toBe(true);
    expect(l.state().text).toBe("home a like 10");
  });

  it("Contextの部品で、サーバーの部品を包める", async () => {
    const l = await open({
      "components/theme.tsx": `"use client"; import { createContext, useContext, useState } from "react"; const C = createContext("");
export function Theme({ children }: { children: React.ReactNode }) { const [v, set] = useState("light"); return <C value={v}><button onClick={() => set("dark")}>切り替え</button>{children}</C>; }
export function Now() { return <b>{useContext(C)}</b>; }`,
      "app/page.tsx": `import { Theme, Now } from "@/components/theme"; export default function P() { return <Theme><p>server <Now /></p></Theme>; }`,
    });
    await l.run({ click: "切り替え" });
    expect(l.state().text.split(" ")).toEqual(["home", "a", "切り替え", "server", "dark"]);
    expect(l.state().places["app/page.tsx"]).toBe("server");
  });
});

describe("サーバーのAPI", () => {
  it("after()は、返事のあとに動く", async () => {
    const l = await open({
      "app/a/page.tsx": `import { after } from "next/server"; export default function P() { after(() => console.log("数えました")); return <p>A</p>; }`,
    });
    await l.run({ go: "/a" });
    const kinds = l.state().log.map(({ kind, text }) => (kind === "console" ? text : kind));
    expect(kinds).toContain("after");
    expect(kinds).toContain("数えました");
    expect(kinds.indexOf("数えました")).toBeGreaterThan(kinds.lastIndexOf("render"));
  });

  it("middleware.tsも、proxy.tsと同じ場所で動く", async () => {
    const l = await open({
      "middleware.ts": `import { NextResponse, type NextRequest } from "next/server";
export function middleware(request: NextRequest) { if (!request.cookies.has("user")) return NextResponse.redirect(new URL("/", request.url)); }
export const config = { matcher: "/a/:path*" };`,
      "app/a/page.tsx": `export default function P() { return <p>member</p>; }`,
    });
    await l.run({ go: "/a" });
    expect([l.state().url, l.state().text]).toEqual(["/", "home a top"]);
  });

  it("[id]のRoute Handlerは、params・nextUrl・本文・状態コードを扱える", async () => {
    const l = await open({
      "app/api/items/[id]/route.ts": `import { NextResponse, type NextRequest } from "next/server";
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return NextResponse.json({ id: (await params).id, q: request.nextUrl.searchParams.get("q") }); }
export async function DELETE() { return new Response(null, { status: 204 }); }`,
      "app/page.tsx": `import { Ask } from "@/components/ask"; export default function P() { return <Ask />; }`,
      "components/ask.tsx": `"use client"; import { useState } from "react"; export function Ask() { const [t, set] = useState("");
  const run = async () => { const a = await (await fetch("/api/items/3?q=x")).json(); const b = await fetch("/api/items/3", { method: "DELETE" }); const c = await fetch("/api/items/3", { method: "PUT" });
    set([a.id, a.q, b.status, c.status].join(",")); };
  return <button onClick={run}>ask {t}</button>; }`,
    });
    await l.run({ click: "ask" });
    expect(l.state().text).toBe("home a ask 3,x,204,405");
    await l.run({ go: "/api/items/a%2F日本" });
    expect(l.state().text).toContain(`"id":"a/日本"`);
  });

  it("dynamic = \"force-dynamic\"のページは、ビルドで毎回作る画面になる", async () => {
    const page = (head: string) => `${head} export default function P() { return <p>{"x"}</p>; }`;
    const l = await open(
      { "app/a/page.tsx": page(`export const dynamic = "force-dynamic";`), "app/b/page.tsx": page("") },
      { mode: "production" },
    );
    const kinds = Object.fromEntries((l.state().build ?? []).map(({ path, kind }) => [path, kind]));
    expect(kinds).toMatchObject({ "/a": "dynamic", "/b": "static" });
  });
});
