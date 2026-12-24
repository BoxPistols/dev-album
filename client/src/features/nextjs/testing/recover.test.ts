// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { NextSample, Step } from "../core/types";
import { openLab, type Lab } from "./harness";

/** 失敗したAPIが戻ったあと、error.tsxから元の画面に戻れるか */

const STOCK = "https://api.example.com/stock";
const BROKEN = "在庫を読めませんでした";

const sample: NextSample = {
  id: "test",
  title: "",
  lead: "",
  files: {
    "app/layout.tsx": `import Link from "next/link";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body><nav><Link href="/">home</Link> <Link href="/a">a</Link></nav>{children}</body></html>;
}`,
    "app/page.tsx": `export default function Home() { return <p>Home</p>; }`,
    "app/a/page.tsx": `export default async function PageA() {
  const res = await fetch("${STOCK}");
  if (!res.ok) throw new Error("${BROKEN}");
  return <p>在庫あり</p>;
}`,
    "app/error.tsx": `"use client";
export default function ErrorView({ error, reset, retry }: { error: Error; reset: () => void; retry: () => void }) {
  return <div role="alert">{error.message}<button onClick={reset}>reset</button><button onClick={retry}>retry</button></div>;
}`,
  },
  apis: [{ url: STOCK, label: "在庫", delay: 0, reply: () => ({ json: {} }) }],
  missions: [],
  answer: {},
};

let lab: Lab | null = null;
afterEach(() => lab?.close());

describe("error.tsxからの復旧", () => {
  it.each<[string, Step]>([
    ["開き直したとき", { go: "/a" }],
    ["リンクで移動したとき", { click: "a" }],
  ])("%s: resetは手もとの木を描き直すだけで、retryは取り直して元の画面に戻る", async (_, move) => {
    const l = (lab = await openLab(sample));
    await l.run({ api: STOCK, fail: true });
    await l.run(move);
    await l.run({ click: "retry" });
    expect(l.state().text).toContain(BROKEN);
    expect(l.state().problems.map(({ message }) => message)).toEqual([BROKEN]);
    await l.run({ api: STOCK, fail: false });
    await l.run({ click: "reset" });
    expect(l.state().text).toContain(BROKEN);
    await l.run({ click: "retry" });
    expect(l.state().text).toContain("在庫あり");
    expect(l.state().text).not.toContain(BROKEN);
    expect(l.state().problems).toEqual([]);
  });

  it("retryの無いバージョンの書き方（router.refresh()とresetを続けて呼ぶ）でも戻れる", async () => {
    const l = (lab = await openLab({
      ...sample,
      files: {
        ...sample.files,
        "app/error.tsx": `"use client";
import { startTransition } from "react";
import { useRouter } from "next/navigation";
export default function ErrorView({ reset }: { reset: () => void }) {
  const router = useRouter();
  return <button onClick={() => startTransition(() => { router.refresh(); reset(); })}>again</button>;
}`,
      },
    }));
    await l.run({ api: STOCK, fail: true });
    await l.run({ go: "/a" });
    await l.run({ api: STOCK, fail: false });
    await l.run({ click: "again" });
    expect(l.state().text).toContain("在庫あり");
  });

  it.each<[string, Step]>([
    ["リンクで", { click: "home" }],
    ["「戻る」で", { back: true }],
  ])("失敗した画面から%s別のページへ移ると、前の画面の間違いは残らない", async (_, move) => {
    const l = (lab = await openLab(sample));
    await l.run({ api: STOCK, fail: true });
    await l.run({ click: "a" });
    expect(l.state().problems).toHaveLength(1);
    await l.run(move);
    expect(l.state().text).toContain("Home");
    expect(l.state().problems).toEqual([]);
  });

  it("「戻る」のあと「進む」で失敗した画面に帰ると、error.tsxの画面が出る", async () => {
    const l = (lab = await openLab(sample));
    await l.run({ api: STOCK, fail: true });
    await l.run({ click: "a" });
    await l.run({ back: true });
    await l.run({ forward: true });
    expect(l.state().url).toBe("/a");
    expect(l.state().text).toContain(BROKEN);
    expect(l.state().problems).toEqual([]);
  });
});
