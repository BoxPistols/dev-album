import type { LogEntry, NextSample } from "../core/types";
import { failed, lastRequest, logged, said } from "./judge";

/** Next.js 16へ上げるときに手を入れる所を、書き直して確かめる見本 */

const LAYOUT = `export default function RootLayout({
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

const gate = (name: string) => `import { NextResponse, type NextRequest } from "next/server";

export function ${name}(request: NextRequest) {
  // 会員証（Cookie）が無い人は、入り口へ戻す
  if (!request.cookies.has("member")) {
    return NextResponse.redirect(new URL("/", request.url));
  }
}

export const config = { matcher: "/members/:path*" };
`;

/** middleware.tsを、proxy.tsへ改める */
export const NEXT16_PROXY: NextSample = {
  id: "next16-proxy",
  title: "middleware.tsを、proxy.tsへ改める",
  lead: "`/members`の手前で会員証を見るファイルが、15までの名前のままです。ファイル名と関数名の両方を`proxy`に変えます。",
  files: {
    "middleware.ts": gate("middleware"),
    "app/layout.tsx": LAYOUT,
    "app/page.tsx": `import Link from "next/link";
import { join } from "./actions";

export default function Home() {
  return (
    <main>
      <h1>入り口</h1>
      <form action={join}>
        <button>会員証をもらう</button>
      </form>
      <Link href="/members">会員のページへ</Link>
    </main>
  );
}
`,
    "app/actions.ts": `"use server";

import { cookies } from "next/headers";

export async function join() {
  const store = await cookies();
  store.set("member", "yes");
}
`,
    "app/members/page.tsx": `export default function Members() {
  return <h1>会員だけのお知らせ</h1>;
}
`,
  },
  open: "middleware.ts",
  manageFiles: true,
  missions: [
    {
      id: "file-only",
      text: "`middleware.ts`を開いて「名前を変える」を押し、`proxy.ts`に変えて、出る間違いを読む",
      note: "ファイル名だけでは足りません。中の関数も`proxy`という名前で外へ出します。",
      done: (state) => failed(state, "proxy-export"),
      steps: [{ edit: { "proxy.ts": gate("middleware") } }],
    },
    {
      id: "rename",
      text: "関数の名前も`proxy`に直し、「会員のページへ」を押して、入り口へ戻されるのを見る",
      note: "動きは`middleware`のときと同じです。変わったのは名前と、いつもNode.jsの上で動くことです。",
      done: (state) => logged(state, ({ kind, file }) => kind === "proxy" && file === "proxy.ts") && said(state, "入り口"),
      steps: [{ edit: { "proxy.ts": gate("proxy") } }, { go: "/members" }],
    },
    {
      id: "member",
      text: "「会員証をもらう」を押してから、もう一度`/members`へ進む",
      done: (state) => state.files["proxy.ts"] !== undefined && state.url === "/members" && said(state, "会員だけのお知らせ"),
      steps: [{ go: "/" }, { click: "会員証をもらう" }, { click: "会員のページへ" }],
    },
  ],
  answer: { "middleware.ts": null, "proxy.ts": gate("proxy") },
  note: "Next.js 16では`middleware.ts`も、非推奨の知らせを出しながら動きます。この枠では、その知らせは出ません。この見本は、Cookieがあるかどうかだけを見ています。本物では、推測できない値を使い、データを返すところでも、もう一度確かめます。",
};

const NEWS = "https://api.example.com/news";

const newsPage = (head: string, inside: string) => `${head}async function getNews() {
${inside}  const res = await fetch("${NEWS}");
  return res.json();
}

export default async function Home() {
  const news = await getNews();

  return (
    <main>
      <h1>お知らせ</h1>
      <p>{news.title}</p>
      <p>取りに行った回数: {news.count}</p>
    </main>
  );
}
`;

const CACHED = newsPage(
  `import { cacheLife } from "next/cache";

`,
  `  "use cache";
  cacheLife("hours");

`,
);

/** 作り置きの画面を返した行か。staleは期限の切れた画面、hitは新しい画面 */
const isPageCache = (result: "stale" | "hit") => ({ kind, text, cache }: LogEntry) => kind === "cache" && text === "page" && cache === result;

/** ページごとの設定（revalidate）を、"use cache"へ移す */
export const NEXT16_CACHE_COMPONENTS: NextSample = {
  id: "next16-cache-components",
  title: "ビルドが止まる所を、2つ直す",
  lead: "`cacheComponents`を有効にしたプロジェクトに、15までの書き方のページが残っています。「ビルドする」を押し、出た間違いを順に直します。",
  files: {
    "next.config.ts": `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
};

export default nextConfig;
`,
    "app/layout.tsx": LAYOUT,
    "app/page.tsx": newsPage(
      `// 1時間ごとに作り直す（15までの書き方）
export const revalidate = 3600;

`,
      "",
    ),
  },
  mode: "production",
  clock: [3600],
  apis: [
    {
      url: NEWS,
      label: "お知らせのAPI",
      delay: 300,
      reply: (_, count) => ({ json: { title: "年末は29日まで開いています", count } }),
    },
  ],
  missions: [
    {
      id: "segment",
      text: "`export const revalidate`の行を消してビルドし、次に出る間違いを読む",
      note: "今度は、毎回変わるかもしれない`fetch`を、そのまま待っている所で止まりました。残すのか、毎回聞くのかを決める必要があります。",
      done: (state) => failed(state, "blocking-route"),
      steps: [{ edit: { "app/page.tsx": newsPage("", "") } }, { build: true }],
    },
    {
      id: "use-cache",
      text: "`getNews`の中の1行目に`\"use cache\";`を、次の行に`cacheLife(\"hours\");`を書いてビルドする（`cacheLife`は`next/cache`からimportする）",
      note: "表の印が`○`になりました。お知らせまで入った画面が、ビルドのときに作り置きされています。",
      done: (state) => (state.build ?? []).some(({ path, kind }) => path === "/" && kind === "static") && said(state, "取りに行った回数"),
      steps: [{ edit: { "app/page.tsx": CACHED } }, { build: true }, { go: "/" }],
    },
    {
      id: "hour",
      text: "「1時間進める」を押してから2回、再読み込みして、回数が増えるのを見る",
      note: "期限を過ぎて最初に開いた人には前の画面を返し、裏で作り直します。次に開いた人から新しくなります。",
      done: (state) => state.clock >= 3600 && state.files["app/page.tsx"]?.includes("use cache") === true && logged(state, isPageCache("stale")) && lastRequest(state).some(isPageCache("hit")),
      steps: [{ clock: 3600 }, { reload: true }, { reload: true }],
    },
  ],
  answer: { "app/page.tsx": CACHED },
  note: "この枠は`next build`と`next start`のまねです。書き換えたあとは「ビルドする」を押します。",
};
