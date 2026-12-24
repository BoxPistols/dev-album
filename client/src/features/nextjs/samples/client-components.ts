import type { NextSample } from "../core/types";
import { ROOT_LAYOUT, swap } from "./bookshop";
import { clicked, failed, runsOn, said } from "./judge";

const PRODUCT_PAGE = `import { getProduct } from "@/lib/products";

export default async function ProductPage() {
  const product = await getProduct();

  return (
    <main>
      <h1>{product.title}</h1>
      <p>{product.price}円</p>
      <button>カートに入れる</button>
    </main>
  );
}
`;

const CART_BUTTON = `import { useState } from "react";

export function CartButton() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      カートに入れる（{count}）
    </button>
  );
}
`;

/** サーバーの部品でonClickを使って止まり、小さな部品に切り出して直す */
export const CLIENT_BUTTON: NextSample = {
  id: "client-button",
  title: "押したときの処理を、小さな部品に切り出す",
  lead: "商品のページは、サーバーの部品です。ボタンを押せるようにするには、ボタンだけを`\"use client\"`の部品に分けます。先に、分けずに書くと何が起きるかを見ます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": PRODUCT_PAGE,
    "lib/products.ts": `// 本物では、データベースに問い合わせる
export async function getProduct() {
  return { title: "夜の動物園", price: 1500 };
}
`,
  },
  manageFiles: true,
  templates: [{ path: "components/cart-button.tsx", code: CART_BUTTON }],
  missions: [
    {
      id: "handler",
      text: "`app/page.tsx`の`<button>`に`onClick={() => console.log(\"押した\")}`を足し、出てくる文を読む。読んだら消す",
      note: "サーバーの部品は、画面を作ったら役目を終えます。押したときに動く処理は、ブラウザに届いていません。",
      done: (state) => failed(state, "event-handler"),
      steps: [
        { edit: { "app/page.tsx": swap(PRODUCT_PAGE, ["<button>", '<button onClick={() => console.log("押した")}>']) } },
      ],
    },
    {
      id: "split",
      text: "`components/cart-button.tsx`を足し、`app/page.tsx`の`<button>`を`<CartButton />`に置き換えて押す",
      note: "ブラウザに届くのは`cart-button.tsx`だけです。商品を読む`app/page.tsx`は、サーバーの部品のままです。",
      done: (state) =>
        said(state, "夜の動物園") &&
        /カートに入れる\D{0,2}[1-9]/.test(state.text) &&
        runsOn(state, "app/page.tsx", "server") &&
        Object.values(state.places).includes("browser"),
      steps: [
        { edit: { "app/page.tsx": withCartButton(PRODUCT_PAGE) } },
        { click: "カートに入れる（0）" },
      ],
    },
    {
      id: "whole",
      text: "切り出す代わりに、`app/page.tsx`の1行目に`\"use client\"`を書くと何が起きるかを見る",
      note: "`async`を付けてよいのは、サーバーの部品だけです。画面が出ても、本物でも同じ注意が出ます。データを読む部品をサーバーに残せるように、`\"use client\"`は小さい部品に書きます。",
      done: (state) => failed(state, "async-client"),
      steps: [{ edit: { "app/page.tsx": `"use client";\n\n${PRODUCT_PAGE}` } }],
    },
  ],
  answer: {
    "app/page.tsx": withCartButton(PRODUCT_PAGE),
    "components/cart-button.tsx": `"use client";\n\n${CART_BUTTON}`,
  },
};

function withCartButton(page: string): string {
  return swap(
    page,
    ["import {", 'import { CartButton } from "@/components/cart-button";\nimport {'],
    ["<button>カートに入れる</button>", "<CartButton />"],
  );
}

const STOCK_PAGE = `import { Panel } from "@/components/panel";

export default function Home() {
  return (
    <main>
      <h1>まちの本屋</h1>
      <Panel />
    </main>
  );
}
`;

const PANEL = `"use client";

import { useState } from "react";
import { StockList } from "./stock-list";

export function Panel() {
  const [open, setOpen] = useState(true);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>
        {open ? "在庫をたたむ" : "在庫を見る"}
      </button>
      {open && <StockList />}
    </section>
  );
}
`;

/** childrenで渡すと、中身はサーバーの部品のまま残る */
export const CLIENT_CHILDREN: NextSample = {
  id: "client-children",
  title: "開け閉めする枠に、サーバーの部品を入れる",
  lead: "`Panel`が`StockList`を`import`しているので、いまは在庫の一覧までブラウザに届いています。`children`で渡す形に変えると、届く物が減ります。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": STOCK_PAGE,
    "components/panel.tsx": PANEL,
    "components/stock-list.tsx": `import { stock } from "@/lib/stock";

export function StockList() {
  return (
    <ul>
      {stock.map((item) => (
        <li key={item.title}>
          {item.title}: {item.count}冊
        </li>
      ))}
    </ul>
  );
}
`,
    "lib/stock.ts": `export const stock = [
  { title: "夜の動物園", count: 4 },
  { title: "はじめての焚き火", count: 12 },
  { title: "海辺の時刻表", count: 7 },
];
`,
  },
  open: "components/panel.tsx",
  panel: "browser",
  missions: [
    {
      id: "toggle",
      text: "「在庫をたたむ」を押す。「ブラウザに届いた物」に、どのファイルが並んでいるかを見る",
      note: "`\"use client\"`のファイルから`import`した部品は、いっしょにブラウザへ届きます。",
      done: (state) => clicked(state, "在庫をたたむ"),
      steps: [{ click: "在庫をたたむ" }],
    },
    {
      id: "children",
      text: "`Panel`が`children`を受け取る形にし、`app/page.tsx`で`<Panel>`の中に`<StockList />`を書く",
      note: "`stock-list.tsx`と`lib/stock.ts`が、サーバーだけで動くようになりました。開け閉めは、前と同じようにできます。",
      done: (state) => runsOn(state, "components/stock-list.tsx", "server") && said(state, "夜の動物園: 4冊"),
      steps: [{ reload: true }],
    },
  ],
  answer: {
    "app/page.tsx": swap(
      STOCK_PAGE,
      ['panel";\n', 'panel";\nimport { StockList } from "@/components/stock-list";\n'],
      ["      <Panel />", "      <Panel>\n        <StockList />\n      </Panel>"],
    ),
    "components/panel.tsx": swap(
      PANEL,
      ['import { StockList } from "./stock-list";\n', ""],
      ["Panel()", "Panel({ children }: { children: React.ReactNode })"],
      ["<StockList />", "children"],
    ),
  },
};

const PRICE_PAGE = `import { BuyBox } from "@/components/buy-box";
import { Money } from "@/lib/money";

export default function BookPage() {
  return (
    <main>
      <h1>夜の動物園</h1>
      <BuyBox price={1500} releasedAt={new Date("2026-11-02")} />
    </main>
  );
}
`;

/** 渡せる値と、渡せない値 */
export const CLIENT_PROPS: NextSample = {
  id: "client-props",
  title: "ブラウザの部品に渡せる値を確かめる",
  lead: "`app/page.tsx`から`BuyBox`へ、値段の数と、発売日の`Date`を渡しています。渡す物を変えて、届く値と届かない値を確かめます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": PRICE_PAGE,
    "components/buy-box.tsx": `"use client";

import { useState } from "react";

export function BuyBox({ price, releasedAt }) {
  const [count, setCount] = useState(1);
  return (
    <section>
      <p>値段: {price}</p>
      <p>発売: {releasedAt.getFullYear()}年</p>
      <button onClick={() => setCount(count + 1)}>{count}冊買う</button>
    </section>
  );
}
`,
    "lib/money.ts": `export class Money {
  constructor(private yen: number) {}

  format() {
    return this.yen.toLocaleString("ja-JP") + "円";
  }
}
`,
  },
  missions: [
    {
      id: "function",
      text: "`<BuyBox`に`onBuy={() => console.log(\"買った\")}`を足し、出てくる文を読む。読んだら消す",
      note: "関数は、ネットワークを通して送れません。押したときの処理は、`BuyBox`の中に書きます。",
      done: (state) => failed(state, "function-prop"),
      steps: [
        { edit: { "app/page.tsx": swap(PRICE_PAGE, ["<BuyBox", '<BuyBox onBuy={() => console.log("買った")}']) } },
      ],
    },
    {
      id: "class",
      text: "`price={1500}`を`price={new Money(1500)}`に変え、出てくる文を読む",
      note: "クラスから作った物も送れません。`Date`は、Reactが送り方を知っているので、`Date`のまま届いています。",
      done: (state) => failed(state, "class-prop"),
      steps: [{ edit: { "app/page.tsx": swap(PRICE_PAGE, ["{1500}", "{new Money(1500)}"]) } }],
    },
    {
      id: "value",
      text: "`price={new Money(1500).format()}`に変えて、「1,500円」と出す",
      note: "サーバーで文字まで作り、できた文字だけを渡しました。`lib/money.ts`は、ブラウザには届きません。",
      done: (state) => said(state, "値段: 1,500円") && runsOn(state, "lib/money.ts", "server"),
      steps: [{ edit: { "app/page.tsx": swap(PRICE_PAGE, ["{1500}", "{new Money(1500).format()}"]) } }],
    },
  ],
  answer: { "app/page.tsx": swap(PRICE_PAGE, ["{1500}", "{new Money(1500).format()}"]) },
  note: "`BuyBox`が受け取る値の型は、見やすさのために省いています。本物のプロジェクトでは、`{ price: string; releasedAt: Date }`のように書きます。",
};
