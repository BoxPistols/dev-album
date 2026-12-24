import type { NextSample } from "../core/types";
import { textInHtml } from "../core/html-text";
import type { BandSample } from "../timeline/types";
import { clicked, lastRequest, logged, opened, said } from "./judge";
import { RENDER_TIMING } from "./timing";

/** 「Next.jsとは」と「プロジェクト作成」に置く、最初の見本 */

/** 同じ記事のページを、3つの作り方で比べる */
export const FIRST_TIMING: BandSample = {
  ...RENDER_TIMING,
  id: "first-timing",
  title: "同じページを、3つの作り方で比べる",
  plans: RENDER_TIMING.plans.filter(({ id }) => id !== "streaming"),
  missions: [
    {
      id: "csr",
      text: "「ブラウザで作る」を選び、見出しが出るところまで進める",
      note: "見出しが出たのは0.7秒でした。それまでに届いていたHTMLには、中身がありません。",
      done: ({ plan, time }) => plan === "csr" && time >= 700,
    },
    {
      id: "gap",
      text: "「開かれるたびにサーバーで作る」で、ボタンは見えているのに、まだ反応しない時刻で止める",
      note: "先にHTMLが見え、JavaScriptが動き始めてから反応します。その間が0.4秒ありました。",
      done: ({ plan, time }) => plan === "ssr" && time >= 700 && time < 1100,
    },
    {
      id: "ssg",
      text: "記事がいちばん早く見える作り方を選び、見えるところまで進める",
      note: "前もって作ったHTMLは、サーバーが記事を取りに行く時間を待たずに届きます。",
      done: ({ plan, time }) => plan === "ssg" && time >= 150,
    },
  ],
};

const ROOT_LAYOUT = `export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
`;

const LIKE_BUTTON = `"use client";

import { useState } from "react";

export function LikeButton() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      いいね: {count}
    </button>
  );
}
`;

const FIRST_PAGE = `import { LikeButton } from "@/components/like-button";

const shop = "まちの本屋";

export default function Home() {
  const time = new Date().toLocaleTimeString("ja-JP");

  return (
    <main>
      <h1>{shop}</h1>
      <p>この画面は、{time}にサーバーで作りました。</p>
    </main>
  );
}
`;

/** 1行を書き換えて、サーバーとブラウザの受け持ちを見る */
export const FIRST_EDIT: NextSample = {
  id: "first-edit",
  title: "1行書き換えて、画面を変える",
  lead: "`app/page.tsx`が、`/`の画面です。書き換えると、サーバーが画面を作り直して、小さなブラウザに届けます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": FIRST_PAGE,
    "components/like-button.tsx": LIKE_BUTTON,
  },
  panel: "browser",
  missions: [
    {
      id: "rename",
      text: "`shop`の「まちの本屋」を、好きな名前に書き換える",
      note: "下の「ブラウザに届いた物」を見ると、届いたHTMLに、はじめから名前が入っています。",
      done: (state) => opened(state, "/") && said(state, "にサーバーで作りました") && !said(state, "まちの本屋"),
      steps: [{ go: "/" }],
    },
    {
      id: "button",
      text: "`<main>`の中に`<LikeButton />`を足し、ボタンを押す",
      note: "ボタンは`\"use client\"`の付いた部品なので、ブラウザにもコードが届き、押すと数が増えます。",
      done: (state) => clicked(state, "いいね"),
      steps: [{ click: "いいね: 0" }],
    },
    {
      id: "reload",
      text: "いいねを2回押してから、再読み込みする。時刻と数がどう変わるかを見る",
      note: "時刻は新しくなり、数は0に戻りました。画面はサーバーが作り直し、数はブラウザのメモリにだけあったからです。",
      done: (state) => clicked(state, "いいね: 1") && said(state, "いいね: 0"),
      steps: [{ click: "いいね: 1" }, { reload: true }],
    },
  ],
  answer: {
    "app/page.tsx": FIRST_PAGE.replace("まちの本屋", "みなと書店").replace(
      "作りました。</p>\n",
      "作りました。</p>\n      <LikeButton />\n",
    ),
  },
  note: "開発サーバー（`next dev`）をまねた枠です。`next build`で作ると、この画面は前もって作られ、時刻はビルドしたときのまま変わりません。`create-next-app`の既定（Cache Componentsが有効）では、`new Date()`の行にエラーが出ます（どちらも16.5.3で確かめました）。",
};

const STATS_PAGE = `export default async function StatsPage() {
  const res = await fetch("https://api.example.com/stats", {
    cache: "no-store",
  });
  const stats: { visitors: number } = await res.json();

  return (
    <main>
      <h1>今日の来店</h1>
      <p>{stats.visitors}人</p>
    </main>
  );
}
`;

/** 同じアプリの中で、ページごとに作り方が変わる */
export const FIRST_BUILD: NextSample = {
  id: "first-build",
  title: "3つのページを、違う作り方で動かす",
  lead: "`next build`と`next start`をまねた枠です。ビルドの表の`○`は前もって作ったページ、`ƒ`は開かれるたびに作るページです。",
  mode: "production",
  files: {
    "app/layout.tsx": `import Link from "next/link";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <nav>
          <Link href="/about">お店について</Link>
          <Link href="/stats">今日の来店</Link>
          <Link href="/blog">お知らせ</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
`,
    "app/about/page.tsx": `export default function AboutPage() {
  return (
    <main>
      <h1>お店について</h1>
      <p>1987年から、駅前で本を売っています。</p>
    </main>
  );
}
`,
    "app/stats/page.tsx": STATS_PAGE,
    "app/blog/page.tsx": `export default async function BlogPage() {
  const res = await fetch("https://api.example.com/posts", {
    next: { revalidate: 60 },
  });
  const posts: { id: number; title: string }[] = await res.json();

  return (
    <main>
      <h1>お知らせは{posts.length}件</h1>
      <ul>
        {posts.map((post) => (
          <li key={post.id}>{post.title}</li>
        ))}
      </ul>
    </main>
  );
}
`,
  },
  url: "/about",
  open: "app/stats/page.tsx",
  panel: "server",
  clock: [60],
  apis: [
    {
      url: "https://api.example.com/stats",
      label: "来店数のAPI",
      delay: 300,
      reply: (_, count) => ({ json: { visitors: 120 + count } }),
    },
    {
      url: "https://api.example.com/posts",
      label: "お知らせのAPI",
      delay: 300,
      reply: (_, count) => ({
        json: Array.from({ length: count + 1 }, (__, i) => ({ id: i, title: `${i + 1}つ目のお知らせ` })),
      }),
    },
  ],
  missions: [
    {
      id: "ssr",
      text: "`/stats`を2回開き、開くたびに人数が変わることを見る",
      note: "ビルドの表では`ƒ`です。開かれるたびに、サーバーがAPIに聞いて画面を作っています。",
      done: ({ visits, build }) =>
        build?.some(({ path, kind }) => path === "/stats" && kind === "dynamic") === true &&
        visits.filter(({ url }) => url === "/stats").length >= 2,
      steps: [{ go: "/stats" }, { go: "/stats" }],
    },
    {
      id: "isr",
      text: "`/blog`を開き、「1分進める」を押してから、再読み込みを2回する。1回目と2回目の件数を比べる",
      note: "1回目は古い画面を先に返し、その裏で作り直しました。リンクで移ったときは、ブラウザが覚えている画面が出ます。",
      done: (state) =>
        logged(state, ({ kind, cache, text, url }) => kind === "cache" && cache === "stale" && text === "page" && url === "/blog") &&
        lastRequest(state).some(({ cache, text, url }) => cache === "hit" && text === "page" && url === "/blog"),
      steps: [{ go: "/blog" }, { clock: 60 }, { reload: true }, { wait: 500 }, { reload: true }],
    },
    {
      id: "ssg",
      text: "`app/stats/page.tsx`の`\"no-store\"`を`\"force-cache\"`に変え、「ビルドする」を押して、`/stats`の印を`○`にする",
      note: "APIの答えを残すようにしたので、ビルドのときに画面を作れました。何度開いても、人数は変わりません。",
      done: ({ build }) => build?.some(({ path, kind }) => path === "/stats" && kind === "static") === true,
      steps: [{ edit: { "app/stats/page.tsx": STATS_PAGE.replace("no-store", "force-cache") } }, { build: true }],
    },
  ],
  answer: {
    "app/stats/page.tsx": STATS_PAGE.replace(
      `, {
    cache: "no-store",
  }`,
      `, {
    cache: "no-store",
    // "force-cache"に変えてビルドすると、前もって作るページになる
  }`,
    ),
  },
  note: "ここでは、これまでのキャッシュの決まり（Cache Componentsを使わない設定）で動かしています。",
};

const START_PAGE = `export default function Home() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">
        To get started, edit the page.tsx file.
      </h1>
      <p className="mt-2 text-zinc-600">
        書き換えると、すぐに画面が変わります。
      </p>
    </main>
  );
}
`;

const START_LAYOUT = `import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Create Next App",
  description: "Generated by create next app",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-white text-zinc-900">{children}</body>
    </html>
  );
}
`;

/** 作った直後のプロジェクトを、自分の物にする */
export const SETUP_FIRST_PAGE: NextSample = {
  id: "setup-first-page",
  title: "作った直後のファイルを、書き換える",
  lead: "`create-next-app`が作る3つのファイルを、短くした物です。題・言語・本文を、自分のページに直します。",
  files: {
    "app/globals.css": `@import "tailwindcss";
`,
    "app/layout.tsx": START_LAYOUT,
    "app/page.tsx": START_PAGE,
  },
  manageFiles: true,
  templates: [
    {
      path: "app/about/page.tsx",
      code: `export default function AboutPage() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">自己紹介</h1>
    </main>
  );
}
`,
    },
  ],
  missions: [
    {
      id: "heading",
      text: "`app/page.tsx`の見出しを、自分のサイトの名前に書き換える",
      note: "保存すると、`npm run dev`の開発サーバーでも、同じように画面が変わります。",
      done: (state) => {
        const [, heading = ""] = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(state.html) ?? [];
        return state.url === "/" && state.status === 200 && textInHtml(heading).trim() !== "" && !said(state, "To get started");
      },
      steps: [{ go: "/" }],
    },
    {
      id: "title",
      text: "`app/layout.tsx`の`title`を書き換え、タブの題を変える",
      note: "`metadata`は、画面には出ない題や説明を決めます。検索の結果や、リンクを送ったときの見出しにも使われます。",
      // 404とエラーの画面には、Next.jsの付けた題が出る
      done: ({ status, title }) => status === 200 && title !== "" && title !== "Create Next App",
      steps: [{ go: "/" }],
    },
    {
      id: "lang",
      text: "`<html lang=\"en\">`を、日本語のページを表す`ja`に直す",
      note: "読み上げソフトは、`lang`を見て、どの言語の声で読むかを決めます。",
      done: ({ files, visits, problems }) =>
        visits.length > 0 && problems.length === 0 && /<html\b[^>]*\slang=\{?\s*["'`]ja/.test(files["app/layout.tsx"] ?? ""),
      steps: [{ go: "/" }],
    },
    {
      id: "about",
      text: "「ファイルを足す」で`app/about/page.tsx`を作り、`/about`を開く",
      note: "フォルダの名前が、そのままURLになりました。",
      done: (state) => opened(state, "/about"),
      steps: [{ go: "/about" }],
    },
  ],
  answer: {
    "app/layout.tsx": START_LAYOUT.replace("Create Next App", "みなとの写真帖")
      .replace("Generated by create next app", "港で撮った写真を載せています")
      .replace('lang="en"', 'lang="ja"'),
    "app/page.tsx": START_PAGE.replace("To get started, edit the page.tsx file.", "みなとの写真帖").replace(
      "書き換えると、すぐに画面が変わります。",
      "港で撮った写真を載せています。",
    ),
    "app/about/page.tsx": `export default function AboutPage() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">自己紹介</h1>
    </main>
  );
}
`,
  },
};
