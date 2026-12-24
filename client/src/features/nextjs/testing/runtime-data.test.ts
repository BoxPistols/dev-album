// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { NextSample } from "../core/types";
import { openLab, type Lab } from "./harness";

/** データの取得・キャッシュ・ファイルの書き換えが、本物のNext.js 16.5.3と同じ結果になるか */

const LAYOUT = `export default function RootLayout({ children }: { children: React.ReactNode }) {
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
    ...rest,
  }));
afterEach(() => lab?.close());

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const codes = (l: Lab) => l.state().problems.map(({ code, message }) => `${code}: ${message}`);
const caches = (l: Lab) => l.state().log.filter(({ kind }) => kind === "cache").map(({ name, cache }) => `${name}:${cache}`);

describe("サーバーのfetch", () => {
  it("本文を持てない状態コードの返事を受け取れる", async () => {
    const l = await open(
      {
        "app/page.tsx": `export default async function P() {
  const all = await Promise.all([204, 205, 304].map((s) => fetch("https://api.example.com/empty/" + s, { method: "DELETE" })));
  return <p>{all.map((r) => r.status + ":" + String(r.body)).join(" ")}</p>;
}`,
      },
      {
        apis: [
          {
            url: "https://api.example.com/empty/*",
            label: "本文の無い返事",
            delay: 0,
            reply: ({ url }) => ({ status: Number(url.split("/").at(-1)), json: null }),
          },
        ],
      },
    );
    expect(codes(l)).toEqual([]);
    expect(l.state().text).toBe("204:null 205:null 304:null");
  });

  it("Requestで渡した本文と見出しを引き継ぎ、2つ目の引数で上書きできる", async () => {
    const l = await open(
      {
        "app/api/echo/route.ts": `export async function POST(request: Request) {
  return Response.json({ n: (await request.json()).n, a: request.headers.get("x-a"), b: request.headers.get("x-b") });
}`,
        "app/page.tsx": `const make = (url: string) => new Request(url, { method: "POST", body: JSON.stringify({ n: 1 }), headers: { "x-a": "a" } });
export default async function P() {
  const echo = "http://localhost:3000/api/echo";
  const read = async (response: Response) => Object.values(await response.json()).join("/");
  const out = await read(await fetch(make("https://api.example.com/save")));
  return <p>{await read(await fetch(make(echo)))} {await read(await fetch(make(echo), { headers: { "x-b": "b" } }))} {await read(await fetch(make(echo), { body: '{"n":2}' }))} {out}</p>;
}`,
      },
      { apis: [{ ...COUNT, url: "https://api.example.com/save", reply: ({ method, body }) => ({ json: { method, body: JSON.stringify(body) } }) }] },
    );
    expect(codes(l)).toEqual([]);
    expect(l.state().text).toBe(`1/a/ 1//b 2/a/ POST/{"n":1}`);
  });

  it("Requestに書いたcacheに従う", async () => {
    const l = await open(
      {
        "app/page.tsx": `export default async function P() {
  return <p>{(await (await fetch(new Request("https://api.example.com/count", { cache: "force-cache" }))).json()).n}番</p>;
}`,
      },
      { apis: [COUNT] },
    );
    await l.run({ reload: true });
    expect(l.state().text).toBe("1番");
  });
});

describe('"use cache"の結果', () => {
  it("undefinedとnull、項目の有無を、違う引数として残す", async () => {
    const l = await open({
      ...CONFIG,
      "app/page.tsx": `let n = 0;
async function get(value?: unknown) { "use cache"; return typeof value + ++n; }
export default async function P() {
  return <p>{await get(undefined)} {await get(null)} {await get()} {await get({ a: undefined })} {await get({})} {await get(NaN)} {await get(null)} {await get({})}</p>;
}`,
    });
    expect(codes(l)).toEqual([]);
    expect(l.state().text).toBe("undefined1 object2 undefined3 object4 object5 number6 object2 object5");
  });

  it("文字にできないバイトの違いも、違う引数として残す", async () => {
    const l = await open({
      ...CONFIG,
      "app/page.tsx": `async function first(bytes: Uint8Array) { "use cache"; return bytes[0]; }
export default async function P() { return <p>{await first(new Uint8Array([128]))} {await first(new Uint8Array([129]))}</p>; }`,
    });
    expect(codes(l)).toEqual([]);
    expect(l.state().text).toBe("128 129");
  });

  it("ページに付けたときは、paramsの中身ごとに残す", async () => {
    const l = await open({
      ...CONFIG,
      "app/blog/[slug]/page.tsx": `let n = 0;
export default async function P({ params }: { params: Promise<{ slug: string }> }) { "use cache"; const { slug } = await params; return <p>{slug}{++n}</p>; }`,
    });
    await l.run({ go: "/blog/a" });
    expect(l.state().text).toBe("a1");
    await l.run({ go: "/blog/b" });
    expect(l.state().text).toBe("b2");
    await l.run({ go: "/blog/a" });
    expect(l.state().text).toBe("a1");
  });

  it("ページに付けたとき、searchParamsを待つと間違いになる", async () => {
    const l = await open({ ...CONFIG, "app/s/page.tsx": `"use cache"; export default async function P({ searchParams }: { searchParams: Promise<{ q: string }> }) { return <p>{(await searchParams).q}</p>; }` });
    await l.run({ go: "/s?q=a" });
    expect(l.state().status).toBe(500);
    expect(l.state().problems.map(({ code, file }) => [code, file])).toEqual([["dynamic-in-cache", "app/s/page.tsx"]]);
  });

  it("ほかの部品に渡したsearchParamsは、中身ごとに残す", async () => {
    const l = await open({
      ...CONFIG,
      "app/s/page.tsx": `import { Suspense } from "react";
let count = 0;
type Props = { searchParams: Promise<{ q: string }> };
async function List({ searchParams }: Props) { "use cache"; return <b>{(await searchParams).q}{++count}</b>; }
export default function P({ searchParams }: Props) { return <Suspense fallback="待ち"><List searchParams={searchParams} /></Suspense>; }`,
    });
    const seen: string[] = [];
    for (const q of ["a", "b", "a"]) {
      await l.run({ go: `/s?q=${q}` });
      seen.push(l.state().text);
    }
    expect(seen).toEqual(["a1", "b2", "a1"]);
    expect(codes(l)).toEqual([]);
  });

  const TAGGED = {
    ...CONFIG,
    "lib/count.ts": `import { cacheTag } from "next/cache";
export async function getCount() { "use cache"; cacheTag("n"); return (await (await fetch("https://api.example.com/count")).json()).n as number; }`,
    "app/api/mark/route.ts": `import { revalidateTag } from "next/cache";
export async function POST(request: Request) { revalidateTag("n", request.url.endsWith("max") ? "max" : { expire: 0 }); return new Response("ok"); }`,
    "lib/buttons.tsx": `"use client"; const mark = (kind: string) => void fetch("/api/mark?" + kind, { method: "POST" });
export function Buttons() { return <><button onClick={() => mark("now")}>捨てる</button><button onClick={() => mark("max")}>古くする</button></>; }`,
    "app/page.tsx": `import { Suspense } from "react"; import { revalidateTag } from "next/cache"; import { cookies } from "next/headers"; import { Buttons } from "@/lib/buttons"; import { getCount } from "@/lib/count";
async function Count() { return <b>{await getCount()}番</b>; }
export default function P() {
  async function write() { "use server"; revalidateTag("n", "max"); (await cookies()).set("a", "1"); }
  return <main><Suspense fallback="待ち"><Count /></Suspense><Buttons /><form action={write}><button>書く</button></form></main>;
}`,
  };
  const shown = (l: Lab) => l.document().querySelector("b")?.textContent;

  it("計算の途中で捨てたタグの値は、次に開いたときに作り直す", async () => {
    const l = await open(TAGGED, { apis: [{ ...COUNT, delay: 6000 }] });
    await l.run({ click: "捨てる" });
    l.session.reload();
    await pause(150);
    [...l.document().querySelectorAll("button")].find((b) => b.textContent === "捨てる")?.click();
    await l.settle();
    expect(shown(l)).toBe("2番");
    await l.run({ reload: true });
    expect(shown(l)).toBe("3番");
  });

  it("別のリクエストで付いた印は、あとの物に従う。同じ操作の中では、いつも新しい値になる", async () => {
    const l = await open(TAGGED, { apis: [COUNT] });
    await l.run({ click: "捨てる" });
    await l.run({ click: "古くする" });
    await l.run({ reload: true });
    expect(shown(l)).toBe("1番");
    await l.run({ reload: true });
    expect(shown(l)).toBe("2番");
    // Cookieを変えたので画面を作り直す。自分が古くした値は使わない
    await l.run({ click: "書く" });
    expect(shown(l)).toBe("3番");
  });

  it("サーバーのファイルを書き換えると作り直し、ブラウザの部品だけなら残る", async () => {
    const page = (text: string) => `import { get } from "@/lib/data"; import { Mark } from "@/components/mark";
export default async function P() { return <p>{await get()}{await get()} ${text} <Mark /></p>; }`;
    const data = (text: string) => `let n = 0; export async function get() { "use cache"; return "${text}" + ++n; }`;
    const mark = (text: string) => `"use client"; export function Mark() { return <b>${text}</b>; }`;
    const l = await open({ ...CONFIG, "lib/data.ts": data("old"), "app/page.tsx": page("x"), "components/mark.tsx": mark("m") });
    expect(l.state().text).toBe("old1old1 x m");
    await l.run({ edit: { "components/mark.tsx": mark("M") } });
    expect(l.state().text).toBe("old1old1 x M");
    await l.run({ edit: { "app/page.tsx": page("y") } });
    expect(l.state().text).toBe("old2old2 y M");
    await l.run({ edit: { "lib/data.ts": data("new") } });
    expect(l.state().text).toBe("new1new1 y M");
  });

  it("書き換える前に始まった計算を、書き換えたあとの結果に混ぜない", async () => {
    const data = (text: string) => `export async function get() { "use cache"; await fetch("https://api.example.com/count"); return "${text}"; }`;
    const l = await open(
      { ...CONFIG, "lib/data.ts": data("old"), "app/a/page.tsx": `import { get } from "@/lib/data"; export default async function P() { return <p>{await get()}</p>; }` },
      { apis: [{ ...COUNT, delay: 6000 }] },
    );
    const { session } = l;
    session.open("/a");
    await pause(120);
    session.setFiles({ ...l.state().files, "lib/data.ts": data("new") });
    await pause(700);
    expect(l.state().text).toBe("new");
    await l.run({ reload: true });
    expect(l.state().text).toBe("new");
    expect(caches(l).at(-1)).toBe("get:hit");
  });

  it("計算が失敗しても、記録の行を閉じる", async () => {
    const l = await open({
      ...CONFIG,
      "app/page.tsx": `async function get() { "use cache"; await new Promise((done) => setTimeout(done, 20)); throw new Error("だめ"); }
export default async function P() { return <p>{await get()}</p>; }`,
    });
    const [entry] = l.state().log.filter(({ kind }) => kind === "cache");
    expect(entry.ms).toBeGreaterThan(0);
    expect(codes(l)).toEqual(["unknown: だめ"]);
  });
});

describe("unstable_cache", () => {
  it("keyを書かなくても、中身の違う関数は別に残し、同じ関数は使い回す", async () => {
    const l = await open({
      "app/page.tsx": `import { unstable_cache } from "next/cache";
const a = unstable_cache(async () => "A");
const b = unstable_cache(async () => "B");
export default async function P() {
  let n = 0;
  const make = () => unstable_cache(async () => "n" + ++n);
  return <p>{await a()}{await b()} {await make()()}{await make()()}</p>;
}`,
    });
    expect(codes(l)).toEqual([]);
    expect(l.state().text).toBe("AB n1n1");
  });

  it("ほかのファイルを書き換えても残り、関数を書き換えると作り直す", async () => {
    const data = (text: string) => `import { unstable_cache } from "next/cache"; let n = 0; export const get = unstable_cache(async () => "${text}" + ++n);`;
    const page = (text: string) => `import { get } from "@/lib/data"; export default async function P() { return <p>{await get()} ${text}</p>; }`;
    const l = await open({ "lib/data.ts": data("old"), "app/page.tsx": page("x") });
    await l.run({ edit: { "app/page.tsx": page("y") } });
    expect(l.state().text).toBe("old1 y");
    await l.run({ edit: { "lib/data.ts": data("new") } });
    expect(l.state().text).toBe("new1 y");
  });
});

describe("cookies()", () => {
  it("sizeは画面を作るときだけ読める。書き込める場所では、本物と同じくundefinedになる", async () => {
    const l = await open({
      "app/api/size/route.ts": `import { cookies } from "next/headers";
export async function GET() { const store = await cookies(); store.set("a", "1"); return Response.json([String(store.size), store.get("a")?.value]); }`,
      "app/page.tsx": `import { cookies } from "next/headers"; export default async function P() { return <p>{(await cookies()).size}個</p>; }`,
    });
    expect(l.state().text).toBe("0個");
    await l.run({ go: "/api/size" });
    expect(l.state().text).toBe(`["undefined","1"]`);
    await l.run({ go: "/" });
    expect(l.state().text).toBe("1個");
  });
});

describe("ファイルの書き換え", () => {
  it("読み込む先が変わったファイルも動かし直す", async () => {
    const l = await open({
      "lib/value.ts": `export const value = "file";`,
      "lib/value/index.ts": `export const value = "folder";`,
      "app/page.tsx": `import { value } from "@/lib/value"; export default function P() { return <p>{value}</p>; }`,
    });
    expect(l.state().text).toBe("file");
    await l.run({ edit: { "lib/value.ts": null } });
    expect(l.state().text).toBe("folder");
  });
});

describe("リクエストの見分け", () => {
  it("2つのリクエストが同じPromiseを待っても、.thenの続きは、それぞれのCookieを読む", async () => {
    const l = await open({
      "lib/gate.ts": `let gate: Promise<void> | null = null; export const wait = () => (gate ??= new Promise((done) => setTimeout(done, 80)));`,
      "app/api/who/route.ts": `import { cookies, headers } from "next/headers"; import { wait } from "@/lib/gate";
export function GET() { return wait().then(async () => Response.json((await headers()).get("x-name"))); }`,
      "app/page.tsx": `import { Ask } from "@/components/ask"; export default function P() { return <Ask />; }`,
      "components/ask.tsx": `"use client"; import { useState } from "react"; export function Ask() { const [t, set] = useState("");
  const one = async (name: string) => (await fetch("/api/who", { headers: { "x-name": name } })).json();
  return <button onClick={async () => set((await Promise.all(["a", "b", "c"].map(one))).join())}>ask {t}</button>; }`,
    });
    await l.run({ click: "ask" });
    expect(l.state().text).toBe("ask a,b,c");
  });
});
