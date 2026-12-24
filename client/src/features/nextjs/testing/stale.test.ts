// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { LabState } from "../core/types";
import { openLab, type Lab } from "./harness";

/** 画面の側が、「いま見えているのは、どの移動で出した画面か」を正しく知らせるか */

const TICK = `"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
export function Tick() {
  const [count, setCount] = useState(0);
  const router = useRouter();
  useEffect(() => {
    // 開いたときは動かさず、押してから、別の画面に替わるまで動く
    let timer: ReturnType<typeof setInterval>;
    const start = () => { timer = setInterval(() => setCount((n) => n + 1), 40); };
    window.addEventListener("click", start, { once: true, capture: true });
    return () => clearInterval(timer);
  }, []);
  return <div><i>{count}</i><button onClick={() => router.replace("/slow")}>入れ替える</button></div>;
}`;

const FILES = {
  "app/layout.tsx": `import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body><Link href="/slow">移る</Link><Link href="/?again=1">同じ画面</Link>{children}</body></html>;
}`,
  "app/page.tsx": `import { Tick } from "@/components/tick";
export default function Home() { return <main><p>前の画面</p><Tick /></main>; }`,
  "app/slow/page.tsx": `export default async function Slow() {
  await new Promise((done) => setTimeout(done, 400));
  return <p>次の画面</p>;
}`,
  "components/tick.tsx": TICK,
};

let lab: Lab | null = null;
afterEach(() => lab?.close());

/** 画面を開き、そのあとの状態を全部残す */
async function open(files: Record<string, string> = {}) {
  const opened = await openLab({ id: "test", title: "", lead: "", files: { ...FILES, ...files }, missions: [], answer: {} });
  lab = opened;
  const seen: LabState[] = [];
  opened.session.subscribe((state) => void seen.push(state));
  return { ...opened, seen };
}

describe("いま見えている画面の知らせ", () => {
  it.each(["移る", "入れ替える"])("次の画面を待つ間に前の画面が動いても、新しいURLの画面とは数えない（%s）", async (name) => {
    const { run, state, seen } = await open();
    await run({ click: name });
    const moved = seen.filter(({ url }) => url === "/slow");
    // 移ったあとも、前の画面が動いて、写した物が届いている
    expect(moved.some(({ stale, text }) => stale && text.includes("前の画面"))).toBe(true);
    expect(moved.filter(({ stale, text }) => !stale && !text.includes("次の画面"))).toEqual([]);
    expect(state()).toMatchObject({ url: "/slow", stale: false });
    expect(state().text).toContain("次の画面");
  });

  it("見た目が変わらない移動でも、画面が替わったことを知らせる", async () => {
    const { run, state, seen } = await open({ "app/page.tsx": `export default function Home() { return <p>前の画面</p>; }` });
    await run({ click: "同じ画面" });
    expect(seen.some(({ stale }) => stale)).toBe(true);
    expect(state()).toMatchObject({ url: "/?again=1", stale: false });
  });
});
