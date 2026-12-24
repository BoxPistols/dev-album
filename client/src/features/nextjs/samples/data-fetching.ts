import type { LabState, MockApi, NextSample } from "../core/types";
import { navLayout, ROOT_LAYOUT, swap } from "./bookshop";
import { lastRequest, logged, said } from "./judge";
import { finishedFetches, oneByOne, sideBySide } from "./requests";

const api = (path: string, label: string, delay: number, reply: MockApi["reply"]): MockApi => ({
  url: `https://api.example.com/${path}`,
  label,
  delay,
  reply,
});

const IN_ORDER = `  const user = await getJson("user");
  const orders = await getJson("orders");
  const news = await getJson("news");
`;
const AT_ONCE = `  const [user, orders, news] = await Promise.all([
    getJson("user"),
    getJson("orders"),
    getJson("news"),
  ]);
`;
const DASHBOARD = `async function getJson(path: string) {
  const res = await fetch("https://api.example.com/" + path, {
    cache: "no-store",
  });
  return res.json();
}

export default async function DashboardPage() {
${IN_ORDER}
  return (
    <main>
      <h1>{user.name}さんのページ</h1>
      <p>注文: {orders.count}件</p>
      <p>お知らせ: {news.title}</p>
    </main>
  );
}
`;

const onDashboard = (state: LabState) => state.url === "/dashboard" && said(state, "青木さんのページ");

/** 順番に待つか、並べて待つか */
export const FETCH_PARALLEL: NextSample = {
  id: "fetch-parallel",
  title: "3つのデータを、順番に待つ・並べて待つ",
  lead: "`/dashboard`は、3つのAPIに聞いてから画面を作ります。返事は、どれも1秒かかります。`await`の並べ方で、待つ時間がどう変わるかを「サーバーの記録」で見ます。",
  files: {
    "app/layout.tsx": navLayout([
      ["/", "トップ"],
      ["/dashboard", "ダッシュボード"],
    ]),
    "app/page.tsx": `export default function Home() {
  return <h1>まちの本屋</h1>;
}
`,
    "app/dashboard/page.tsx": DASHBOARD,
  },
  open: "app/dashboard/page.tsx",
  apis: [
    api("user", "会員のAPI", 1000, () => ({ json: { name: "青木" } })),
    api("orders", "注文のAPI", 1000, () => ({ json: { count: 3 } })),
    api("news", "お知らせのAPI", 1000, () => ({ json: { title: "棚卸しのため8日はお休みです" } })),
  ],
  missions: [
    {
      id: "in-order",
      text: "「ダッシュボード」を押し、3つの問い合わせが1つずつ順番に進むことを見る",
      note: "2つめの`await`は、1つめの返事が届いてから始まります。1秒が3回で、約3秒かかりました。",
      done: (state) => onDashboard(state) && oneByOne(finishedFetches(state)),
      steps: [{ edit: { "app/dashboard/page.tsx": DASHBOARD } }, { go: "/dashboard" }],
    },
    {
      id: "at-once",
      text: "3つの`getJson(…)`を`await Promise.all([…])`にまとめて、もう一度開く",
      note: "3つがほとんど同時に始まり、約1秒で画面が出ました。",
      done: (state) => onDashboard(state) && sideBySide(finishedFetches(state)),
      steps: [{ edit: { "app/dashboard/page.tsx": swap(DASHBOARD, [IN_ORDER, AT_ONCE]) } }, { go: "/dashboard" }],
    },
    {
      id: "slowest",
      text: "まとめたまま、「お知らせのAPI」の返事を3秒に変えて開く",
      note: "約3秒に延びました。並べて待つ時間は、いちばん遅い1つで決まります。",
      done: (state) => {
        const times = finishedFetches(state).map(({ ms }) => ms).sort((a, b) => a - b);
        return onDashboard(state) && sideBySide(finishedFetches(state)) && times[times.length - 1] > times[0] * 1.8;
      },
      steps: [{ api: "https://api.example.com/news", delay: 3000 }, { go: "/dashboard" }],
    },
  ],
  answer: { "app/dashboard/page.tsx": swap(DASHBOARD, [IN_ORDER, AT_ONCE]) },
  note: "`cache: \"no-store\"`は、開かれるたびに聞きに行く書き方です。返事までの時間は、この見本で決めた値で、本物ではAPIの速さやサーバーとの距離で変わります。",
};

const STOCK_URL = "https://api.example.com/stock";
const PLAIN = `fetch("${STOCK_URL}")`;
const FORCED = `fetch("${STOCK_URL}", { cache: "force-cache" })`;
const TIMED = `fetch("${STOCK_URL}", { next: { revalidate: 10 } })`;
const STOCK_PAGE = `export default async function StockPage() {
  const res = await ${PLAIN};
  const stock = await res.json();

  return (
    <main>
      <h1>夜の動物園</h1>
      <p>在庫は{stock.left}冊です（{stock.asked}回目の返事）</p>
    </main>
  );
}
`;
const PAGE = "app/page.tsx";
const fetchedWith = (state: LabState, cache: string) =>
  lastRequest(state).some((entry) => entry.kind === "fetch" && entry.cache === cache);

/** 読み直しても、残した返事が使われるか */
export const FETCH_CACHE: NextSample = {
  id: "fetch-cache",
  title: "読み込み直したとき、返事は使い回されるか",
  lead: "在庫のAPIは、聞かれるたびに1冊減った数を返します。`fetch`の2つめの値を変えて読み込み直し、数が動くかどうかを見ます。",
  files: { "app/layout.tsx": ROOT_LAYOUT, [PAGE]: STOCK_PAGE },
  apis: [
    api("stock", "在庫のAPI", 300, (_, count) => ({ json: { left: Math.max(0, 31 - count), asked: count } })),
  ],
  clock: [5, 10],
  missions: [
    {
      id: "every-time",
      text: "そのまま2回読み込み直し、数が毎回変わることを見る",
      note: "何も書かない`fetch`は、返事を残しません。リクエストのたびに、APIに聞きに行きます。",
      done: (state) =>
        state.visits.length >= 3 &&
        state.log.filter(({ kind, cache }) => kind === "fetch" && (cache === undefined || cache === "skip")).length >= 3,
      steps: [{ edit: { [PAGE]: STOCK_PAGE } }, { reload: true }, { reload: true }],
    },
    {
      id: "keep",
      text: "`fetch`の2つめに`{ cache: \"force-cache\" }`を足し、読み込み直しても数が変わらないことを見る",
      note: "「サーバーの記録」に、残してある返事を使ったと出ました。この書き方には、期限がありません。",
      done: (state) => state.files[PAGE]?.includes("force-cache") && fetchedWith(state, "hit"),
      steps: [{ edit: { [PAGE]: swap(STOCK_PAGE, [PLAIN, FORCED]) } }, { reload: true }, { reload: true }],
    },
    {
      id: "expire",
      text: "2つめを`{ next: { revalidate: 10 } }`に変え、「10秒進める」のあとで2回読み込み直す",
      note: "期限の後の1回目は、残してある古い数をすぐに返し、裏で聞き直しました。新しい数は、その次から出ます。",
      done: (state) => logged(state, ({ kind, cache }) => kind === "fetch" && cache === "stale") && fetchedWith(state, "hit"),
      steps: [
        { edit: { [PAGE]: swap(STOCK_PAGE, [PLAIN, TIMED]) } },
        { reload: true },
        { clock: 10 },
        { reload: true },
        { reload: true },
      ],
    },
  ],
  answer: { [PAGE]: swap(STOCK_PAGE, [PLAIN, TIMED]) },
  note: "`npm run dev`での動きです。公開用に組み立てると、何も書かない`fetch`だけのページは先に1回作られ、読み込み直しても変わらなくなります。",
};

const BOOK_PAGE = `import { Related } from "@/components/related";
import { Reviews } from "@/components/reviews";

export default function BookPage() {
  return (
    <main>
      <h1>夜の動物園</h1>
      <p>1500円</p>
      <Reviews />
      <Related />
    </main>
  );
}
`;
const REVIEWS_WAIT = "<p>感想を読んでいます…</p>";
const RELATED_WAIT = "<p>近い本を探しています…</p>";
const BOTH_APART = swap(
  BOOK_PAGE,
  ['import { Related }', 'import { Suspense } from "react";\nimport { Related }'],
  ["      <Reviews />", `      <Suspense fallback={${REVIEWS_WAIT}}>\n        <Reviews />\n      </Suspense>`],
  ["      <Related />", `      <Suspense fallback={${RELATED_WAIT}}>\n        <Related />\n      </Suspense>`],
);

/** 何番目の区切りで、その文字が届いたか。まだなら-1 */
const chunkOf = ({ delivered }: LabState, text: string) => delivered.html.findIndex((chunk) => chunk.text.includes(text));

/** 遅い部分だけを<Suspense>で囲む */
export const FETCH_STREAM: NextSample = {
  id: "fetch-stream",
  title: "遅い部分だけを後から届ける",
  lead: "感想のAPIは3秒、近い本のAPIは1秒かかります。いまは、3秒たつまで本の題も出ません。遅い部品を`<Suspense>`で囲み、出る順番を変えます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": BOOK_PAGE,
    "components/reviews.tsx": `export async function Reviews() {
  const res = await fetch("https://api.example.com/reviews", {
    cache: "no-store",
  });
  const review = await res.json();
  return <p>感想: {review.text}</p>;
}
`,
    "components/related.tsx": `export async function Related() {
  const res = await fetch("https://api.example.com/related", {
    cache: "no-store",
  });
  const book = await res.json();
  return <p>近い本: {book.title}</p>;
}
`,
  },
  panel: "browser",
  apis: [
    api("reviews", "感想のAPI", 3000, () => ({ json: { text: "眠る前に少しずつ読みました" } })),
    api("related", "近い本のAPI", 1000, () => ({ json: { title: "海辺の時刻表" } })),
  ],
  missions: [
    {
      id: "wrap",
      text: "`react`から`Suspense`を読み込み、2つの部品を`<Suspense fallback={<p>読んでいます…</p>}>`で囲む",
      note: "本の題と値段が先に届き、待っている部分には`fallback`が出ました。「最初に届いたHTML」が、いくつかに分かれています。",
      done: (state) => {
        const title = chunkOf(state, "夜の動物園");
        return title >= 0 && chunkOf(state, "眠る前に") > title;
      },
      steps: [
        {
          edit: {
            "app/page.tsx": swap(
              BOOK_PAGE,
              ['import { Related }', 'import { Suspense } from "react";\nimport { Related }'],
              [
                "      <Reviews />\n      <Related />",
                `      <Suspense fallback={${REVIEWS_WAIT}}>\n        <Reviews />\n        <Related />\n      </Suspense>`,
              ],
            ),
          },
        },
      ],
    },
    {
      id: "apart",
      text: "`<Reviews />`と`<Related />`を、別々の`<Suspense>`で囲み、近い本が先に出ることを見る",
      note: "コードの順番ではなく、データがそろった順に画面へ入りました。",
      done: (state) => {
        const related = chunkOf(state, "近い本: ");
        // 1つのSuspenseでも、HTMLの続きは分かれて届く。画面に別々に出るのは、囲みを分けたときだけ
        const wraps = Object.values(state.files).join("\n").match(/<Suspense\b/g) ?? [];
        return wraps.length >= 2 && related >= 0 && chunkOf(state, "眠る前に") > related;
      },
      steps: [{ edit: { "app/page.tsx": BOTH_APART } }],
    },
  ],
  answer: { "app/page.tsx": BOTH_APART },
  note: "`cache: \"no-store\"`は、開かれるたびに聞きに行く書き方です。書かないと、公開用に組み立てるときに感想まで入ったページが先に作られ、あとから届く動きは見られません。",
};
