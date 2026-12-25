// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { MockApi, NextSample } from "../core/types";
import type { FromPage } from "../runtime/protocol";
import { openLab, type Lab } from "./harness";

/** 画面の中の移動が重なったときや、途中で条件が変わったときの動き。本物のNext.js 16.5.3と見比べて決めた */

const LAYOUT = `import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body><nav><Link href="/">home</Link> <Link href="/slow">slow</Link> <Link href="/b">b</Link> <Link href="/none">none</Link></nav>{children}</body></html>;
}`;
const PLAIN = (name: string) => `export default function ${name}() { return <h1>${name}</h1>; }`;

/** 返事まで400ミリ秒かかるAPI（テストでは20倍の速さで進める） */
const SLOW: MockApi = { url: "https://api.example.com/slow", label: "", delay: 8000, reply: (_, count) => ({ json: count }) };

let lab: Lab | null = null;
const open = async (files: Record<string, string>, rest: Partial<NextSample> = {}) =>
  (lab = await openLab({
    id: "test",
    title: "",
    lead: "",
    files: { "app/layout.tsx": LAYOUT, "app/page.tsx": PLAIN("Home"), "app/b/page.tsx": PLAIN("PageB"), ...files },
    missions: [],
    answer: {},
    apis: [SLOW],
    ...rest,
  }));
afterEach(() => lab?.close());

const pause = (ms: number) => new Promise<void>((done) => void setTimeout(done, ms));
const press = (l: Lab, text: string) =>
  [...l.document().querySelectorAll<HTMLElement>("a, button")].find((el) => el.textContent === text)?.click();
const requests = (l: Lab) => l.state().log.filter(({ kind }) => kind === "request").map(({ method, url }) => `${method} ${url}`);
const shown = (l: Lab) => l.state().text.replace("home slow b none ", "");

describe("移動が重なったとき", () => {
  const files = {
    "app/slow/page.tsx": `export default async function Slow() { const r = await fetch("https://api.example.com/slow"); return <h1>PageSlow{await r.json()}</h1>; }`,
  };

  it("あとから押した画面が出たら、前のリクエストが残っていても、待っている表示にしない", async () => {
    const l = await open(files);
    press(l, "slow");
    await pause(60);
    expect(l.state().loading).toBe(true);
    press(l, "b");
    await pause(150);
    expect(l.state()).toMatchObject({ url: "/b", loading: false });
    expect(shown(l)).toBe("PageB");
    await pause(500);
    expect(shown(l)).toBe("PageB");
    // 本物と同じく、前のリクエストもサーバーでは最後まで動く
    expect(l.state().log.find(({ kind, url }) => kind === "request" && url === "/slow")).toMatchObject({ status: 200 });
  });

  it("戻る先を取り直している間に進んだら、あとから届いた前の画面で上書きしない", async () => {
    const l = await open({
      "app/slow/page.tsx": PLAIN("PageSlow"),
      // 画面を作り始める前に待たせると、返事の頭も遅れて届く
      "proxy.ts": `export async function proxy(request: Request) { if (request.url.endsWith("/slow")) await fetch("https://api.example.com/slow"); }`,
      "app/actions.ts": `"use server"; import { revalidatePath } from "next/cache"; export async function touch() { revalidatePath("/"); }`,
      "app/b/page.tsx": `import { touch } from "../actions"; export default function PageB() { return <form action={touch}><h1>PageB</h1><button>touch</button></form>; }`,
    });
    await l.run({ click: "slow" });
    await l.run({ click: "b" });
    // 画面を作り直すと、前に見た画面の写しは捨てられる
    await l.run({ click: "touch" });
    l.session.back();
    await pause(60);
    expect(l.state().url).toBe("/slow");
    l.session.forward();
    await pause(700);
    expect(l.state().url).toBe("/b");
    expect(shown(l)).toContain("PageB");
    expect(l.state()).toMatchObject({ loading: false, restored: true });
    await l.run({ click: "slow" });
    expect(l.state()).toMatchObject({ url: "/slow", restored: false });
  });

  it("Server Actionを待つ間に移動したら、前の画面へ戻さず、いまの画面を取り直す", async () => {
    const l = await open({
      "app/actions.ts": `"use server"; import { revalidatePath } from "next/cache";
export async function slow() { await fetch("https://api.example.com/slow"); revalidatePath("/"); }`,
      "app/page.tsx": `import { slow } from "./actions"; export default function Home() { return <form action={slow}><h1>Home</h1><button>act</button></form>; }`,
    });
    press(l, "act");
    await pause(60);
    press(l, "b");
    await pause(700);
    expect(l.state().url).toBe("/b");
    expect(shown(l)).toBe("PageB");
    expect(requests(l).slice(1)).toEqual(["POST /", "GET /b", "GET /b"]);
  });
});

describe("続けて呼んだとき", () => {
  const files = (run: string) => ({
    "lib/go.tsx": `"use client"; import { useRouter } from "next/navigation"; export function Go() { const router = useRouter(); return <button onClick={() => { ${run} }}>go</button>; }`,
    "app/page.tsx": `import { Go } from "@/lib/go"; export default function Home() { return <Go />; }`,
    "app/api/time/route.ts": `export function GET() { return Response.json({ time: 1 }); }`,
  });

  it("router.push()のすぐあとにrefresh()を呼んでも、移った先を開く", async () => {
    const l = await open(files(`router.push("/b"); router.refresh();`));
    await l.run({ click: "go" });
    expect(l.state()).toMatchObject({ url: "/b", canGoBack: true });
    expect(shown(l)).toBe("PageB");
    expect(requests(l).slice(1)).toEqual(["GET /b", "GET /b"]);
  });

  it("router.replace()でroute.tsを開いても、履歴を増やさない", async () => {
    const l = await open(files(`router.replace("/api/time");`));
    await l.run({ click: "go" });
    expect(l.state()).toMatchObject({ url: "/api/time", canGoBack: false });
  });
});

describe("履歴", () => {
  it("戻る・進むで、状態コードも画面に合わせる", async () => {
    const l = await open({});
    await l.run({ click: "none" });
    expect(l.state().status).toBe(404);
    await l.run({ back: true });
    expect(l.state()).toMatchObject({ url: "/", status: 200 });
    await l.run({ forward: true });
    expect(l.state()).toMatchObject({ url: "/none", status: 404 });
  });

  it.each([
    ["戻る・進む", ["back", "forward"]],
    ["進む・戻る", ["forward", "back"]],
  ] as const)("画面が移り終えたのと同時に%sを続けて押しても、URLの欄と画面がそろう", async (_, buttons) => {
    const l = await open({});
    for (const text of ["b", "none", "b"]) await l.run({ click: text });
    await l.run({ back: true });
    // 移った知らせを画面が送った直後で、枠にはまだ届いていないところで押す
    const view = l.document().defaultView as Window;
    const send = view.postMessage;
    view.postMessage = (data: { message: FromPage }) => {
      send.call(view, data);
      if (data.message.type !== "moved") return;
      view.postMessage = send;
      for (const button of buttons) l.session[button]();
    };
    await l.run({ click: "home" });
    expect(view.postMessage).toBe(send);
    expect(l.state()).toMatchObject({ url: "/none", stale: false, canGoForward: true });
    expect(shown(l)).toContain("404");
    await l.run({ click: "home" });
    expect(l.state()).toMatchObject({ url: "/", stale: false });
    expect(shown(l)).toBe("Home");
  });
});

describe("router.refresh()", () => {
  const REFRESH = `"use client"; import { useRouter } from "next/navigation";
export function Refresh() { const router = useRouter(); return <button onClick={() => router.refresh()}>refresh</button>; }`;
  const GATE = `import { NextResponse, type NextRequest } from "next/server";
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/b" && request.cookies.has("out")) return NextResponse.redirect(new URL("/login", request.url));
}`;
  const files = {
    "proxy.ts": GATE,
    "lib/refresh.tsx": REFRESH,
    "app/b/page.tsx": `import { Refresh } from "@/lib/refresh"; import { Leave } from "@/lib/leave"; export default function PageB() { return <main><h1>PageB</h1><Leave /><Refresh /></main>; }`,
    "lib/leave.tsx": `"use client"; export function Leave() { return <button onClick={() => void fetch("/api/leave", { method: "POST" })}>leave</button>; }`,
    "app/api/leave/route.ts": `import { cookies } from "next/headers"; export async function POST() { (await cookies()).set("out", "1"); return new Response(null, { status: 204 }); }`,
    "app/login/page.tsx": PLAIN("Login"),
  };

  it("取り直した先で別のURLへ移されたら、履歴を増やさずにそこへ移る", async () => {
    const l = await open(files);
    await l.run({ click: "b" });
    await l.run({ click: "leave" });
    await l.run({ click: "refresh" });
    expect(l.state()).toMatchObject({ url: "/login", status: 200, canGoBack: true, canGoForward: false });
    expect(shown(l)).toBe("Login");
    await l.run({ back: true });
    expect(l.state().url).toBe("/");
  });

  it("画面の中の移動が、移し合いで終わらないときは、読み込み直して間違いを出す", async () => {
    const l = await open({
      "proxy.ts": `import { NextResponse, type NextRequest } from "next/server";
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/b" || pathname === "/slow") return NextResponse.redirect(new URL(pathname === "/b" ? "/slow" : "/b", request.url));
}`,
    });
    await l.run({ click: "b" });
    expect(l.state().problems.map(({ code }) => code)).toEqual(["too-many-redirects"]);
  });
});

describe("error.tsxのretry", () => {
  it("取り直した画面が届いたら、エラーの表示から入れ替わる", async () => {
    const l = await open(
      {
        "app/b/page.tsx": `export default async function PageB() {
  const r = await fetch("https://api.example.com/flaky");
  if (!r.ok) throw new Error("failed");
  return <h1>PageB</h1>;
}`,
        "app/error.tsx": `"use client"; export default function E({ error, retry }: { error: Error; retry: () => void }) { return <p>{error.message}<button onClick={retry}>retry</button></p>; }`,
      },
      { apis: [{ ...SLOW, url: "https://api.example.com/flaky", delay: 2000, reply: (_, count) => ({ status: count < 3 ? 500 : 200, json: null }) }] },
    );
    for (const text of ["b", "retry"]) {
      await l.run({ click: text });
      expect(shown(l)).toBe("failed retry");
    }
    await l.run({ click: "retry" });
    expect(shown(l)).toBe("PageB");
  });
});

describe("ブラウザのfetchとRequest", () => {
  const ECHO = `const echo = async (request: Request) =>
  Response.json([request.method, request.headers.get("content-type"), request.headers.get("x-a"), request.method === "GET" ? "" : await request.text()].join("|"));
export { echo as GET, echo as POST };`;
  const send = async (code: string) => {
    const l = await open({
      "app/api/echo/route.ts": ECHO,
      "app/api/old/route.ts": `import { NextResponse } from "next/server"; export function POST(request: Request) { return NextResponse.redirect(new URL("/api/echo", request.url)); }`,
      "app/page.tsx": `"use client"; import { useState } from "react";
export default function Home() {
  const [text, setText] = useState("");
  return <><button onClick={async () => setText(await (await ${code}).json())}>send</button><h1>{text}</h1></>;
}`,
    });
    await l.run({ click: "send" });
    expect(l.state().problems).toEqual([]);
    return l.document().querySelector("h1")?.textContent;
  };

  it("Requestの、メソッド・見出し・本文を送る", async () => {
    expect(await send(`fetch(new Request("/api/echo", { method: "POST", body: "x", headers: { "x-a": "1" } }))`)).toBe("POST|text/plain;charset=UTF-8|1|x");
  });
  it("2つ目に渡した物を優先する", async () => {
    expect(await send(`fetch(new Request("http://localhost:3000/api/echo", { method: "POST", body: "x", headers: { "x-a": "1" } }), { headers: { "x-b": "2" }, body: "y" })`)).toBe("POST|text/plain;charset=UTF-8||y");
  });
  it("URLと設定を渡す書き方では、本文の種類も付ける", async () => {
    expect(await send(`fetch("/api/echo", { method: "POST", body: "x" })`)).toBe("POST|text/plain;charset=UTF-8||x");
  });
  it("Requestに入れたFormDataを、route.tsで読める", async () => {
    const l = await open({
      "app/api/form/route.ts": `export async function POST(request: Request) { return Response.json((await request.formData()).get("name")); }`,
      "app/page.tsx": `"use client"; import { useState } from "react";
export default function Home() {
  const [text, setText] = useState("");
  const send = async () => {
    const body = new FormData();
    body.set("name", "花");
    const answer = await fetch(new Request("/api/form", { method: "POST", body }));
    setText(answer.ok ? await answer.json() : String(answer.status));
  };
  return <><button onClick={send}>send</button><h1>{text}</h1></>;
}`,
    });
    await l.run({ click: "send" });
    expect(l.state().problems).toEqual([]);
    expect(l.document().querySelector("h1")?.textContent).toBe("花");
  });
  it("307で移されたら、同じメソッドと本文で送り直す", async () => {
    expect(await send(`fetch("/api/old", { method: "POST", body: "x", headers: { "x-a": "1" } })`)).toBe("POST|text/plain;charset=UTF-8|1|x");
  });
});

describe("fetchの中断", () => {
  const code = `const read = async (stop: boolean) => {
  const controller = new AbortController();
  const answer = fetch("https://api.example.com/slow", { signal: controller.signal });
  if (stop) controller.abort();
  return answer.then((r) => r.json(), (e: Error) => e.name);
};`;
  it("ブラウザでは、待つのをやめてAbortErrorになる。待ち終わったあとの中断は、何も起こさない", async () => {
    const l = await open({
      "app/page.tsx": `"use client"; import { useState } from "react"; ${code}
export default function Home() {
  const [text, setText] = useState("");
  return <><button onClick={async () => setText([await read(true), await read(false)].join(" "))}>send</button><h1>{text}</h1></>;
}`,
    });
    await l.run({ click: "send" });
    await pause(500);
    expect(l.document().querySelector("h1")?.textContent).toMatch(/^AbortError \d$/);
    expect(l.state().problems).toEqual([]);
  });
  it("サーバーの部品でも、同じように中断できる", async () => {
    const l = await open({
      "app/page.tsx": `import { cookies } from "next/headers"; ${code}
export default async function Home() { const name = await read(true); return <h1>{name} {(await cookies()).size}</h1>; }`,
    });
    expect(shown(l)).toBe("AbortError 0");
    expect(l.state().problems).toEqual([]);
  });
});

describe("画像", () => {
  it("同じ絵になる2つの画像でも、見せるHTMLには、それぞれのURLを残す", async () => {
    const asset = { width: 100, height: 50, kb: 10, label: "写真" };
    const l = await open(
      {
        "app/page.tsx": `"use client"; import Image from "next/image"; import { useState } from "react";
export default function Home() {
  const [more, setMore] = useState(false);
  return <><button onClick={() => setMore(true)}>more</button><img src="/a.png" alt="" /><img src="/b.png" alt="" />{more && <Image src="/b.png" alt="" width={100} height={50} />}</>;
}`,
      },
      { assets: { "/a.png": asset, "/b.png": asset } },
    );
    await l.run({ click: "more" });
    const { html } = l.state();
    expect(html).toContain('src="/a.png"');
    expect(html).toContain('src="/b.png"');
    expect(html).toContain('srcset="/_next/image?url=%2Fb.png&amp;w=128&amp;q=75 1x, /_next/image?url=%2Fb.png&amp;w=256&amp;q=75 2x"');
    expect(html).not.toContain("data:");
    expect([...l.document().querySelectorAll("img")].every((image) => image.src.startsWith("blob:"))).toBe(true);
  });

  it("枠の目印に似た文字が付いた画像でも、HTMLを見せられる", async () => {
    const src = "data:image/svg+xml,%3Csvg/%3E#nextlab=%";
    const l = await open({ "app/page.tsx": `export default function Home() { return <img src="${src}" alt="印" />; }` });
    expect(l.state().problems).toEqual([]);
    expect(l.state().html).toContain(`src="${src}"`);
  });
});

describe("枠の外", () => {
  it("windowのほかの呼び名をたどっても、枠の中の物だけが見える", async () => {
    const l = await open({
      "app/page.tsx": `"use client"; import { useEffect, useState } from "react";
export default function Home() {
  const [text, setText] = useState("");
  useEffect(() => {
    const names = { parent, top, self, frames, globalThis, "window.parent": window.parent, "window.top": window.top, "window.frames": window.frames, "document.defaultView": document.defaultView, "ownerDocument": document.body.ownerDocument.defaultView, "self.parent": self.parent };
    const outside = Object.entries(names).filter(([, value]) => value !== window || value?.fetch !== fetch).map(([name]) => name);
    setText([...outside, window.frameElement, window.opener].join(","));
  }, []);
  return <h1>{text}</h1>;
}`,
    });
    expect(l.state().problems).toEqual([]);
    expect(l.document().querySelector("h1")?.textContent).toBe(",");
  });

  it("windowの呼び名と同じ名前の変数を、ファイルのいちばん上に書ける", async () => {
    const l = await open({
      "app/page.tsx": `"use client";
const top = "上"; const parent = "親"; const location = "場所";
export default function Home() { return <h1>{top + parent + location}</h1>; }`,
    });
    expect(l.state().problems).toEqual([]);
    expect(shown(l)).toBe("上親場所");
  });
});
