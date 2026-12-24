import type { NextSample } from "../core/types";
import { navLayout, ROOT_LAYOUT, swap } from "./bookshop";
import { clicked, failed, logged, opened, runsOn, said } from "./judge";
import { firstHtml } from "./requests";

const LIKE_BUTTON = `"use client";

import { useState } from "react";

export function LikeButton() {
  const [likes, setLikes] = useState(0);
  return (
    <button onClick={() => setLikes(likes + 1)}>
      いいね（{likes}）
    </button>
  );
}
`;

const BOOK_LIST = `"use client";

import { books } from "@/lib/books";

export function BookList() {
  return (
    <ul>
      {books.map((book) => (
        <li key={book.id}>
          {book.title}（{book.price}円）
        </li>
      ))}
    </ul>
  );
}
`;

/** "use client"を付け外しして、届くコードの違いを見る */
export const RSC_PLACE: NextSample = {
  id: "rsc-place",
  title: "部品が動く場所を変えて、届くコードを見比べる",
  lead: "1行目に`\"use client\"`を書いた部品は、それが読み込むファイルもいっしょに、ブラウザへコードごと届きます。いまは2つの部品に書いてあります。「ブラウザに届いた物」の欄を見ながら、付け外しします。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": `import { BookList } from "@/components/book-list";
import { LikeButton } from "@/components/like-button";

export default function Home() {
  return (
    <main>
      <h1>まちの本屋</h1>
      <BookList />
      <LikeButton />
    </main>
  );
}
`,
    "components/book-list.tsx": BOOK_LIST,
    "components/like-button.tsx": LIKE_BUTTON,
    "lib/books.ts": `// costは仕入れの値段。お客さんには見せない
export const books = [
  { id: 1, title: "夜の動物園", price: 1500, cost: 1050 },
  { id: 2, title: "はじめての焚き火", price: 1200, cost: 860 },
  { id: 3, title: "海辺の時刻表", price: 1800, cost: 1240 },
  { id: 4, title: "ねこの経済学", price: 1400, cost: 990 },
];
`,
  },
  open: "components/book-list.tsx",
  panel: "browser",
  missions: [
    {
      id: "like",
      text: "「いいね」を押す。「ブラウザに届いた物」に、どのファイルが並んでいるかを見る",
      note: "押したときの処理は、ブラウザで動きます。`like-button.tsx`のコードが届いているので、反応しました。",
      done: (state) => clicked(state, "いいね"),
      steps: [{ click: "いいね（0）" }],
    },
    {
      id: "to-server",
      text: "`components/book-list.tsx`の1行目の`\"use client\"`を消し、届いたファイルが減ることを見る",
      note: "画面は同じまま、`book-list.tsx`と`lib/books.ts`がサーバーに残りました。仕入れの値段（`cost`）も、ブラウザには届きません。",
      done: (state) => runsOn(state, "components/book-list.tsx", "server") && said(state, "夜の動物園") && !state.delivered.clientFiles.includes("lib/books.ts"),
      steps: [{ reload: true }],
    },
    {
      id: "hook",
      text: "`components/like-button.tsx`の1行目も消して、出てくる文を読む。読んだら戻す",
      note: "`useState`は、ブラウザで動く部品だけが使えます。止まった場所と直し方が、コードの下の欄に出ました。",
      done: (state) => failed(state, "client-hook"),
      steps: [{ edit: { "components/like-button.tsx": swap(LIKE_BUTTON, ['"use client";\n\n', ""]) } }],
    },
  ],
  answer: { "components/book-list.tsx": swap(BOOK_LIST, ['"use client";\n\n', ""]) },
  note: "ファイルの大きさは、書いたコードの文字の量です。本物は、ReactとNext.jsのコードもいっしょに届き、まとめて圧縮されます。",
};

const SERVER_PAGE = `export default ___ function ServerPage() {
  const res = ___ fetch("https://api.example.com/member");
  const member = await res.json();

  return <h1>{member.name}さん、こんにちは</h1>;
}
`;
const SERVER_PAGE_DONE = swap(SERVER_PAGE, ["___", "async"], ["___", "await"]);

/** サーバーで取る書き方と、useEffectで取る書き方を比べる */
export const RSC_FETCH: NextSample = {
  id: "rsc-fetch",
  title: "サーバーで読んで、できた画面を届ける",
  lead: "2つの空欄（`___`）を埋めると動きます。同じ会員のデータを、`/server`はサーバーで、`/browser`はブラウザで読みます。最初に届くHTMLの中身が、どう違うかを見ます。",
  files: {
    "app/layout.tsx": navLayout([
      ["/", "トップ"],
      ["/server", "サーバーで読む"],
      ["/browser", "ブラウザで読む"],
    ]),
    "app/page.tsx": `export default function Home() {
  return <h1>会員のページ</h1>;
}
`,
    "app/server/page.tsx": SERVER_PAGE,
    "app/browser/page.tsx": `"use client";

import { useEffect, useState } from "react";

export default function BrowserPage() {
  const [name, setName] = useState("");

  useEffect(() => {
    fetch("https://api.example.com/member")
      .then((res) => res.json())
      .then((member) => setName(member.name));
  }, []);

  if (name === "") return <p>読み込み中</p>;
  return <h1>{name}さん、こんにちは</h1>;
}
`,
  },
  open: "app/server/page.tsx",
  panel: "browser",
  apis: [
    {
      url: "https://api.example.com/member",
      label: "会員のAPI",
      delay: 1000,
      reply: () => ({ json: { name: "青木", rank: "ゴールド" } }),
    },
  ],
  missions: [
    {
      id: "fill",
      text: "2つの空欄を埋め、URLの欄から`/server`を開く。「最初に届いたHTML」に名前が入っていることを見る",
      note: "`async`を付けた部品は、`await`でデータを待ってから画面を作れます。待つ間の表示や`useState`は書いていません。",
      done: (state) => opened(state, "/server", "document") && state.url === "/server" && firstHtml(state).includes("青木"),
      steps: [{ go: "/server" }],
    },
    {
      id: "compare",
      text: "URLの欄から`/browser`を開き、「最初に届いたHTML」が「読み込み中」だけであることを見る",
      note: "こちらは、HTMLが届いたあとで、ブラウザがAPIに聞きに行きました。検索エンジンなどが最初に受け取る中身も変わります。",
      done: (state) => state.url === "/browser" && said(state, "青木さん") && firstHtml(state).includes("読み込み中"),
      steps: [{ go: "/browser" }],
    },
    {
      id: "log",
      text: "`app/server/page.tsx`の`return`の前に`console.log(member)`を書いて開き、「サーバーの記録」に出ることを見る",
      note: "サーバーの部品の`console.log`は、`npm run dev`を動かしている端末に出ます。`rank`は画面に書いていないので、公開したサイトではブラウザに届きません。",
      done: (state) => logged(state, ({ kind, text = "" }) => kind === "console" && text.includes("ゴールド")),
      steps: [{ edit: { "app/server/page.tsx": swap(SERVER_PAGE_DONE, ["  return", "  console.log(member);\n  return"]) } }, { go: "/server" }],
    },
  ],
  answer: { "app/server/page.tsx": SERVER_PAGE_DONE },
  note: "本物のNext.jsの開発サーバーは、サーバーの`console.log`を、ブラウザの開発者ツールにも写して見せます。公開したサイトでは写しません。",
};

const SALES_PANEL = `"use client";

import { useState } from "react";
import { getSales } from "@/lib/sales";

export function SalesPanel() {
  const [open, setOpen] = useState(true);
  const sales = getSales();
  return (
    <section>
      <button onClick={() => setOpen(!open)}>
        {open ? "かくす" : "見せる"}
      </button>
      {open && <p>今月の売上: {sales}円</p>}
    </section>
  );
}
`;
const SALES_LIB = `const API_KEY = "shop-key-7391";

// 本物では、API_KEYを付けて売上のAPIに聞く
export function getSales() {
  return API_KEY ? 482000 : 0;
}
`;
const SALES_PAGE = `import { SalesPanel } from "@/components/sales-panel";

export default function AdminPage() {
  return (
    <main>
      <h1>お店の管理</h1>
      <SalesPanel />
    </main>
  );
}
`;

/** 鍵の入ったファイルを、server-onlyで守る */
export const RSC_SECRET: NextSample = {
  id: "rsc-secret",
  title: "鍵の入ったファイルを、サーバーにとどめる",
  lead: "`lib/sales.ts`には、売上のAPIの鍵が書いてあります。`\"use client\"`の部品から読み込んでいるので、いまは鍵ごとブラウザに届いています。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": SALES_PAGE,
    "components/sales-panel.tsx": SALES_PANEL,
    "lib/sales.ts": SALES_LIB,
  },
  open: "lib/sales.ts",
  panel: "browser",
  missions: [
    {
      id: "guard",
      text: "`lib/sales.ts`の1行目に`import \"server-only\";`を足し、出てくる文を読む",
      note: "このファイルをブラウザに送ろうとすると、組み立てるところで止まるようになりました。",
      done: (state) => failed(state, "server-api"),
      steps: [{ edit: { "components/sales-panel.tsx": SALES_PANEL } }],
    },
    {
      id: "props",
      text: "`getSales()`を`app/page.tsx`で呼び、`<SalesPanel sales={…} />`のように、結果だけを渡す",
      note: "ブラウザに届くのは、売上の数だけです。`lib/sales.ts`は、サーバーだけで動くファイルに変わりました。",
      done: (state) => runsOn(state, "lib/sales.ts", "server") && said(state, "482000円"),
      steps: [
        {
          edit: {
            "components/sales-panel.tsx": swap(
              SALES_PANEL,
              ['import { getSales } from "@/lib/sales";\n', ""],
              ["SalesPanel()", "SalesPanel({ sales }: { sales: number })"],
              ["  const sales = getSales();\n", ""],
            ),
          },
        },
      ],
    },
  ],
  answer: {
    "lib/sales.ts": `import "server-only";\n\n${SALES_LIB}`,
    "app/page.tsx": swap(
      SALES_PAGE,
      ['sales-panel";\n', 'sales-panel";\nimport { getSales } from "@/lib/sales";\n'],
      ["<SalesPanel />", "<SalesPanel sales={getSales()} />"],
    ),
    "components/sales-panel.tsx": swap(
      SALES_PANEL,
      ['import { getSales } from "@/lib/sales";\n', ""],
      ["SalesPanel()", "SalesPanel({ sales }: { sales: number })"],
      ["  const sales = getSales();\n", ""],
    ),
  },
  note: "鍵は、本物のプロジェクトでは`.env.local`に書き、コードには残しません。",
};
