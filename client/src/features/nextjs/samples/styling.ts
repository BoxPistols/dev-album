import type { NextSample } from "../core/types";
import { clicked, failed, opened, runsOn, said } from "./judge";

/** 「Tailwind / MUI」と「CSS Modules / styled-components」に置く見本 */

const TAILWIND_LAYOUT = `import "./globals.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="bg-white text-zinc-900">{children}</body>
    </html>
  );
}
`;

const PRICE_PAGE = `const plans = [
  { name: "読むだけ", price: "0円" },
  { name: "取り置き", price: "300円" },
];

export default function PricePage() {
  return (
    <main className="p-2">
      <h1 className="text-xl font-bold">会員の種類</h1>
      <ul className="mt-4 grid gap-3">
        {plans.map(({ name, price }) => (
          <li key={name} className="rounded-lg border border-zinc-300 p-4">
            <p className="font-bold text-brand">{name}</p>
            <p className="text-2xl">{price}</p>
            <a href="#join" className="mt-2 inline-block rounded bg-brand px-4 py-2 text-white">
              申し込む
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
`;

const BRAND_CSS = `@import "tailwindcss";

@theme {
  --color-brand: #0f766e;
}
`;

/** テーマの色。コメントと改行は、色の値に含めない */
const brandOf = (css = ""): string => {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
  return /--color-brand ?: ?([^;} ][^;}]*)/.exec(plain)?.[1].trim().toLowerCase() ?? "";
};

/** 色として読めるか。`#`を忘れた形や、桁の足りない形は色にならない。名前の綴りは、ブラウザに尋ねたときだけ分かる */
const isColor = (value: string): boolean =>
  globalThis.CSS?.supports?.("color", value) ??
  /^(#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|[a-z]+|[a-z-]+\(.+\))$/.test(value);

/** 2列以上に並べる`<ul>`。`grid-cols-[1fr_1fr]`のように、列を自分で書く形も読む */
const TWO_COLUMNS = /<ul[^>]*class="[^"]*grid-cols-([2-9]|1\d|\[(repeat\((?!0*1\b)|[^\]_(]*(\([^)]*\)[^\]_(]*)*_))/;

/** テーマの色と、クラスだけで変える見た目 */
export const TAILWIND_THEME: NextSample = {
  id: "tailwind-theme",
  title: "クラスとテーマの色で、見た目を変える",
  lead: "`app/page.tsx`は、`\"use client\"`の無いサーバーの部品です。クラスを足しても、ブラウザに届く部品は0個のまま、見た目だけが変わります。",
  files: {
    "app/globals.css": BRAND_CSS,
    "app/layout.tsx": TAILWIND_LAYOUT,
    "app/page.tsx": PRICE_PAGE,
  },
  panel: "browser",
  missions: [
    {
      id: "theme",
      text: "`app/globals.css`の`--color-brand`を、別の色（例: `#9d174d`）に変える",
      note: "`@theme`に`--color-brand`と書いたので、`text-brand`や`bg-brand`が使えます。1か所を変えると、文字とボタンの両方が変わりました。",
      done: ({ files, text }) => {
        const color = brandOf(files["app/globals.css"]);
        // 書き換えた色で画面が出るまで、textは空
        return text !== "" && isColor(color) && color !== "#0f766e";
      },
      steps: [{ go: "/" }],
    },
    {
      id: "grid",
      text: "`<ul>`に`grid-cols-2`を足し、2枚のカードを横に並べる",
      note: "`sm:grid-cols-2`と書くと、画面の幅が640px以上のときだけ横に並びます。",
      done: ({ html }) => TWO_COLUMNS.test(html),
      steps: [{ go: "/" }],
    },
    {
      id: "hover",
      text: "「申し込む」に`hover:opacity-80`を足し、触れたときだけ薄くする",
      note: "触れたときの見た目はCSSで変わるので、`\"use client\"`は要りません。",
      done: ({ html, delivered }) => /<a[^>]*class="[^"]*hover:/.test(html) && delivered.clientFiles.length === 0,
      steps: [{ go: "/" }],
    },
  ],
  answer: {
    "app/globals.css": BRAND_CSS.replace("#0f766e", "#9d174d"),
    "app/page.tsx": PRICE_PAGE.replace("mt-4 grid gap-3", "mt-4 grid grid-cols-2 gap-3").replace(
      "text-white",
      "text-white hover:opacity-80",
    ),
  },
  note: "この枠では、Tailwindが画面の中のクラスを読んでCSSを作ります。本物は、ビルドのときにファイルの文字からクラスを探すので、`bg-${color}`のように組み立てた名前のCSSは作られません。",
};

const REPORT_PAGE = `import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  return (
    <main>
      <h1>今月の売上</h1>
      <p>1,240,000円</p>
      <Button variant="contained">レポートを開く</Button>
    </main>
  );
}
`;

const REPORT_BUTTON = `"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ReportButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button variant="contained" onClick={() => setIsOpen(true)}>
        レポートを開く
      </Button>
      {isOpen && <p>レポートを開きました</p>}
    </>
  );
}
`;

/** 部品の集まりを、サーバーの部品から使うときの分け方 */
export const LIBRARY_BOUNDARY: NextSample = {
  id: "library-boundary",
  title: "部品集のボタンを、どこから使うか",
  lead: "`components/ui/button.tsx`は、MUIの`Button`の代わりです。MUIと同じく、1行目に`\"use client\"`が書いてあります。`app/page.tsx`は、サーバーの部品です。",
  files: {
    "app/layout.tsx": `export default function RootLayout({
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
`,
    "app/page.tsx": REPORT_PAGE,
    "components/ui/button.tsx": `"use client";

type ButtonProps = {
  variant?: "text" | "contained";
  onClick?: () => void;
  children: React.ReactNode;
};

const looks = {
  text: { background: "transparent", color: "inherit" },
  contained: { background: "#1d4ed8", color: "#ffffff" },
};

export function Button({ variant = "text", onClick, children }: ButtonProps) {
  return (
    <button style={looks[variant]} onClick={onClick}>
      {children}
    </button>
  );
}
`,
  },
  manageFiles: true,
  templates: [{ path: "components/report-button.tsx", code: REPORT_BUTTON }],
  missions: [
    {
      id: "pass-function",
      text: "`app/page.tsx`の`<Button>`に`onClick={() => alert(\"開く\")}`を足し、出てくる文を読む",
      note: "`Button`は使えても、サーバーの部品から関数は渡せません。文字や数、`children`なら渡せます。",
      done: (state) => failed(state, "event-handler") || failed(state, "function-prop"),
      steps: [
        {
          edit: {
            "app/page.tsx": REPORT_PAGE.replace('variant="contained"', 'variant="contained" onClick={() => alert("開く")}'),
          },
        },
      ],
    },
    {
      id: "split",
      text: "`components/report-button.tsx`を足して`app/page.tsx`から使い、押すと「レポートを開きました」と出るようにする",
      note: "押したときの処理を持つ小さな部品だけを分けました。`app/page.tsx`は、サーバーの部品のままです。",
      done: (state) =>
        clicked(state, "レポートを開く") && said(state, "レポートを開きました") && runsOn(state, "app/page.tsx", "server"),
      steps: [
        {
          edit: {
            "app/page.tsx": REPORT_PAGE.replace(
              'import { Button } from "@/components/ui/button";',
              'import { ReportButton } from "@/components/report-button";',
            ).replace('<Button variant="contained">レポートを開く</Button>', "<ReportButton />"),
          },
        },
        { click: "レポートを開く" },
      ],
    },
  ],
  answer: {
    "app/page.tsx": REPORT_PAGE.replace(
      'import { Button } from "@/components/ui/button";',
      'import { ReportButton } from "@/components/report-button";',
    ).replace('<Button variant="contained">レポートを開く</Button>', "<ReportButton />"),
    "components/report-button.tsx": REPORT_BUTTON,
  },
  note: "MUIそのものは読み込めないので、同じ置き方の小さなボタンで試します。",
};

const card = (name: string, heading: string, text: string, isModule: boolean): string => {
  const file = name.toLowerCase();
  return `${isModule ? `import styles from "./${file}.module.css";` : `import "./${file}.css";`}

export function ${name}() {
  return (
    <section>
      <h2 className=${isModule ? "{styles.title}" : '"title"'}>${heading}</h2>
      <p>${text}</p>
    </section>
  );
}
`;
};

const titleCss = (background: string): string => `.title {
  color: white;
  background: ${background};
}
`;

const noticeCss = titleCss("crimson");
const salesCss = titleCss("darkgreen");
const notice = (isModule: boolean) => card("Notice", "お知らせ", "水曜日はお休みです。", isModule);
const sales = (isModule: boolean) => card("Sales", "売り出し", "図鑑が2割引きです。", isModule);

/** 同じ名前のクラスがぶつかる所と、分ける方法 */
export const CSS_MODULES_SCOPE: NextSample = {
  id: "css-modules-scope",
  title: "同じ名前のクラスが、ぶつかる所を直す",
  lead: "`notice.css`は見出しの地を赤（`crimson`）に、`sales.css`は緑（`darkgreen`）にするつもりです。どちらも`.title`と書いたので、両方が同じ色になっています。",
  files: {
    "app/layout.tsx": `export default function RootLayout({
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
`,
    "app/page.tsx": `import { Notice } from "@/components/notice";
import { Sales } from "@/components/sales";

export default function Home() {
  return (
    <main>
      <Notice />
      <Sales />
    </main>
  );
}
`,
    "components/notice.tsx": notice(false),
    "components/notice.css": noticeCss,
    "components/sales.tsx": sales(false),
    "components/sales.css": salesCss,
  },
  open: "components/notice.tsx",
  manageFiles: true,
  missions: [
    {
      id: "module",
      text: "`notice.css`の名前を`notice.module.css`に変え、`notice.tsx`で`import styles from \"./notice.module.css\"`と`className={styles.title}`を使う",
      note: "クラスの名前が、ファイルごとに別の名前へ変わりました。「ブラウザに届いた物」のHTMLで、`class`を見比べられます。",
      done: (state) => opened(state, "/") && /<h2 class="notice_title__\w+">お知らせ/.test(state.html),
      steps: [{ go: "/" }],
    },
    {
      id: "both",
      text: "`sales.css`も同じように直し、どちらの`.title`も、ほかのファイルとぶつからないようにする",
      note: "名前が重ならないので、読み込む順番を気にせずに`.title`と書けます。",
      done: ({ html }) => /<h2 class="notice_title__\w+">/.test(html) && /<h2 class="sales_title__\w+">/.test(html),
      steps: [{ reload: true }],
    },
    {
      id: "typo",
      text: "`styles.title`を`styles.titel`のように書き間違え、画面とHTMLを見る。見たら戻す",
      note: "間違いの知らせは出ず、`class`が付かないだけでした。色が付かないときは、まず名前を見比べます。",
      done: ({ files, html }) => {
        const code = files["components/notice.tsx"] ?? "";
        // .moduleの付け忘れでも、classは付かない。CSS Modulesを読み込んでいるときだけ数える
        return code.includes("notice.module.css") && /className=\{styles\.\w+\}/.test(code) && /<h2>お知らせ/.test(html);
      },
      steps: [{ edit: { "components/notice.tsx": notice(true).replace("styles.title", "styles.titel") } }],
    },
  ],
  answer: {
    "components/notice.css": null,
    "components/notice.module.css": noticeCss,
    "components/notice.tsx": notice(true),
    "components/sales.css": null,
    "components/sales.module.css": salesCss,
    "components/sales.tsx": sales(true),
  },
  note: "変わったあとの名前の形は、本物と違います（16.5.3の開発サーバーでは`notice-module__`で始まり、本番のビルドではさらに短くなりました）。",
};
