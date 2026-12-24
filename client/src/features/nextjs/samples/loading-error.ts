import type { LabState, NextSample } from "../core/types";
import { navLayout, swap } from "./bookshop";
import { clicked, lastRequest, opened, said } from "./judge";

const LAYOUT = navLayout([
  ["/", "トップ"],
  ["/books", "本の一覧"],
]);
const HOME = `export default function Home() {
  return <h1>まちの本屋</h1>;
}
`;
const BOOKS_API = "https://api.example.com/books";
const BOOKS_PAGE = `export default async function BooksPage() {
  const res = await fetch("${BOOKS_API}", { cache: "no-store" });
  if (!res.ok) throw new Error("本のAPIが失敗しました");
  const books = await res.json();

  return (
    <main>
      <h1>本の一覧</h1>
      <ul>
        {books.map((title) => (
          <li key={title}>{title}</li>
        ))}
      </ul>
    </main>
  );
}
`;
const BOOKS = ["夜の動物園", "はじめての焚き火", "海辺の時刻表"];

const LOADING = "app/books/loading.tsx";
const LOADING_CODE = `export default function BooksLoading() {
  return (
    <main aria-busy="true">
      <h1>本の一覧</h1>
      <p>本を棚から出しています…</p>
    </main>
  );
}
`;
const WAITING = "本を棚から出しています";

/** loading.tsxを足すと、待っている間の画面が先に出る */
export const LOADING_SKELETON: NextSample = {
  id: "loading-skeleton",
  title: "loading.tsxを足して、待っている間の画面を出す",
  lead: "本のAPIは、返事に3秒かかります。`loading.tsx`を足す前と後で、リンクを押した直後の画面を見比べます。",
  files: { "app/layout.tsx": LAYOUT, "app/page.tsx": HOME, "app/books/page.tsx": BOOKS_PAGE },
  open: "app/books/page.tsx",
  manageFiles: true,
  templates: [{ path: LOADING, code: LOADING_CODE }],
  apis: [{ url: BOOKS_API, label: "本のAPI", delay: 3000, reply: () => ({ json: BOOKS }) }],
  missions: [
    {
      id: "before",
      text: "「本の一覧」を押し、画面が切り替わるまで待つ",
      note: "データがそろうまで、前のページが出たままでした。押せたのかどうかが、画面から分かりません。",
      done: (state) => !(LOADING in state.files) && opened(state, "/books", "navigation") && said(state, BOOKS[0]),
      steps: [{ edit: { [LOADING]: null } }, { go: "/" }, { click: "本の一覧" }],
    },
    {
      id: "after",
      text: `\`${LOADING}\`を足し、「トップ」に戻ってから、もう一度「本の一覧」を押す`,
      note: "押すとすぐに画面が切り替わり、本が届いたところで中身が入れ替わりました。上のリンクは、待っている間も使えます。",
      done: (state) => state.url === "/books" && state.visits.at(-1)?.via === "navigation" && said(state, WAITING),
      steps: [{ edit: { [LOADING]: LOADING_CODE } }, { click: "トップ" }, { click: "本の一覧" }],
    },
    {
      id: "document",
      text: "`/books`のまま読み込み直し、「ブラウザに届いた物」で、HTMLが2回に分かれて届いたことを見る",
      note: "`loading.tsx`は、`page.tsx`を`<Suspense>`で囲む書き方の省略です。はじめに開いたときも、先に送れます。",
      done: (state) =>
        waitedByLink(state) &&
        state.visits.at(-1)?.via === "document" &&
        chunkOf(state, WAITING) >= 0 &&
        chunkOf(state, BOOKS[0]) > chunkOf(state, WAITING),
      steps: [{ go: "/books" }],
    },
  ],
  answer: { [LOADING]: LOADING_CODE },
  note: "`cache: \"no-store\"`は、開かれるたびに聞きに行く書き方です。書かないと、公開用に組み立てるときにページが先に作られ、待つ画面は出ません。公開したサイトでは、リンクが見えたときに`loading.tsx`の画面まで先に取っておくので、もっと早く切り替わります。",
};

/** loading.tsxを足したあとに、リンクから開いたことがあるか。足したときの読み込み直しは数えない */
const waitedByLink = ({ log }: LabState) =>
  log.some(({ file, request }) => file === LOADING && log.some(({ id, via }) => id === request && via === "navigation"));

const chunkOf = ({ delivered }: LabState, text: string) => delivered.html.findIndex((chunk) => chunk.text.includes(text));

const ERROR = "app/books/error.tsx";
const ERROR_CODE = `"use client";

export default function BooksError({ error, retry, reset }) {
  return (
    <section>
      <h2>本の一覧を出せませんでした</h2>
      <p>{error.message}</p>
      <button onClick={() => retry()}>もう一度試す</button>{" "}
      <button onClick={() => reset()}>描き直す</button>
    </section>
  );
}
`;
const ERROR_TITLE = "本の一覧を出せませんでした";

/** わざと失敗させ、error.tsxで受け止めて、元に戻す */
export const ERROR_RETRY: NextSample = {
  id: "error-retry",
  title: "わざと失敗させて、error.tsxで受け止める",
  lead: "「本のAPI」の「失敗（500）を返す」に印を付けると、`/books`が失敗します。受け止める画面を足し、失敗が終わったあとに元の画面へ戻します。",
  files: { "app/layout.tsx": LAYOUT, "app/page.tsx": HOME, "app/books/page.tsx": BOOKS_PAGE },
  open: "app/books/page.tsx",
  manageFiles: true,
  templates: [{ path: ERROR, code: ERROR_CODE }],
  apis: [{ url: BOOKS_API, label: "本のAPI", delay: 300, reply: () => ({ json: BOOKS }) }],
  missions: [
    {
      id: "default",
      text: "「失敗（500）を返す」に印を付け、「本の一覧」を押す",
      note: "`error.tsx`が無いので、Next.jsの用意した画面に全体が置き換わりました。上のリンクも消えています。",
      done: (state) => state.url === "/books" && !(ERROR in state.files) && !said(state, "トップ") && /couldn.t load/.test(state.text),
      steps: [{ edit: { [ERROR]: null } }, { api: BOOKS_API, fail: true }, { go: "/" }, { click: "本の一覧" }],
    },
    {
      id: "catch",
      text: `\`${ERROR}\`を足し、失敗したまま\`/books\`を開く`,
      note: "`error.tsx`の画面は、`layout.tsx`の中に出ます。上のリンクが残り、ほかのページへ移れます。",
      done: (state) => state.url === "/books" && said(state, ERROR_TITLE, "トップ"),
      steps: [{ edit: { [ERROR]: ERROR_CODE } }, { go: "/books" }],
    },
    {
      id: "retry",
      text: "「失敗（500）を返す」の印を外し、「もう一度試す」を押す",
      note: "`retry`は、サーバーにもう一度聞きに行ってから、画面を作り直します。",
      // 失敗している間に押した記録も残る。最後に押した「もう一度試す」が、画面を取り直したときだけを数える
      done: (state) =>
        state.clicks.at(-1)?.text.includes("もう一度試す") === true &&
        lastRequest(state)[0]?.via === "navigation" &&
        state.url === "/books" &&
        said(state, BOOKS[0]) &&
        !said(state, ERROR_TITLE),
      steps: [{ api: BOOKS_API, fail: false }, { click: "もう一度試す" }],
    },
    {
      id: "reset",
      text: "印を付けて読み込み直し、もう一度失敗させる。印を外してから、今度は「描き直す」を押す",
      note: "`reset`は、手もとの画面だけを描き直します。サーバーには聞きに行かないので、同じエラーがまた出ました。",
      done: (state) => clicked(state, "描き直す") && said(state, ERROR_TITLE),
      steps: [{ api: BOOKS_API, fail: true }, { go: "/books" }, { api: BOOKS_API, fail: false }, { click: "描き直す" }],
    },
  ],
  answer: { [ERROR]: ERROR_CODE },
  note: "公開したサイトでは、サーバーで起きたエラーの`error.message`は伏せられ、決まった文と番号だけが届きます。",
};

const POST_PAGE = `import { notFound } from "next/navigation";

const posts = {
  hello: "はじめまして",
  sale: "古本市のお知らせ",
};

export default async function PostPage({ params }) {
  const { slug } = await params;
  const title = posts[slug];
  if (!title) return <h1>{title}</h1>;

  return <h1>{title}</h1>;
}
`;
const POST_DONE = swap(POST_PAGE, ["return <h1>{title}</h1>;\n\n", "notFound();\n\n"]);
const BLOG_404 = "app/blog/not-found.tsx";
const BLOG_404_CODE = `import Link from "next/link";

export default function BlogNotFound() {
  return (
    <main>
      <h1>この記事は見つかりませんでした</h1>
      <Link href="/blog/hello">さいしょの記事を読む</Link>
    </main>
  );
}
`;

/** notFound()を呼び、近いnot-found.tsxで受ける */
export const NOT_FOUND_SCOPE: NextSample = {
  id: "not-found-scope",
  title: "記事が無いときの画面を、近くのフォルダに置く",
  lead: "`/blog/old`という記事はありませんが、いまは空の画面が200（成功）で返っています。`notFound()`を呼んで404に変え、案内を書いた画面を付けます。",
  files: {
    "app/layout.tsx": navLayout([
      ["/blog/hello", "はじめまして"],
      ["/blog/sale", "古本市"],
      ["/blog/old", "消した記事"],
    ]),
    "app/blog/[slug]/page.tsx": POST_PAGE,
    "app/not-found.tsx": `export default function NotFound() {
  return <h1>ページが見つかりません</h1>;
}
`,
  },
  open: "app/blog/[slug]/page.tsx",
  url: "/blog/hello",
  manageFiles: true,
  templates: [{ path: BLOG_404, code: BLOG_404_CODE }],
  missions: [
    {
      id: "call",
      text: "`if (!title)`の後ろを`notFound();`に変えて、「消した記事」を押す",
      note: "`notFound()`を呼ぶと、そこから先は動かず、`not-found.tsx`の画面に替わります。このURLを開き直すと、返る番号も404になっています。",
      done: (state) => state.url === "/blog/old" && said(state, "ページが見つかりません"),
      steps: [{ edit: { [BLOG_404]: null } }, { click: "消した記事" }],
    },
    {
      id: "near",
      text: `\`${BLOG_404}\`を足して、もう一度「消した記事」を開く`,
      note: "`app/not-found.tsx`より近い、`app/blog/`の中の画面が選ばれました。",
      done: (state) => state.url === "/blog/old" && said(state, "この記事は見つかりませんでした"),
      steps: [{ edit: { [BLOG_404]: BLOG_404_CODE } }, { go: "/blog/old" }],
    },
    {
      id: "far",
      text: "URLの欄で`/shop`を開き、どちらの画面が出るかを見る",
      note: "`/shop`は`app/blog/`の外なので、`app/not-found.tsx`が受けます。",
      done: (state) => state.url === "/shop" && said(state, "ページが見つかりません"),
      steps: [{ go: "/shop" }],
    },
  ],
  answer: { "app/blog/[slug]/page.tsx": POST_DONE, [BLOG_404]: BLOG_404_CODE },
};
