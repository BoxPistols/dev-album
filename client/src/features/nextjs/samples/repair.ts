import type { LabState, NextSample } from "../core/types";
import { opened, runsOn, said } from "./judge";

/** 「総まとめ」に置く腕試し。3つの間違いを直す */

const ADD_BUTTON = `import { useState } from "react";

export function AddButton() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      カートに入れる（{count}）
    </button>
  );
}
`;

const ITEM_PAGE = `import { items } from "@/lib/items";
import { AddButton } from "@/components/add-button";

export default async function ItemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = params;
  const item = items.find((item) => item.slug === slug);

  return (
    <main>
      <h1>{item?.name ?? "見つかりません"}</h1>
      <AddButton />
    </main>
  );
}
`;

const ABOUT = `export default function AboutPage() {
  return <h1>お店について</h1>;
}
`;

const works = (state: LabState, url: string): boolean => opened(state, url) && state.url === url;

export const FINAL_REPAIR: NextSample = {
  id: "final-repair",
  title: "3か所の間違いを直して、お店を開ける",
  lead: "この小さなお店には、間違いが3つあります。画面と、下に出る間違いの文を手がかりに直します。",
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
          <Link href="/">商品</Link>
          <Link href="/about">お店について</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
`,
    "app/page.tsx": `import Link from "next/link";
import { items } from "@/lib/items";

export default function Home() {
  return (
    <main>
      <h1>みなと雑貨店</h1>
      <ul>
        {items.map(({ slug, name }) => (
          <li key={slug}>
            <Link href={\`/items/\${slug}\`}>{name}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
`,
    "app/items/[slug]/page.tsx": ITEM_PAGE,
    "app/about/index.tsx": ABOUT,
    "components/add-button.tsx": ADD_BUTTON,
    "lib/items.ts": `export const items = [
  { slug: "lamp", name: "船の形のランプ" },
  { slug: "cup", name: "青いカップ" },
];
`,
  },
  open: "components/add-button.tsx",
  manageFiles: true,
  missions: [
    {
      id: "client",
      text: "1つ目: `useState`を使う部品が、動く場所の印を忘れている",
      note: "状態や`onClick`を使う部品は、1行目に`\"use client\"`を書いて、ブラウザにも届けます。",
      // 商品のページの側に印を書いても、トップは動く。ただし、asyncのページはブラウザで動かせない
      done: (state) =>
        runsOn(state, "components/add-button.tsx", "browser") &&
        runsOn(state, "app/items/[slug]/page.tsx", "server") &&
        works(state, "/") &&
        said(state, "みなと雑貨店"),
      steps: [{ go: "/" }],
    },
    {
      id: "params",
      text: "2つ目: 商品を選んでも、名前が出ない。直して「カートに入れる」を押す",
      note: "`params`はPromiseです。`await`してから、`slug`を取り出します。",
      // 直す前に押した分を数えないように、押して増えた数を画面で見る。どちらの商品でもよい
      done: (state) =>
        ["船の形のランプ", "青いカップ"].some((name) => said(state, name)) && /カートに入れる（[1-9]/.test(state.text),
      steps: [{ click: "船の形のランプ" }, { click: "カートに入れる（0）" }],
    },
    {
      id: "page",
      text: "3つ目: 「お店について」が404になる。ファイルの名前を直す",
      note: "画面になるのは、`page.tsx`という名前のファイルだけです。",
      done: (state) => works(state, "/about"),
      steps: [{ click: "お店について" }],
    },
  ],
  answer: {
    "components/add-button.tsx": `"use client";\n\n${ADD_BUTTON}`,
    "app/items/[slug]/page.tsx": ITEM_PAGE.replace("= params;", "= await params;"),
    "app/about/index.tsx": null,
    "app/about/page.tsx": ABOUT,
  },
};
