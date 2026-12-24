# features/nextjs — Next.jsの模擬環境

ページの中で、Next.jsのファイルを書き換えて動かす枠（`NextPlayground`）と、時間の流れを見る図（`TimeBand`）を置いている。
仕様と、本物のNext.jsとの違いは[specs/nextjs-hands-on.md](../../../../specs/nextjs-hands-on.md)。ここには、見本を足す人のための手順を書く。

## 見本を足す手順

1. `samples/<題材>.ts`に、`NextSample`を`export const`で書く
2. `VITE_CONFIG_NATIVE_IGNORE_WARNING=true pnpm vitest run client/src/features/nextjs/samples`を通す。`samples/`に置いただけで検査の対象になる
3. ページに`<NextPlayground sample={MY_SAMPLE} />`を置く。はじめの2画面に入る位置がよい
4. `e2e/nextjs.spec.ts`の`PAGES`に、ページのパスと見本を足す。本物のブラウザで「答えを見る」から全部のミッションを行う

検査が見ること: idが重ならない / ミッションが2〜4個 / はじめのコードではどれも達成しない / 答えのコードで間違いが出ず、`steps`の操作ですべて達成する / `steps`を画面から行える。

1つのページに置く枠は3〜4個までにする。枠ごとに、サーバーの役の作業場と画面を1つずつ持つ。

## 書き方の例

```ts
import type { NextSample } from "../core/types";
import { opened, ran, said } from "./judge";

export const NEWS_LOADING: NextSample = {
  id: "news-loading",
  title: "待っている間の表示を付ける",
  lead: "`/news`は、APIの返事を2秒待ちます。`loading.tsx`を足すと、待つ間も画面が出ます。",
  files: {
    "app/layout.tsx": `export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body>{children}</body></html>;
}
`,
    "app/page.tsx": `import Link from "next/link";

export default function Home() {
  return <Link href="/news">お知らせへ</Link>;
}
`,
    "app/news/page.tsx": `export default async function NewsPage() {
  const res = await fetch("https://api.example.com/news", { cache: "no-store" });
  const news: { id: number; title: string }[] = await res.json();
  return <ul>{news.map((n) => <li key={n.id}>{n.title}</li>)}</ul>;
}
`,
  },
  open: "app/news/page.tsx",
  manageFiles: true,
  templates: [{ path: "app/news/loading.tsx", code: `export default function Loading() {
  return <p>読み込み中</p>;
}
` }],
  apis: [
    {
      url: "https://api.example.com/news",
      label: "お知らせのAPI",
      delay: 2000,
      reply: () => ({ json: [{ id: 1, title: "冬の営業時間" }] }),
    },
  ],
  missions: [
    {
      id: "open",
      text: "`/news`を開き、サーバーの記録で待った時間を見る",
      done: (state) => opened(state, "/news") && said(state, "冬の営業時間"),
      steps: [{ click: "お知らせへ" }],
    },
    {
      id: "loading",
      text: "`app/news/loading.tsx`を足し、`/`に戻ってから、もう一度「お知らせへ」を押す",
      note: "先に`loading.tsx`が届き、記事がそろったところで入れ替わりました。",
      done: (state) => state.visits.at(-1)?.via === "navigation" && ran(state, "app/news/loading.tsx") && said(state, "読み込み中"),
      steps: [{ go: "/" }, { click: "お知らせへ" }],
    },
  ],
  answer: {
    "app/news/loading.tsx": `export default function Loading() {
  return <p>読み込み中</p>;
}
`,
  },
  note: "APIの返事と待ち時間は、この枠のために用意した物です。",
};
```

型の全部と、項目ごとの説明は`core/types.ts`にある。よく使う項目は次のとおり。

| 項目 | 使いどころ |
|---|---|
| `files` / `answer` | 仮想のプロジェクトと、答えで変わる分。`answer`の`null`は、そのファイルを消す |
| `open` / `url` / `panel` | はじめに開くファイル / はじめのURL / はじめに開く下の欄（`"server"` `"browser"` `"share"`）。`"share"`は検索結果とSNSのカードの見本で、指定した見本だけにタブが出る |
| `manageFiles` / `templates` | ファイルを足す・名前を変える・消すボタン / 足すときの候補 |
| `apis` | 外のAPIのまね。`url`の`*`は任意の1区切り。待ち時間と失敗は、学習者が画面で変えられる。`reply`は`(request, 何回目か)`を受け取る |
| `assets` | `public/`の画像。大きさと色だけを決める。絵の中に、届いた幅と形式が出る |
| `mode: "production"` | `next build`と`next start`のまね。ビルドの表（○ / ƒ / ◐）が出る。書き換えは「ビルドする」で反映される |
| `clock` | 「10秒進める」のように、サーバーの時計を進めるボタン。キャッシュの期限を試す |
| `note` | その見本に関係する、本物との違い。1文 |

設定は、本物と同じくファイルに書く。`next.config.ts`は`cacheComponents`・`images.remotePatterns`・`images.domains`・`experimental.authInterrupts`だけを読む。`.env.local`は、`NEXT_PUBLIC_`の付いた物だけがブラウザで読める。付いていない物も、`"use client"`の部品の画面に書くと、サーバーが作る最初のHTMLに値が入る（16.5.3と同じ）。

## ミッションの判定

`done(state)`は、画面が変わるたびに呼ばれる。1度達成すると、印は消えない。`state.stale`が`true`の間（URLが変わったりコードを書き換えたりしてから、その画面に替わるまで）は、`text`・`html`・`title`は空で届く。`next build`の見本では、書き換えただけでは画面もサーバーも前のままなので、ビルドするまで空にならない。`LabState`のどの項目を見てもよいが、よく使う物は`samples/judge.ts`にある。

| 関数 | 意味 |
|---|---|
| `opened(state, "/about", "navigation")` | そのURLを開けた。3つ目を書くと、開き方（`"document"`は読み込み直し、`"navigation"`は画面の中の移動）まで見る |
| `said(state, "文字", …)` | いまの画面に、その文字がすべて出ている |
| `currentLinks(state)` | `aria-current`に`page`か`true`を付けたリンクの文字の並び |
| `ran(state, "app/page.tsx")` | 直近のリクエストで、そのファイルがサーバーで動いた |
| `lastRequest(state)` | 直近のリクエストの記録。動いていないことを確かめるときに使う。`state.stale`の間は空になる（`ran`は`false`） |
| `logged(state, (entry) => …)` | 記録に、合う行が1度でも出た（例: `entry.kind === "cache" && entry.cache === "hit"`） |
| `failed(state, "client-hook")` | その間違いが出ている。種類は`core/problems.ts` |
| `broken(state)` | 直すまで動かない間違いか、既定のエラーの画面が出ている。`key`の付け忘れなどの注意は数えない |
| `wordsIn(html)` | HTMLに書いてある文字。途中を`<strong>`などで囲んでも読めるように、空白を外してある |
| `runsOn(state, "app/page.tsx", "server")` | そのファイルが、その側（`"server"` / `"browser"` / `"both"`）で動いている。組み立てられないコードの間は、`false`になる |
| `firstShown(state)` | 最初に届いたHTMLのうち、すぐ見える分。待っている`Suspense`の中身も隠れた形で届くので、届いたHTMLをそのまま調べない |
| `firstOutside(state)` | そのうち、待っている`Suspense`の外にある分。`fallback`に書いた物は含まない |
| `comesFirst(state, /早い文字/, /遅い文字/)` | あとから届く中身のうち、1つ目が先に画面へ入った。見出しは境界の外に書くこともあるので、APIの返事の値で見る。文字は、空白を外して比べる。同じ`Suspense`の中で待ったときは、`false`になる |
| `clicked(state, "追加")` | 押したときに、もうブラウザのReactが動いていた |

届いたHTMLの順番と、APIへの問い合わせが順番か並行かは、`samples/requests.ts`の`firstHtml` `finishedFetches` `oneByOne` `sideBySide`で見る。

`state.delivered`（届いたHTML・コードが届いたファイル・ブラウザで動いた回数）、`state.cookies`、`state.build`も使える。

文のとおりに操作する前に達成しないように、次の4つを確かめる。

- ファイルを書き換えると、いまのURLが読み込み直される。「書き換えてから、リンクを押す」ミッションでは、`state.visits.at(-1)?.via`も見る
- `clicked` `opened` `logged`は、それまでの記録をすべて見る。前のミッションで押したボタンや、直す前のコードで押したボタンでも満たす。押した結果の文字か、`state.clicks.at(-1)`と`lastRequest`で見分ける
- 404とエラーの画面にも、見出しと題がある。書き換えた見出しを見るときは、`state.url`と`state.status`も見る
- 押した知らせは、サーバーの返事より先に届く。「〜が出ていない」だけを条件にすると、返事を待つ間に達成する。返事が来てから出る文字を条件にする

正しく書いたのに達成しないことが無いように、ミッションの文で決めていない文言は条件にしない。`loading.tsx`や`not-found.tsx`の文は、書く人が決める。元からある文字が消えたことや、そのファイルがあって、上のリンクが残っていることで見る。`state.delivered.browserRuns`は、中身を別のファイルに置くと数えない。`not-found.tsx`は、どのページを開いても先に作られるので、`ran`だけでは、画面に出たかを見分けられない。

`steps`は、答えのコードで達成するまでの操作。書ける物は`go` `click` `fill` `reload` `back` `forward` `edit` `build` `clock` `api` `wait`。`click`と`fill`は、画面に出ている文字（ボタンの文字、入力欄のラベル）で指す。わざと間違える見本では、`edit`で間違えたコードに変え、`failed`で判定する。次のミッションは、その続きの状態から始まる。

## 使える物

| 読み込み元 | 使える物 |
|---|---|
| `react` | 本物のReact 19。`use` `cache` `useActionState` `useOptimistic` `Suspense`も動く |
| `react-dom` | `useFormStatus`など |
| `next/link` `next/form` `next/image` `next/script` `next/dynamic` | 部品 |
| `next/navigation` | `redirect` `permanentRedirect` `notFound` `forbidden` `unauthorized` `useRouter` `usePathname` `useSearchParams` `useParams` `useSelectedLayoutSegment` `useSelectedLayoutSegments` |
| `next/headers` | `cookies` `headers` `draftMode`（いつもオフ） |
| `next/cache` | `revalidatePath` `revalidateTag` `updateTag` `cacheTag` `cacheLife` `unstable_cache` `unstable_noStore` |
| `next/server` | `NextRequest` `NextResponse` `after` `connection` |
| `next/font/google` `next/font/local` | 変数とクラス名。字の形は手元のフォントで代わりに出す |
| `server-only` `client-only` | 置き場所の検査 |

ファイルは`page` `layout` `template` `loading` `error` `not-found` `forbidden` `unauthorized` `route`、`proxy.ts`と`middleware.ts`、`"use client"` `"use server"` `"use cache"`、`generateMetadata` `generateStaticParams`、`[slug]` `[...path]` `[[...path]]` `(group)` `_folder`が動く。
動的な区切りの`params`は、本物と同じく、ページではURLの書き方のまま（`/blog/日本`なら`%E6%97%A5%E6%9C%AC`）、`route.ts`では元の文字で届く。
CSSは、ふつうのCSS・CSS Modules・Tailwind CSS（`@import "tailwindcss"`を書いたファイル）が動く。`@/`は、プロジェクトのはじめのフォルダを指す。

データベースの代わりには、`lib/`に配列を書いて使う。サーバーのメモリに残り、「はじめから」を押すか、そのファイル（か、それが読み込むファイル）を書き換えると元に戻る。ほかのファイルの書き換えでは残る。

## 再現していない物

- 並行ルート（`@slot`）と割り込みルート（`(.)photo`）、`default.tsx`、`global-error.tsx`、`dynamicParams`
- `sitemap.ts` `robots.ts` `opengraph-image.tsx`、`next/og`、`useLinkStatus`、`useServerInsertedHTML`（styled-componentsのサーバーでの描画）
- `"use cache"`を付けた部品に、`children`を渡すこと
- `"use cache"`を付けた関数が読む外側の変数を、関数を作った時点の値に固定すること（ここでは呼んだ時点の値になる）。外側の関数を中で呼んだときの間違いも出さない
- `images.remotePatterns`の`{a,b}`のような、候補を並べる書き方（`*`と`**`は使える）
- 上の表に無いnpmのパッケージ（`zod` `clsx` `next-auth` `@mui/material`など）。importすると、間違いとして知らせる。`cn`のような短い関数は、見本の`lib/`に書く
- Node.jsの機能（`fs`など）とEdge Runtime
- 関数の外（ファイルのいちばん上）に書いた`await`。書くと、場所の付かない文法の間違いになる

これらを題材にするときは、コードを読む形のままにするか、結果だけをまねた小さな図にする。

止められない物: ブラウザの部品の無限ループは、ページごと固まることがある（枠を別のプロセスに分けるかは、ブラウザが決める）。答えのコードと候補のコードに、終わらない繰り返しを入れない。サーバーの部品の無限ループは、数秒で止めて知らせる。

## 時間の帯（TimeBand）

コードを書かない見本で、いつサーバーで作られ、いつ見えて、いつ押せるようになるかを、再生・停止・段送りで見る図。

```tsx
import TimeBand from "@/features/nextjs/timeline/TimeBand";
import { RENDER_TIMING } from "@/features/nextjs/samples/timing";

<TimeBand sample={RENDER_TIMING} />;
```

- 型は`timeline/types.ts`、例は`samples/timing.ts`（CSR・SSR・ストリーミング・SSGの4つ）
- `parts`の`stages`は`[始まる時刻, 段階]`の並び。最後の段階は`shown`（見える）か`ready`（押せる）にする
- 段階が変わる時刻には、`moments`に1文の説明を置く。抜けていると`samples.test.ts`が知らせる
- `missions`（無くてもよい）には、見ている作り方と時刻で達成が決まる短い手順を書く。例は`samples/first.ts`
- `prefers-reduced-motion`のときは、動かさずに説明のある時刻へ順に進む
- 数字は説明のための例なので、`note`にそう書く

## 書き換えない枠（setup・styling・deploy）

模擬環境では動かせない題材に、本物の記録や決まりを使った枠を置いている。どれもpropsは無く、計算は純関数に分けて単体テストで見る。操作は`e2e/nextjs-labs.spec.ts`が見る。

| 部品 | 中身 | もとにした物 |
|---|---|---|
| `setup/SetupLab` | create-next-appの質問に答えると、できるファイルの木と中身が変わる | `setup/scaffold.json`。`node scripts/build-next-scaffold.mjs <バージョン>`が、本物を答えの組み合わせごとに動かして書き出す |
| `styling/StylingLab` | CSS Modules・Tailwind・styled-components・Emotionの、最初のHTMLと追加のJavaScript | `styling/methods.ts`。本番ビルドを動かした記録（日付とバージョンはファイルの先頭） |
| `deploy/ReleaseLab` | push・マージ・環境変数・再デプロイ・ロールバックで変わる画面 | `deploy/releases.ts`。vercel.com/docsの決まり |

記録を使う枠は、画面にバージョンと「この枠の中でビルドしていない」ことを書く。

## 中身の作り

| 場所 | 役割 |
|---|---|
| `core/` | 画面に依らない純関数。変換・ルーティング・キャッシュの期限・間違いの一覧・記録の文。`session.ts`が、サーバーと画面と履歴をつなぐ |
| `runtime/server/` | サーバーの役。画面の外のiframeの中の、Web Workerで動く |
| `runtime/browser/` | 小さなブラウザの中で動く役 |
| `ui/` | 枠の見た目。`Workbench.tsx`から先は、枠が画面に近づいてから読み込む |
| `testing/harness.ts` | 同じスクリプトを、nodeとjsdomで動かす道具 |
| `vendor.json` | `client/public/vendor/`のReactのファイル名。`node scripts/build-react19.mjs`が書き出す |

Reactのバージョンを上げたら、`node scripts/build-react19.mjs`を回し、書き出したファイルをcommitする。
