// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { compileProject } from "../core/compile";
import type { NextSample } from "../core/types";
import type { FromServer, ServerRequest } from "../runtime/protocol";
import { openLab, openServer, type Lab } from "./harness";

/** サーバーの役が返す物（状態コード・見出し・Cookie・本文・CSS）を、本物のNext.js 16.5.3の返事に合わせる */

const LAYOUT = `import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body><nav><Link href="/">home</Link> <Link href="/a">a</Link></nav>{children}</body></html>;
}`;
const HOME = `export default function Home() { return <p>top</p>; }`;

let lab: Lab | null = null;
const open = async (files: Record<string, string>, rest: Partial<NextSample> = {}) =>
  (lab = await openLab({
    id: "test",
    title: "",
    lead: "",
    files: { "app/layout.tsx": LAYOUT, "app/page.tsx": HOME, ...files },
    missions: [],
    answer: {},
    ...rest,
  }));

const pause = (ms: number) => new Promise<void>((done) => void setTimeout(done, ms));

let closeServer = () => {};
/** 画面を通さずに、サーバーの役だけへ頼む */
function serve(files: Record<string, string>) {
  const messages: FromServer[] = [];
  const port = openServer((message) => messages.push(message));
  closeServer = port.close;
  const { modules, problems } = compileProject({ "app/layout.tsx": LAYOUT, "app/page.tsx": HOME, ...files });
  expect(problems).toEqual([]);
  port.send({ type: "project", config: { modules, mode: "dev", assets: {} } });
  const ask = (request: Partial<ServerRequest> & Pick<ServerRequest, "url">) =>
    port.send({ type: "request", request: { id: "r1", via: "document", method: "GET", headers: {}, cookies: {}, ...request } });
  const of = (id: string) =>
    messages.filter((m) => (m.type === "head" ? m.head.id === id : "id" in m && m.id === id && m.type !== "logged"));
  /** 応答が最後まで届くまで待つ */
  const answer = async (id = "r1") => {
    const ended = () => of(id).some((m) => m.type === "end");
    for (let i = 0; i < 100 && !ended(); i++) await pause(10);
    expect(ended(), `${id}の応答が終わっていない`).toBe(true);
    const head = of(id).flatMap((m) => (m.type === "head" ? [m.head] : []));
    return { head: head[0], heads: head.length, body: of(id).map((m) => (m.type === "html" ? m.text : "")).join("") };
  };
  const logs = () => messages.flatMap((m) => (m.type === "log" ? [m.entry] : []));
  /** 記録の見出しに、あとから足した分 */
  const patches = (url: string) => {
    const head = logs().find((entry) => entry.kind === "request" && entry.url === url);
    return messages.flatMap((m) => (m.type === "logged" && m.id === head?.id ? [m.patch] : []));
  };
  return { ask, of, answer, logs, patches, kinds: () => messages.map(({ type }) => type), abort: (id: string) => port.send({ type: "abort", id }) };
}

afterEach(() => {
  lab?.close();
  lab = null;
  closeServer();
});

describe("next.config.ts", () => {
  it("動かす前に、コードを読み始めたことを知らせる。設定が終わらなくても、止めたのがこのコードだと分かる", async () => {
    const s = serve({ "next.config.ts": 'console.log("設定"); export default {};' });
    s.ask({ url: "/" });
    await s.answer();
    expect(s.kinds().slice(0, 3)).toEqual(["reading", "log", "configured"]);
  });
});

describe("route.tsの返事", () => {
  const files = {
    "app/api/get/route.ts": `import { cookies } from "next/headers";
export async function GET() { (await cookies()).set("seen", "1"); return new Response("本文", { headers: { "x-from": "get" } }); }`,
    "app/api/both/route.ts": `export async function POST() { return new Response("p"); }
export async function HEAD() { return new Response(null, { headers: { "x-from": "head" } }); }
export async function GET() { return new Response("g"); }`,
    "app/api/form/route.ts": `export async function POST(request: Request) {
  const copy = request.clone();
  const form = await request.formData();
  return Response.json({ name: form.get("name"), type: copy.headers.get("content-type") });
}`,
  };

  it("OPTIONSには使える方法を並べて返し、HEADはGETがあれば含める", async () => {
    const s = serve(files);
    s.ask({ url: "/api/get", via: "fetch", method: "OPTIONS" });
    expect((await s.answer()).head).toMatchObject({ status: 204, headers: { allow: "GET, HEAD, OPTIONS" } });
    s.ask({ id: "r2", url: "/api/both", via: "fetch", method: "OPTIONS" });
    expect((await s.answer("r2")).head).toMatchObject({ status: 204, headers: { allow: "GET, HEAD, OPTIONS, POST" } });
  });

  it("書いていない方法には、見出しを付けずに405を返す", async () => {
    const s = serve(files);
    s.ask({ url: "/api/get", via: "fetch", method: "PUT" });
    const { head } = await s.answer();
    expect([head.status, head.headers]).toEqual([405, {}]);
  });

  it("HEADでは、GETの見出しとCookieだけを返し、本文は送らない", async () => {
    const s = serve(files);
    s.ask({ url: "/api/get", via: "fetch", method: "HEAD" });
    const { head, body } = await s.answer();
    expect(head).toMatchObject({ status: 200, headers: { "x-from": "get" }, cookies: [{ name: "seen", value: "1" }] });
    expect(body).toBe("");
    s.ask({ id: "r2", url: "/api/get", via: "fetch" });
    expect((await s.answer("r2")).body).toBe("本文");
  });

  it("サーバーの部品からのHEADでも、本文は空になる", async () => {
    const l = await open({
      ...files,
      "app/a/page.tsx": `export default async function A() {
  const r = await fetch("http://localhost:3000/api/get", { method: "HEAD" });
  return <p>{r.headers.get("x-from")}[{await r.text()}]</p>;
}`,
    });
    await l.run({ go: "/a" });
    expect(l.state().text).toContain("get[]");
  });

  it("application/x-www-form-urlencodedの本文を、formData()で読める", async () => {
    const s = serve(files);
    const type = "application/x-www-form-urlencoded";
    s.ask({ url: "/api/form", via: "fetch", method: "POST", headers: { "content-type": type }, body: "name=%E8%8A%B1+%E5%AD%90" });
    expect(JSON.parse((await s.answer()).body)).toEqual({ name: "花 子", type });
  });

  it("FormDataの本文も、formData()で読める", async () => {
    const s = serve(files);
    s.ask({ url: "/api/form", via: "fetch", method: "POST", body: { entries: [["name", "花"]] } });
    expect(JSON.parse((await s.answer()).body).name).toBe("花");
  });
});

describe("Cookieの期限", () => {
  it("maxAgeが0以下か、expiresが過ぎているCookieは消える。両方あるときはmaxAgeで決まる", async () => {
    const s = serve({
      "app/api/set/route.ts": `import { NextResponse } from "next/server";
import { cookies } from "next/headers";
export async function GET() {
  (await cookies()).set("a", "x", { maxAge: -1 });
  const response = NextResponse.json({}, { headers: { "Set-Cookie": "raw=x; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT" } });
  response.cookies.set("negative", "x", { maxAge: -1 });
  response.cookies.set("zero", "x", { maxAge: 0 });
  response.cookies.set("past", "x", { expires: new Date(0) });
  response.cookies.set("both", "x", { maxAge: 60, expires: new Date(0) });
  response.cookies.set("plain", "x");
  return response;
}`,
    });
    s.ask({ url: "/api/set" });
    const { head } = await s.answer();
    expect(Object.fromEntries(head.cookies.map(({ name, value }) => [name, value]))).toEqual({
      a: null, raw: null, negative: null, zero: null, past: null, both: "x", plain: "x",
    });
  });
});

describe("proxyでの書き換え", () => {
  const files = {
    "proxy.ts": `import { NextResponse, type NextRequest } from "next/server";
export function proxy(request: NextRequest) {
  return NextResponse.rewrite(new URL(request.nextUrl.pathname === "/old" ? "/new?q=new" : "/api/echo?q=new", request.url));
}
export const config = { matcher: ["/old", "/oldapi"] };`,
    "app/new/page.tsx": `import Shown from "./shown";
export default async function New({ searchParams }: { searchParams: Promise<{ q?: string }> }) { return <p>page={(await searchParams).q} <Shown /></p>; }`,
    "app/new/shown.tsx": `"use client";
import { usePathname, useSearchParams } from "next/navigation";
export default function Shown() { return <i>browser={usePathname()}?q={useSearchParams().get("q")}</i>; }`,
    "app/api/echo/route.ts": `import type { NextRequest } from "next/server";
export async function GET(request: NextRequest) { return Response.json([request.url, request.nextUrl.search]); }`,
  };

  it("ページのsearchParamsは書き換え先、ブラウザの部品とroute.tsが見るURLは元のまま", async () => {
    const l = await open(files);
    await l.run({ go: "/old?q=old" });
    expect(l.state().url).toBe("/old?q=old");
    expect(l.state().text).toContain("page=new browser=/old?q=old");
    await l.run({ go: "/oldapi?q=old" });
    expect(l.state().text).toBe(`["http://localhost:3000/oldapi?q=old","?q=old"]`);
  });
});

describe("サーバーの記録", () => {
  it("console.logは、文字にしにくい値でも画面を止めない", async () => {
    const l = await open({
      "app/page.tsx": `export default function Home() {
  const loop: { id: number; self?: unknown } = { id: 1 };
  loop.self = loop;
  console.log(BigInt(1), undefined, loop);
  console.log("件数", { n: 2, name: "花", list: [1, "a"], at: new Date(0), save() {} });
  console.error(new TypeError("boom"), new Map([["a", 1]]), new Set([2]));
  const gone = Proxy.revocable({}, {});
  gone.revoke();
  let read = 0;
  const own = { entries() { read++; return []; }, get now() { return ++read; } };
  console.log(own, new URLSearchParams("q=a"), gone.proxy);
  console.log(read);
  return <p>出ました</p>;
}`,
    });
    expect(l.state().problems).toEqual([]);
    expect(l.state().text).toContain("出ました");
    expect(l.state().log.filter((e) => e.kind === "console" || e.kind === "error").map((e) => e.text)).toEqual([
      "1n undefined { id: 1, self: [Circular] }",
      "件数 { n: 2, name: '花', list: [ 1, 'a' ], at: 1970-01-01T00:00:00.000Z, save: [Function: save] }",
      "TypeError: boom Map(1) { 'a' => 1 } Set(1) { 2 }",
      "{ entries: [Function: entries], now: [Getter] } URLSearchParams { q: 'a' } [object]",
      "0",
    ]);
  });
});

describe("返したあとの処理", () => {
  it("afterの中で投げても、返し終えた応答は変わらず、次のafterも1回だけ動く", async () => {
    const s = serve({
      "app/api/x/route.ts": `import { after } from "next/server";
export async function GET() {
  after(() => { throw new Error("だめでした"); });
  after(() => console.log("数えました"));
  return new Response("ok");
}`,
    });
    s.ask({ url: "/api/x" });
    expect(await s.answer()).toMatchObject({ head: { status: 200 }, heads: 1, body: "ok" });
    await pause(30);
    expect(s.of("r1").map((m) => m.type)).toEqual(["head", "html", "end"]);
    expect(s.logs().filter((e) => e.kind === "console" || e.kind === "error").map((e) => e.text)).toEqual(["数えました", "だめでした"]);
  });
});

describe("途中でやめたリクエスト", () => {
  const files = {
    "proxy.ts": `import { NextResponse, type NextRequest } from "next/server";
export async function proxy(request: NextRequest) {
  await new Promise((done) => setTimeout(done, 60));
  if (request.nextUrl.pathname === "/late") return NextResponse.next();
  return new Response("だめです", { status: 401, headers: { "Set-Cookie": "slow=1" } });
}
export const config = { matcher: ["/blocked", "/late"] };`,
    "app/late/route.ts": `export async function GET() { console.log("動きました"); return new Response("late"); }`,
    "app/api/slow/route.ts": `import { cookies } from "next/headers";
import { after } from "next/server";
export async function GET() {
  after(() => console.log("返したあと"));
  await new Promise((done) => setTimeout(done, 60));
  (await cookies()).set("slow", "1");
  return new Response("slow");
}`,
    "app/actions.ts": `"use server";
import { cookies } from "next/headers";
export async function save() { await new Promise((done) => setTimeout(done, 60)); (await cookies()).set("slow", "1"); }`,
    "app/slow/page.tsx": `import { Suspense } from "react";
import { after } from "next/server";
import Mark from "./mark";
async function Late() { await new Promise((done) => setTimeout(done, 60)); return <Mark />; }
export default function Slow() { after(() => console.log("返したあと")); return <Suspense fallback="待ち"><Late /></Suspense>; }`,
    "app/slow/mark.tsx": `"use client"; export default function Mark() { return <b>届いた</b>; }`,
  };
  const texts = (s: ReturnType<typeof serve>) => s.logs().flatMap((e) => (e.kind === "console" ? [e.text] : []));

  it.each([
    ["route.ts", { url: "/api/slow" }],
    ["proxyが直接返す応答", { url: "/blocked" }],
    ["Server Action", { url: "/", via: "action", method: "POST", action: "app/actions.ts#save", body: "[]" }],
    ["ページ", { url: "/slow" }],
  ] as const)("%sの、頭・本文・Cookieを送らない", async (_, request) => {
    const s = serve(files);
    s.ask(request);
    await pause(30);
    s.abort("r1");
    // 止める前に送り終えた分は、数えない
    await pause(5);
    const before = s.of("r1").length;
    await pause(120);
    expect(s.of("r1").slice(before)).toEqual([]);
    // やめなければ、同じ頼み方で届く
    s.ask({ ...request, id: "r2" });
    const { head } = await s.answer("r2");
    if (request.url !== "/slow") expect(head.cookies).toEqual([{ name: "slow", value: "1" }]);
  });

  it("やめたあともafterは動き、proxyで待っていた分は、その先へ進まない", async () => {
    const s = serve(files);
    s.ask({ id: "r1", url: "/api/slow" });
    s.ask({ id: "r2", url: "/slow" });
    s.ask({ id: "r3", url: "/late" });
    await pause(30);
    for (const id of ["r1", "r2", "r3"]) s.abort(id);
    await pause(150);
    expect(texts(s)).toEqual(["返したあと", "返したあと"]);
    // 記録の見出しも、「途中でやめた」のまま
    for (const url of ["/api/slow", "/slow", "/late"]) expect(s.patches(url)).toEqual([{ text: "aborted" }]);
  });
});

describe("フォントのCSS", () => {
  const layout = `import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja" className={inter.variable}><body><Link href="/a">a</Link>{children}</body></html>;
}`;
  const css = (l: Lab) => [...l.document().querySelectorAll("style")].map((style) => style.textContent).join("\n");
  const firstHtml = (l: Lab) => l.state().delivered.html.map(({ text }) => text).join("");

  it("はじめのリクエストから、layoutとページのフォントが入っている", async () => {
    const l = await open({
      "app/layout.tsx": layout,
      "app/page.tsx": `import { Lora } from "next/font/google";
const lora = Lora({ subsets: ["latin"] });
export default function Home() { return <h1 className={lora.className}>top</h1>; }`,
    });
    expect(firstHtml(l)).toContain(".__variable_inter{--font-inter:");
    expect(firstHtml(l)).toContain(".__className_lora{font-family:");
  });

  it("'use client'のファイルで使うフォントも、はじめのHTMLに入っている", async () => {
    const l = await open({
      "app/page.tsx": `import Title from "./title"; export default function Home() { return <Title />; }`,
      "app/title.tsx": `"use client";
import { Lora } from "next/font/google";
const lora = Lora({ subsets: ["latin"] });
export default function Title() { return <h1 className={lora.className}>top</h1>; }`,
    });
    expect(l.state().problems).toEqual([]);
    expect(firstHtml(l)).toContain(".__className_lora{font-family:");
  });

  it("リンクで移った先のページのフォントが届き、書き換えると前の分は残らない", async () => {
    const page = (options: string) => `import { Lora } from "next/font/google";
const lora = Lora({ subsets: ["latin"]${options} });
export default function A() { return <h1 className={lora.className}>A</h1>; }`;
    const l = await open({ "app/layout.tsx": layout, "app/a/page.tsx": page(`, variable: "--font-lora"`) });
    expect(css(l)).not.toContain("lora");
    await l.run({ click: "a" });
    expect(css(l)).toContain("--font-lora");
    await l.run({ edit: { "app/a/page.tsx": page("") } });
    expect(css(l)).toContain(".__className_lora{");
    expect(css(l)).not.toContain("--font-lora");
  });
});

describe("Xのカードのmetadata", () => {
  const page = (metadata: string) => `export const metadata = ${metadata}; export default function Page() { return <p>x</p>; }`;
  const tags = (l: Lab) =>
    [...l.document().querySelectorAll(`meta[name^="twitter:"]`)].map((m) => `${m.getAttribute("name")?.slice(8)}=${m.getAttribute("content")}`);

  it("twitter.imagesからタグを作り、cardを省くと、画像があれば大きなカードになる", async () => {
    const l = await open({
      "app/page.tsx": page(`{ title: "題", description: "説明", twitter: { images: ["/card.png", { url: "/b.png", alt: "B", width: 10, height: 20 }] } }`),
    });
    expect(tags(l)).toEqual([
      "card=summary_large_image", "title=題", "description=説明",
      "image=http://localhost:3000/card.png", "image=http://localhost:3000/b.png", "image:alt=B", "image:width=10", "image:height=20",
    ]);
  });

  it("twitter.imagesが無ければ、openGraphの画像を使う。URLはmetadataBaseで補う", async () => {
    const l = await open({
      "app/page.tsx": page(`{ metadataBase: new URL("https://example.com"), openGraph: { title: "題", images: "/og.png" } }`),
      "app/a/page.tsx": page(`{ metadataBase: new URL("https://example.com"), openGraph: { images: "/og.png" }, twitter: { title: "別の題" } }`),
      "app/b/page.tsx": page(`{ openGraph: { images: "/og.png" }, twitter: { card: "summary", title: "題", images: "/card.png" } }`),
    });
    expect(tags(l)).toEqual(["card=summary_large_image", "title=題", "image=https://example.com/og.png"]);
    await l.run({ go: "/a" });
    // twitterを書いたときのcardは、twitter自身の画像があるかで決まる
    expect(tags(l)).toEqual(["card=summary", "title=別の題", "image=https://example.com/og.png"]);
    await l.run({ go: "/b" });
    expect(tags(l)).toEqual(["card=summary", "title=題", "image=http://localhost:3000/card.png"]);
  });
});
