// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { NextSample } from "../core/types";
import { openLab, type Lab } from "./harness";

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
    files: { "app/layout.tsx": LAYOUT, ...files },
    missions: [],
    answer: {},
    ...rest,
  }));
afterEach(() => lab?.close());

const lines = (l: Lab, ...kinds: string[]) =>
  l.state().log.filter((e) => kinds.includes(e.kind)).map((e) => [e.kind, e.name ?? e.text ?? e.url, e.cache].filter(Boolean).join(":"));

const API = {
  url: "https://api.example.com/count",
  label: "数",
  delay: 200,
  reply: (_: unknown, count: number) => ({ json: { n: count } }),
};

describe("Server Actions", () => {
  const todos = {
    "lib/todos.ts": `export const todos = ["牛乳"];`,
    "app/actions.ts": `"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { todos } from "@/lib/todos";
export async function add(formData: FormData) {
  todos.push(String(formData.get("title")));
  revalidatePath("/");
}
export async function addQuietly(formData: FormData) { todos.push(String(formData.get("title"))); }
export async function check(prev: string, formData: FormData) {
  return formData.get("title") ? "保存しました" : "題が空です";
}
export async function login() { (await cookies()).set("user", "hana"); redirect("/a"); }`,
    "app/page.tsx": `import { todos } from "@/lib/todos";
import { add, addQuietly, login } from "./actions";
export default function Page() {
  async function clear() { "use server"; todos.length = 0; const { revalidatePath } = await import("next/cache"); revalidatePath("/"); }
  return <main><ul>{todos.map((t) => <li key={t}>{t}</li>)}</ul>
    <form action={add}><input id="t" name="title" defaultValue="卵" /><button>追加</button><button formAction={addQuietly}>静かに追加</button></form>
    <form action={clear}><button>全部消す</button></form>
    <form action={login}><button>ログイン</button></form></main>;
}`,
    "app/a/page.tsx": `import { cookies } from "next/headers";
export default async function A() { return <p>{(await cookies()).get("user")?.value ?? "ゲスト"}さん</p>; }`,
  };

  it("revalidatePathを呼ぶと画面が新しくなり、呼ばないと変わらない", async () => {
    const l = await open(todos);
    expect(l.state().problems).toEqual([]);
    await l.run({ click: "追加" });
    expect(l.state().text).toContain("牛乳 卵");
    expect(lines(l, "action", "revalidate", "render").slice(2)).toEqual([
      "action:add", "revalidate:add", "render:RootLayout", "render:Page",
    ]);
    await l.run({ fill: "#t", value: "パン" });
    await l.run({ click: "静かに追加" });
    expect(l.state().text).not.toContain("パン");
    await l.run({ reload: true });
    expect(l.state().text).toContain("パン");
  });

  it("部品の中に書いた関数と、redirectとCookie", async () => {
    const l = await open(todos);
    await l.run({ click: "全部消す" });
    expect(l.state().text).not.toContain("牛乳");
    await l.run({ click: "ログイン" });
    expect(l.state().url).toBe("/a");
    expect(l.state().text).toContain("hanaさん");
    expect(l.state().cookies).toEqual({ user: "hana" });
    await l.run({ reload: true });
    expect(l.state().text).toContain("hanaさん");
  });

  it("returnのあとに書いた関数は、formに渡すときにはまだundefinedになる", async () => {
    const l = await open({
      "app/page.tsx": `let count = 0;
export default function Page() {
  return <form action={save}><b>{count}回</b><button>保存</button></form>;
  async function save() { "use server"; count++; }
}`,
    });
    expect(l.state().problems).toEqual([]);
    await l.run({ click: "保存" });
    expect(l.state()).toMatchObject({ url: "/?", problems: [] });
    expect(l.state().text).toContain("0回");
    expect(lines(l, "action")).toEqual([]);
  });

  it("useActionStateとuseFormStatusで、結果と送信中を出す", async () => {
    const l = await open({
      ...todos,
      "app/page.tsx": `import Form from "./form"; export default function Page() { return <Form />; }`,
      "app/form.tsx": `"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { check } from "./actions";
function Send() { const { pending } = useFormStatus(); return <button disabled={pending}>送る</button>; }
export default function Form() {
  const [message, action] = useActionState(check, "");
  return <form action={action}><input id="t" name="title" /><Send /><p role="status">{message}</p></form>;
}`,
    });
    await l.run({ click: "送る" });
    expect(l.state().text).toContain("題が空です");
    await l.run({ fill: "#t", value: "卵" });
    await l.run({ click: "送る" });
    expect(l.state().text).toContain("保存しました");
    expect(l.state().problems).toEqual([]);
    expect(lines(l, "render")).toEqual(["render:RootLayout", "render:Page"]);
  });

  it("表示中のCookieの書き換えは、誤りとして知らせる", async () => {
    const l = await open({ "app/page.tsx": `import { cookies } from "next/headers";
export default async function Page() { (await cookies()).set("a", "1"); return null; }` });
    expect(l.state().problems.map((p) => [p.code, p.file, p.line])).toEqual([["cookies-in-render", "app/page.tsx", 2]]);
  });
});

describe("Route Handlers", () => {
  const files = {
    "app/page.tsx": `import Loader from "./loader"; export default function Page() { return <Loader />; }`,
    "app/loader.tsx": `"use client";
import { useState } from "react";
export default function Loader() {
  const [text, setText] = useState("まだ");
  const send = async () => {
    const r = await fetch("/api/posts?tag=a", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "新しい記事" }) });
    setText(r.status + (await r.json()).title);
  };
  return <div><button onClick={send}>送る</button><p>{text}</p></div>;
}`,
    "app/api/posts/route.ts": `import { NextResponse, type NextRequest } from "next/server";
export async function GET(request: NextRequest) {
  return NextResponse.json({ tag: request.nextUrl.searchParams.get("tag"), from: request.headers.get("x-from") });
}
export async function POST(request: Request) {
  const body = await request.json();
  const response = NextResponse.json({ title: body.title }, { status: 201 });
  response.cookies.set("last", body.title);
  return response;
}`,
    "app/api/posts/[id]/route.ts": `export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id === "0") return;
  return new Response("記事" + id, { headers: { "Set-Cookie": "seen=1; Path=/" } });
}`,
  };

  it("ブラウザの部品から呼び、URLを開いても返事を見られる", async () => {
    const l = await open(files);
    await l.run({ click: "送る" });
    expect(l.state().text).toContain("201新しい記事");
    expect(l.state().cookies).toEqual({ last: "新しい記事" });
    await l.run({ go: "/api/posts?tag=b" });
    expect(l.state().text).toBe(`{"tag":"b","from":null}`);
    await l.run({ go: "/api/posts/7" });
    expect(l.state().text).toBe("記事7");
    expect(l.state().cookies.seen).toBe("1");
    expect(lines(l, "handler")).toEqual(["handler:POST", "handler:GET", "handler:GET"]);
  });

  it("返事を忘れた関数を知らせる", async () => {
    const l = await open(files);
    await l.run({ go: "/api/posts/0" });
    expect(l.state().status).toBe(500);
    expect(l.state().problems.map((p) => [p.code, p.file])).toEqual([["handler-no-response", "app/api/posts/[id]/route.ts"]]);
  });
});

describe("proxy", () => {
  const files = {
    "app/page.tsx": `export default function Page() { return <h1>Top</h1>; }`,
    "app/login/page.tsx": `export default function Login() { return <h1>Login</h1>; }`,
    "app/a/page.tsx": `import { headers } from "next/headers"; export default async function A() { return <h1>A{(await headers()).get("x-user")}</h1>; }`,
    "proxy.ts": `import { NextResponse, type NextRequest } from "next/server";
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/old") return NextResponse.rewrite(new URL("/", request.url));
  if (pathname === "/loop") return NextResponse.redirect(new URL("/loop", request.url));
  if (!request.cookies.has("user")) return NextResponse.redirect(new URL("/login?from=" + pathname, request.url));
  const headers = new Headers(request.headers);
  headers.set("x-user", request.cookies.get("user")!.value);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ["/a/:path*", "/old", "/loop"] };`,
    "app/api/in/route.ts": `import { cookies } from "next/headers"; export async function GET() { (await cookies()).set("user", "hana"); return Response.json({ ok: true }); }`,
  };

  it("matcherに合うURLだけで動き、移動・書き換え・見出しの追加ができる", async () => {
    const l = await open(files);
    expect(lines(l, "proxy")).toEqual([]);
    await l.run({ click: "a" });
    expect(l.state().url).toBe("/login?from=/a");
    expect(l.state().text).toContain("Login");
    await l.run({ go: "/a" });
    expect(l.state().url).toBe("/login?from=/a");
    await l.run({ go: "/old" });
    expect(l.state()).toMatchObject({ url: "/old", status: 200 });
    expect(l.state().text).toContain("Top");
    await l.run({ go: "/api/in" });
    await l.run({ go: "/a" });
    expect(l.state().text).toContain("Ahana");
    await l.run({ go: "/loop" });
    expect(l.state().problems.map((p) => p.code)).toEqual(["too-many-redirects"]);
  });
});

const CONFIG = { "next.config.ts": `import type { NextConfig } from "next";
const nextConfig: NextConfig = { cacheComponents: true };
export default nextConfig;` };

describe("use cache", () => {
  const files = {
    ...CONFIG,
    "lib/data.ts": `import { cacheLife, cacheTag } from "next/cache";
export async function getCount(kind: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("count");
  const r = await fetch("https://api.example.com/count");
  return { kind, n: (await r.json()).n as number, at: new Date(0) };
}`,
    "app/page.tsx": `import { getCount } from "@/lib/data";
import { up, soon } from "./actions";
async function Card() {
  "use cache";
  return <b>{(await getCount("card")).n}</b>;
}
export default async function Page() {
  const { n, at } = await getCount("page");
  return <main>{n}番{at.getTime()}<Card /><form action={up}><button>すぐ</button></form><form action={soon}><button>あとで</button></form></main>;
}`,
    "app/actions.ts": `"use server";
import { revalidateTag, updateTag } from "next/cache";
export async function up() { updateTag("count"); }
export async function soon() { revalidateTag("count", "max"); }`,
  };

  it("引数ごとに残し、updateTagでは新しい値を、revalidateTagでは古い値を先に出す", async () => {
    const l = await open(files, { apis: [API] });
    expect(l.state().problems).toEqual([]);
    expect(l.state().text).toContain("1番02");
    await l.run({ reload: true });
    expect(l.state().text).toContain("1番02");
    expect(lines(l, "cache")).toEqual(["cache:getCount:miss", "cache:Card:miss", "cache:getCount:miss", "cache:getCount:hit", "cache:Card:hit"]);
    await l.run({ click: "すぐ" });
    expect(l.state().text).toContain("3番04");
    await l.run({ click: "あとで" });
    expect(l.state().text).toContain("3番04");
    // 開いている画面は作り直さない。次に開いたときに古い値を出しながら、裏で新しい値を用意する
    await l.run({ reload: true });
    expect(l.state().text).toContain("3番04");
    await l.run({ reload: true });
    expect(l.state().text).toContain("5番0");
  });

  it("updateTagのあとにrevalidateTagを呼んでも、捨てた値は出さない", async () => {
    const l = await open(
      {
        "next.config.ts": `export default { cacheComponents: true };`,
        "app/page.tsx": `import { cacheTag, revalidateTag, updateTag } from "next/cache";
let count = 0;
async function read() { "use cache"; cacheTag("n"); count++; return count; }
export default async function Page() {
  async function both() { "use server"; updateTag("n"); revalidateTag("n", "max"); }
  return <form action={both}><b>{await read()}番</b><button>両方</button></form>;
}`,
      },
    );
    expect(l.state().text).toContain("1番");
    await l.run({ click: "両方" });
    expect(l.state().text).toContain("2番");
    await l.run({ reload: true });
    expect(l.state().text).toContain("2番");
  });

  it("関数の外側の値が違えば、別の結果として残す", async () => {
    const l = await open({
      "next.config.ts": `export default { cacheComponents: true };`,
      "app/page.tsx": `export default function Page() { return <p>top</p>; }`,
      "app/items/[slug]/page.tsx": `let runs = 0;
export default async function Item({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = { name: slug.toUpperCase() };
  async function read() { "use cache"; runs++; return slug + runs; }
  const greet = async (n: number) => { "use cache"; runs++; return user.name + n + runs; };
  return <p>{await read()} {await greet(1)} {await greet(2)}</p>;
}
export function generateStaticParams() { return [{ slug: "a" }]; }`,
    });
    const shown = async (url: string) => {
      await l.run({ go: url });
      return l.state().text.replace("home a ", "");
    };
    expect(await shown("/items/a")).toBe("a1 A12 A23");
    expect(await shown("/items/b")).toBe("b4 B15 B26");
    expect(await shown("/items/a")).toBe("a1 A12 A23");
  });

  it("時計を進めると、期限のあとに作り直す", async () => {
    const l = await open({ ...files, "app/page.tsx": `import { getCount } from "@/lib/data"; export default async function Page() { return <main>{(await getCount("p")).n}番</main>; }` }, { apis: [API] });
    await l.run({ clock: 61 });
    await l.run({ reload: true });
    expect(l.state().text).toContain("1番");
    await l.run({ reload: true });
    expect(l.state().text).toContain("2番");
  });

  it("Suspenseの外で毎回変わるデータを待つと、開発中に知らせる", async () => {
    const l = await open({ ...CONFIG, "app/page.tsx": `import { cookies } from "next/headers";
export default async function Page() { return <p>{(await cookies()).size}</p>; }` });
    await l.settle();
    expect(l.state().problems.map((p) => [p.code, p.file])).toEqual([["blocking-route", "app/page.tsx"]]);
    expect(l.state().text).toContain("0");
  });
});

describe("next build", () => {
  const files = {
    "app/page.tsx": `export default function Page() { return <h1>Top</h1>; }`,
    "app/a/page.tsx": `export default async function A() { const r = await fetch("https://api.example.com/count", { next: { revalidate: 60 } }); return <h1>{(await r.json()).n}番</h1>; }`,
    "app/me/page.tsx": `import { cookies } from "next/headers"; export default async function Me() { return <h1>{(await cookies()).size}個</h1>; }`,
    "app/blog/[slug]/page.tsx": `export function generateStaticParams() { return [{ slug: "one" }, { slug: "two" }]; }
export default async function Post({ params }: { params: Promise<{ slug: string }> }) { return <h1>{(await params).slug}</h1>; }`,
    "app/api/x/route.ts": `export async function GET() { return Response.json({}); }`,
  };

  it("前もって作れる画面と、毎回作る画面に分かれる", async () => {
    const l = await open(files, { mode: "production", apis: [API] });
    expect(l.state().build?.map((r) => [r.path, r.kind, r.revalidate, r.expire].filter(Boolean).join(" "))).toEqual([
      "/ static", "/a static 1m 1y", "/api/x dynamic", "/blog/one static", "/blog/two static", "/me dynamic",
    ]);
    const before = lines(l, "render").length;
    await l.run({ go: "/blog/one" });
    expect(l.state().text).toContain("one");
    expect(lines(l, "render").length).toBe(before);
    await l.run({ go: "/me" });
    expect(lines(l, "render").slice(before)).toEqual(["render:RootLayout", "render:Me"]);
  });

  it("期限を過ぎると、はじめの人には古い画面を返し、裏で作り直す（ISR）", async () => {
    const l = await open(files, { mode: "production", apis: [API] });
    await l.run({ clock: 61 });
    await l.run({ go: "/a" });
    expect(l.state().text).toContain("1番");
    await l.run({ reload: true });
    expect(l.state().text).toContain("2番");
    expect(l.state().problems).toEqual([]);
  });

  it("書き換えは、作り直すまで届かない", async () => {
    const l = await open(files, { mode: "production", apis: [API] });
    await l.run({ edit: { "app/page.tsx": `export default function Page() { return <h1>新しい</h1>; }` } });
    await l.run({ reload: true });
    expect(l.state().text).toContain("Top");
    await l.run({ build: true });
    expect(l.state().text).toContain("新しい");
  });

  it("Cache Componentsでは、待たずに出せる所を先に返し、残りをあとから届ける", async () => {
    const l = await open(
      {
        ...CONFIG,
        "app/page.tsx": `import { Suspense } from "react";
import { cookies } from "next/headers";
async function getCount() { "use cache"; return (await (await fetch("https://api.example.com/count")).json()).n; }
async function User() { const c = await cookies(); await new Promise((r) => setTimeout(r, 60)); return <p>{c.get("u")?.value ?? "ゲスト"}</p>; }
export default async function Page() { return <main><h1>商品{await getCount()}</h1><Suspense fallback={<p>読み込み中</p>}><User /></Suspense></main>; }`,
      },
      { mode: "production", apis: [API] },
    );
    expect(l.state().problems).toEqual([]);
    expect(l.state().build?.map((r) => `${r.path} ${r.kind}`)).toEqual(["/ partial"]);
    const { html } = l.state().delivered;
    expect(html[0].text).toContain("商品");
    expect(html[0].text).toContain("読み込み中");
    expect(html[0].text).not.toContain("ゲスト");
    expect(l.state().text.split(" ")).toEqual(["home", "a", "商品1", "ゲスト"]);
    expect(l.state().delivered.hydratedAt).toBeGreaterThan(0);
  });

  it("Suspenseの外で待つと、ビルドが止まる", async () => {
    const l = await open({ ...CONFIG, "app/page.tsx": `import { headers } from "next/headers";
export default async function Page() { return <p>{(await headers()).get("host")}</p>; }` }, { mode: "production" });
    expect(l.state().problems.map((p) => p.code)).toEqual(["blocking-route"]);
  });
});

describe("画像・見た目・設定", () => {
  it("next/image、CSS Modules、フォント、環境変数", async () => {
    const l = await open(
      {
        "app/page.tsx": `import Image from "next/image";
import { Inter } from "next/font/google";
import hero from "../public/hero.png";
import styles from "./page.module.css";
import "./globals.css";
import Env from "./env";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
export const metadata = { title: { absolute: "題" }, description: "説明", openGraph: { images: ["/og.png"] } };
export default function Page() { return <main className={styles.card + " " + inter.className}><Image src="/hero.png" alt="景色" width={300} height={200} /><Image src={hero} alt="b" priority /><Env secret={process.env.SECRET} /></main>; }`,
        "app/page.module.css": `.card { color: red; }`,
        "app/globals.css": `body { margin: 0; }`,
        "app/env.tsx": `"use client"; export default function Env({ secret }: { secret?: string }) { return <p>{secret}|{process.env.NEXT_PUBLIC_SITE}</p>; }`,
        ".env.local": `SECRET=himitsu\nNEXT_PUBLIC_SITE="公開"`,
      },
      { assets: { "/hero.png": { width: 1600, height: 900, kb: 800, label: "景色" } } },
    );
    expect(l.state().problems).toEqual([]);
    expect(l.state().text).toContain("himitsu|公開");
    const image = l.document().querySelector("img");
    expect(image?.getAttribute("srcset")).toMatch(/^blob:\S+ 1x, blob:\S+ 2x$/);
    expect(l.state().html).toContain("/_next/image?url=%2Fhero.png&amp;w=384&amp;q=75 1x");
    expect(l.state().html).toMatch(/class="page_card__\w+ __className_inter"/);
    expect(l.state().html).toContain("body { margin: 0; }");
    expect(l.state().html).toContain('content="http://localhost:3000/og.png"');
    expect(l.state().title).toBe("題");
  });

  it("公開していない環境変数は、ブラウザに届かないが、ブラウザの部品の画面に書くと、最初のHTMLに値が出る", async () => {
    const l = await open({
      "app/page.tsx": `import Env from "./env"; export default function Page() { return <Env />; }`,
      "app/env.tsx": `"use client";
import { useState } from "react";
export default function Env() {
  const [read, setRead] = useState("");
  return <button onClick={() => setRead(String(process.env.SECRET))}>{process.env.SECRET ?? "なし"}/{read}</button>;
}`,
      ".env.local": "SECRET=himitsu",
    });
    expect(l.state().delivered.html.map(({ text }) => text).join("")).toContain("himitsu");
    expect(l.state().problems.map(({ code }) => code)).toEqual(["hydration"]);
    expect(l.state().text).toContain("なし/");
    await l.run({ click: "なし/" });
    expect(l.state().text).toContain("なし/undefined");
  });

  it("許していない置き場所の画像を知らせる", async () => {
    const page = `import Image from "next/image";
export default function Page() { return <Image src="https://img.example.com/a.png" alt="" width={10} height={10} />; }`;
    const l = await open({ "app/page.tsx": page });
    expect(l.state().problems[0]?.code).toBe("image-host");
    await l.run({ edit: { "next.config.ts": `export default { images: { remotePatterns: [new URL("https://img.example.com/**")] } };` } });
    expect(l.state().problems).toEqual([]);
  });
});
