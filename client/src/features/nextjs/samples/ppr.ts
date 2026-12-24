import type { BandSample } from "../timeline/types";
import type { LabState, NextSample } from "../core/types";
import { failed, opened, said } from "./judge";

/** 静的な殻と、後から届く部分を見る見本 */

/** 同じ商品ページを、3つの返し方で比べる */
export const PPR_TIMING: BandSample = {
  id: "ppr-timing",
  title: "殻が先に届き、残りがあとから入る",
  lead: "商品のページを開いてからの時間です。返し方を切り替えて、見出しと在庫がいつ見えるかを比べます。",
  length: 2000,
  plans: [
    {
      id: "all",
      label: "全部そろえてから返す",
      parts: [
        { label: "見出しと説明", stages: [[0, "server"], [1500, "send"], [1600, "shown"]] },
        { label: "在庫（毎回変わる）", stages: [[0, "server"], [1500, "send"], [1600, "shown"]] },
      ],
      moments: [
        { at: 0, text: "サーバーが在庫を調べています。見出しは作り終えていますが、いっしょに待たされています" },
        { at: 1500, text: "在庫が分かり、ページ全体をまとめて送っています" },
        { at: 1600, text: "全部が同時に見えました。それまでは、白い画面でした" },
      ],
    },
    {
      id: "wide",
      label: "PPR: 境界でページ全体を包む",
      parts: [
        { label: "見出しと説明", stages: [[0, "build"], [50, "send"], [150, "fallback"], [1500, "send"], [1600, "shown"]] },
        { label: "在庫（毎回変わる）", stages: [[0, "build"], [50, "send"], [150, "fallback"], [1500, "send"], [1600, "shown"]] },
      ],
      moments: [
        { at: 0, text: "作り置きの殻はあります。ただし、中に入っているのは「読み込み中」だけです" },
        { at: 50, text: "殻を送っています" },
        { at: 150, text: "「読み込み中」が見えました。見出しも境界の中なので、まだ出せません" },
        { at: 1500, text: "在庫が分かり、見出しといっしょに送っています" },
        { at: 1600, text: "見出しと在庫が同時に入れ替わりました" },
      ],
    },
    {
      id: "narrow",
      label: "PPR: 在庫だけを包む",
      parts: [
        { label: "見出しと説明", stages: [[0, "build"], [50, "send"], [150, "shown"]] },
        { label: "在庫（毎回変わる）", stages: [[0, "server"], [150, "fallback"], [1500, "send"], [1600, "shown"]] },
      ],
      moments: [
        { at: 0, text: "見出しと説明は、作り置きの殻に入っています。サーバーは在庫だけを調べ始めました" },
        { at: 50, text: "殻を送っています" },
        { at: 150, text: "見出しと説明が読めます。在庫の場所にだけ「読み込み中」が出ています" },
        { at: 1500, text: "在庫が分かり、その部分だけを送っています" },
        { at: 1600, text: "「読み込み中」が、在庫の数に入れ替わりました" },
      ],
    },
  ],
  note: "時間は、在庫を調べるのに1.5秒かかる場合の例です。回線や端末の速さで変わります。",
};

const STOCK = "https://api.example.com/stock";

const CONFIG = `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
};

export default nextConfig;
`;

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

const WIDE = `import { Suspense } from "react";

export default function Page() {
  return (
    <Suspense fallback={<p>読み込み中…</p>}>
      <Stock />
    </Suspense>
  );
}

async function Stock() {
  const res = await fetch("${STOCK}");
  const { count } = await res.json();

  return (
    <main>
      <h1>土鍋</h1>
      <p>ごはんが3合炊けます。</p>
      <p>在庫: あと{count}個</p>
    </main>
  );
}
`;

const narrow = (inside: string, head = "") => `${head}import { Suspense } from "react";

export default function Page() {
  return (
    <main>
      <h1>土鍋</h1>
      <p>ごはんが3合炊けます。</p>
      <Suspense fallback={<p>在庫を調べています…</p>}>
        <Stock />
      </Suspense>
    </main>
  );
}

async function Stock() {
${inside}  const res = await fetch("${STOCK}");
  const { count } = await res.json();

  return <p>在庫: あと{count}個</p>;
}
`;

const NARROW = narrow("");

const kindOfTop = ({ build }: LabState) => build?.find(({ path }) => path === "/")?.kind;
/** はじめに届いたHTMLに、その文字が入っているか */
const inShell = ({ delivered }: LabState, text: string) => delivered.html[0]?.text.replace(/<!-- -->/g, "").includes(text) === true;

/** Suspenseの境界を動かし、殻に入る物を変える */
export const PPR_BOUNDARY: NextSample = {
  id: "ppr-boundary",
  title: "Suspenseの境界を動かして、殻を広げる",
  lead: "`Suspense`でページ全体を包んでいるので、殻には「読み込み中…」しか入っていません。境界を在庫だけに狭めると、見出しが先に届きます。",
  files: { "next.config.ts": CONFIG, "app/layout.tsx": LAYOUT, "app/page.tsx": WIDE },
  mode: "production",
  panel: "browser",
  apis: [{ url: STOCK, label: "在庫のAPI", delay: 1500, reply: (_, count) => ({ json: { count: Math.max(1, 13 - count) } }) }],
  missions: [
    {
      id: "narrow",
      text: "`<h1>`と説明の`<p>`を`Suspense`の外へ出してビルドし、「ブラウザに届いた物」で、はじめのHTMLを見る",
      note: "見出しと説明が、ビルドのときに作った殻に入りました。待つのは在庫の1行だけです。",
      done: (state) => kindOfTop(state) === "partial" && inShell(state, "土鍋") && !inShell(state, "在庫: あと") && said(state, "在庫: あと"),
      steps: [{ build: true }, { go: "/" }],
    },
    {
      id: "outside",
      text: "`Suspense`のタグを消し、`<Stock />`だけを残してビルドし、出る間違いを読む",
      note: "毎回変わる物を境界の外で待つと、殻を作れません。`cacheComponents`が有効なときは、公開する前のビルドで気づけます。",
      done: (state) => failed(state, "blocking-route"),
      steps: [
        { edit: { "app/page.tsx": NARROW.replace(/ {6}<Suspense[^\n]*\n {8}<Stock \/>\n {6}<\/Suspense>/, "      <Stock />") } },
        { build: true },
      ],
    },
    {
      id: "cached",
      text: "`Stock`の1行目に`\"use cache\";`を書いてビルドし、在庫も殻に入るのを見る",
      note: "表の印が`◐`から`○`に変わりました。待ち時間は無くなりますが、期限が来るまで同じ数が出ます。在庫のような数には向きません。",
      done: (state) => kindOfTop(state) === "static" && inShell(state, "在庫: あと") && opened(state, "/"),
      steps: [{ edit: { "app/page.tsx": narrow(`  "use cache";\n`) } }, { build: true }, { go: "/" }],
    },
  ],
  answer: { "app/page.tsx": NARROW },
  note: "作り置きの殻がCDNから届く速さは、この枠では再現していません。先に届く中身と順番を見ます。",
};

const SALES = "https://api.example.com/sales";
const ORDERS = "https://api.example.com/orders";

const dashboard = (body: string) => `import { Suspense } from "react";

export default function Page() {
  return (
    <main>
      <h1>今日の店</h1>
${body}
    </main>
  );
}

async function Sales() {
  const res = await fetch("${SALES}");
  const { total } = await res.json();
  return <p>売上: {total}円</p>;
}

async function Orders() {
  const res = await fetch("${ORDERS}");
  const { latest } = await res.json();
  return <p>最新の注文: {latest}</p>;
}
`;

const TOGETHER = dashboard(`      <Suspense fallback={<p>読み込み中…</p>}>
        <Sales />
        <Orders />
      </Suspense>`);

const APART = dashboard(`      <Suspense fallback={<p>売上を集計しています…</p>}>
        <Sales />
      </Suspense>
      <Suspense fallback={<p>注文を調べています…</p>}>
        <Orders />
      </Suspense>`);

/** その文字が入ったHTMLが、開いてから何ミリ秒後に届いたか */
const arrivedAt = ({ delivered }: LabState, text: string) => delivered.html.find((part) => part.text.includes(text))?.at;
/** 殻の中に、あとから入れ替わる場所が2つ以上あるか。1つの境界の中では、早く届いた物も隠れたまま待つ */
const isApart = ({ delivered }: LabState) => (delivered.html[0]?.text.match(/<template id="B:/g) ?? []).length >= 2;

/** 境界が分かれていて、firstの方がsecondより先に届いたか */
function cameFirst(state: LabState, first: string, second: string): boolean {
  const [early, late] = [arrivedAt(state, first), arrivedAt(state, second)];
  return isApart(state) && early !== undefined && late !== undefined && early < late;
}

/** 境界を分け、早く分かった物から見せる */
export const PPR_APART: NextSample = {
  id: "ppr-apart",
  title: "境界を2つに分けて、早い方から見せる",
  lead: "売上の集計は2秒、注文は0.5秒で分かります。1つの`Suspense`で包んでいるので、注文も2秒待たされています。",
  files: { "next.config.ts": CONFIG, "app/layout.tsx": LAYOUT, "app/page.tsx": TOGETHER },
  mode: "production",
  panel: "browser",
  apis: [
    { url: SALES, label: "売上のAPI", delay: 2000, reply: () => ({ json: { total: 48200 } }) },
    { url: ORDERS, label: "注文のAPI", delay: 500, reply: () => ({ json: { latest: "土鍋 1点" } }) },
  ],
  missions: [
    {
      id: "apart",
      text: "`<Sales />`と`<Orders />`を、別々の`Suspense`で包んでビルドし、注文が先に出るのを見る",
      note: "2つは同時に調べ始めていて、分かった方から順に画面へ入ります。「ブラウザに届いた物」で、届いた時刻の差も見られます。",
      done: (state) => cameFirst(state, "最新の注文: ", "売上: "),
      steps: [{ build: true }, { go: "/" }],
    },
    {
      id: "slower",
      text: "「注文のAPI」の待ち時間を売上より長くして再読み込みし、順番が入れ替わるのを見る",
      note: "コードに書いた順ではなく、答えが届いた順に入ります。画面の場所は、書いた順のままです。",
      done: (state) => cameFirst(state, "売上: ", "最新の注文: "),
      steps: [{ api: ORDERS, delay: 3000 }, { reload: true }],
    },
  ],
  answer: { "app/page.tsx": APART },
  note: "待ち時間は、この枠のために決めた物です。",
};
