// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { openLab, type Lab } from "./harness";

/** サーバーが途中で落ちたとき、画面が待っていた物が、本物のブラウザの通信の失敗と同じ形で終わるか */

const LAYOUT = `import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body><nav><Link href="/">home</Link> <Link href="/a">a</Link></nav>{children}</body></html>;
}`;

const FOREVER = "await new Promise(() => {});";

/**
 * 押すと、fetchかServer Actionを始め、失敗したら種類と文を出す。
 * jsdomは、受け止めていない失敗をwindowに知らせないので、leakで代わりに知らせる
 */
const CALLER = `"use client";
import { useState } from "react";
import { save } from "@/app/actions";
const leak = (reason: unknown) => window.dispatchEvent(Object.assign(new Event("unhandledrejection"), { reason }));
export function Caller() {
  const [text, setText] = useState("まだ");
  const run = (work: () => Promise<unknown>) => async () => {
    setText("待っています");
    try { setText("届いた:" + (await work())); } catch (error) { setText("失敗:" + error); }
  };
  return <div>
    <output>{text}</output>
    <button onClick={run(() => fetch("/api/none"))}>none</button>
    <button onClick={run(async () => { const res = await fetch("/api/half"); setText("見出し:" + res.status); return res.text(); })}>half</button>
    <button onClick={run(async () => (await fetch("/api/half")).body?.getReader().read())}>reader</button>
    <button onClick={run(() => save())}>action</button>
    <button onClick={() => void fetch("/api/none").catch(leak)}>uncaught</button>
    <button onClick={() => void fetch("https://api.example.com/none").catch(leak)}>outside</button>
    <form action={save}><button>form</button></form>
  </div>;
}`;

const FILES = {
  "app/layout.tsx": LAYOUT,
  "app/page.tsx": `import { Caller } from "@/components/caller"; export default function Home() { return <Caller />; }`,
  "app/actions.ts": `"use server"; export async function save() { ${FOREVER} }`,
  "app/api/none/route.ts": `export async function GET() { ${FOREVER} }`,
  "app/api/half/route.ts": `export function GET() {
  return new Response(new ReadableStream({ start: (controller) => controller.enqueue(new TextEncoder().encode("はじめ")) }));
}`,
  "components/caller.tsx": CALLER,
};

let lab: Lab | null = null;
afterEach(() => lab?.close());

const open = async (files: Record<string, string> = {}) =>
  (lab = await openLab({ id: "test", title: "", lead: "", files: { ...FILES, ...files }, missions: [], answer: {} }));
const codes = (l: Lab) => l.state().problems.map(({ code }) => code);
const press = (l: Lab, name: string) =>
  [...l.document().querySelectorAll<HTMLElement>("button, a")].find((el) => el.textContent === name)?.click();
const output = (l: Lab) => l.document().querySelector("output")?.textContent;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** 押してから、リクエストがサーバーに着くのを待って、落とす */
async function crashAfter(l: Lab, name: string, arrived: () => boolean): Promise<void> {
  press(l, name);
  await vi.waitFor(() => expect(arrived()).toBe(true));
  // 途中まで届いた中身が、画面に着くまで
  await pause(60);
  l.crash();
}
const ran = (l: Lab, kind: string) => () => l.state().log.some((entry) => entry.kind === kind);

describe("サーバーが落ちたとき", () => {
  it.each([
    ["返事が1つも届いていないfetch", "none", "handler", "失敗:TypeError: Failed to fetch"],
    ["中身の途中のfetch", "half", "handler", "失敗:TypeError: Failed to fetch"],
    ["中身を少しずつ読んでいるfetch", "reader", "handler", "失敗:TypeError: network error"],
    ["Server Action", "action", "action", "失敗:TypeError: Failed to fetch"],
  ])("%sは、待ち続けずに失敗する", async (_, name, kind, message) => {
    const l = await open();
    await crashAfter(l, name, ran(l, kind));
    await vi.waitFor(() => expect(output(l)).toBe(message));
    expect(codes(l)).toEqual(["load-failed"]);
  });

  it("中身の途中で切れたfetchは、見出しまでは届いた物として扱う", async () => {
    const l = await open({ "components/caller.tsx": CALLER.replace("return res.text();", `return res.text().catch(() => "見出し" + res.status);`) });
    await crashAfter(l, "half", ran(l, "handler"));
    await vi.waitFor(() => expect(output(l)).toBe("届いた:見出し200"));
  });

  it("途中で切れた中身も、読んだ後は、読み終えた物として扱う", async () => {
    const retry = 'return res.text().catch(() => [res.bodyUsed, "/"]).then((r) => res.text().catch((e) => r.join("") + e.name + /already|unusable/i.test(e.message)));';
    const l = await open({ "components/caller.tsx": CALLER.replace("return res.text();", retry) });
    await crashAfter(l, "half", ran(l, "handler"));
    await vi.waitFor(() => expect(output(l)).toBe("届いた:true/TypeErrortrue"));
  });

  it.each([
    ["fetch", "uncaught", "handler"],
    ["フォームのServer Action", "form", "action"],
  ])("受け止めていない%sの失敗を、サーバーが止まった知らせと重ねて出さない", async (_, name, kind) => {
    const l = await open({ "app/error.tsx": `"use client"; export default function E({ error }: { error: Error }) { return <output>{String(error)}</output>; }` });
    await crashAfter(l, name, ran(l, kind));
    await pause(100);
    expect(codes(l)).toEqual(["load-failed"]);
    if (name === "form") expect(output(l)).toBe("TypeError: Failed to fetch");
  });

  it("答えるAPIの無いURLの失敗も、1度だけ知らせる", async () => {
    const l = await open();
    await l.run({ click: "outside" });
    expect(codes(l)).toEqual(["fetch-failed"]);
  });

  const visited = (l: Lab) => () => l.state().log.some(({ kind, file }) => kind === "render" && file === "app/a/page.tsx");

  it("Linkの移動で、画面の一部だけが届いていたら、残りの場所にエラーの画面を出す", async () => {
    const l = await open({
      "app/a/page.tsx": `export default async function A() { ${FOREVER} return <p>A</p>; }`,
      "app/a/loading.tsx": `export default function Loading() { return <output>待ち</output>; }`,
      "app/a/error.tsx": `"use client"; export default function E({ error }: { error: Error }) { return <output>{String(error)}</output>; }`,
    });
    await crashAfter(l, "a", visited(l));
    await vi.waitFor(() => expect(output(l)).toBe("TypeError: network error"));
    expect(l.state()).toMatchObject({ url: "/a", loading: false });
    expect(codes(l)).toEqual(["load-failed"]);
  });

  it("Linkの移動で、画面がまだ届いていなければ、いまの画面のまま待つのをやめる", async () => {
    const l = await open({
      "app/a/page.tsx": `export default function A() { return <p>A</p>; }`,
      "proxy.ts": `let count = 0; export async function proxy() { if (count++ === 1) ${FOREVER} }`,
    });
    await crashAfter(l, "a", () => l.state().log.filter(({ kind }) => kind === "proxy").length === 2);
    await pause(100);
    expect(l.state()).toMatchObject({ url: "/", loading: false });
    expect(output(l)).toBe("まだ");
    expect(codes(l)).toEqual(["load-failed"]);
    // 新しいサーバーで動き直す
    press(l, "a");
    await vi.waitFor(() => expect(l.state()).toMatchObject({ url: "/a", problems: [] }));
  });

  it("開いている途中のページでは、届いていない場所にエラーの画面を出す", async () => {
    const l = await open({
      "app/a/page.tsx": `import { Suspense } from "react"; async function Slow() { ${FOREVER} return <p>A</p>; }
export default function A() { return <><h1>題</h1><Suspense fallback={<output>待ち</output>}><Slow /></Suspense></>; }`,
      "app/a/error.tsx": `"use client"; export default function E({ error }: { error: Error }) { return <output>{String(error)}</output>; }`,
    });
    l.session.open("/a");
    await vi.waitFor(() => expect(l.state().text).toContain("待ち"));
    await pause(100);
    l.crash();
    await vi.waitFor(() => expect(l.state().text).toBe("home a TypeError: network error"));
    expect(codes(l)).toEqual(["load-failed"]);
  });
});
