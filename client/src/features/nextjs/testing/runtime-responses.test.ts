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
    for (let i = 0; i < 100 && !of(id).some((m) => m.type === "end"); i++) await pause(10);
    const head = of(id).flatMap((m) => (m.type === "head" ? [m.head] : []));
    return { head: head[0], heads: head.length, body: of(id).map((m) => (m.type === "html" ? m.text : "")).join("") };
  };
  const logs = () => messages.flatMap((m) => (m.type === "log" ? [m.entry] : []));
  /** 記録の見出しに、あとから足した分 */
  const patches = (url: string) => {
    const head = logs().find((entry) => entry.kind === "request" && entry.url === url);
    return messages.flatMap((m) => (m.type === "logged" && m.id === head?.id ? [m.patch] : []));
  };
  return { ask, of, answer, logs, patches, abort: (id: string) => port.send({ type: "abort", id }) };
}

afterEach(() => {
  lab?.close();
  lab = null;
  closeServer();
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
  return <p>出ました</p>;
}`,
    });
    expect(l.state().problems).toEqual([]);
    expect(l.state().text).toContain("出ました");
    expect(l.state().log.filter((e) => e.kind === "console" || e.kind === "error").map((e) => e.text)).toEqual([
      "1n undefined { id: 1, self: [Circular] }",
      "件数 { n: 2, name: '花', list: [ 1, 'a' ], at: 1970-01-01T00:00:00.000Z, save: [Function: save] }",
      "TypeError: boom Map(1) { 'a' => 1 } Set(1) { 2 }",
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
