// Next.jsの、書いて動かすページが依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
import type { Source } from "./sources";
import { NEXTJS_SERVER_SOURCES } from "./sources-nextjs-server";

const DOCS = "https://nextjs.org/docs/app";
/** npmのnext@16.5.3に入っているドキュメント（dist/docs/app/）の本文と照合した日 */
const VERIFIED = "2026-12-24";

const VERCEL_DOCS = "https://vercel.com/docs";

const ROUTING = "/react/nextjs-basics/routing";
const WHAT_IS = "/react/nextjs-basics/what-is-nextjs";
const SETUP = "/react/nextjs-basics/project-setup";
const LAYOUT = "/react/nextjs-basics/layout";
const TAILWIND_MUI = "/react/nextjs-css/tailwind-mui";
const CSS_MODULES_SC = "/react/nextjs-css/css-modules-sc";
const VERCEL = "/react/deploy/vercel";
const NEXT15 = "/react/nextjs-advanced/next15-features";
const NEXT16 = "/react/nextjs-advanced/next16-features";
const PPR = "/react/nextjs-advanced/next15-ppr";

export const NEXTJS_SOURCES: Source[] = [
  ...NEXTJS_SERVER_SOURCES,
  {
    id: "nextjs-docs-layouts-and-pages",
    title: "Layouts and Pages - Next.js Docs",
    url: `${DOCS}/getting-started/layouts-and-pages`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["On navigation, layouts preserve state, remain interactive, and do not rerender."],
    usedBy: [ROUTING, LAYOUT],
  },
  {
    id: "nextjs-docs-not-found",
    title: "not-found.js - Next.js Docs",
    url: `${DOCS}/api-reference/file-conventions/not-found`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: [
      "handle any unmatched URLs for your whole application",
      "After streaming starts, the status code remains `200` and the not-found UI renders in the response.",
    ],
    usedBy: [ROUTING, "/react/nextjs-server/loading-error"],
  },
  {
    id: "nextjs-docs-template",
    title: "template.js - Next.js Docs",
    url: `${DOCS}/api-reference/file-conventions/template`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: [
      "Templates receive a unique key for their own segment level.",
      "Navigations within deeper segments do not remount higher-level templates.",
    ],
    usedBy: [LAYOUT],
  },
  {
    id: "nextjs-docs-installation-lint",
    title: "Installation - Next.js Docs",
    url: `${DOCS}/getting-started/installation`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["Starting with Next.js 16, `next build` no longer runs the linter automatically."],
    usedBy: [VERCEL],
  },
  {
    id: "nextjs-docs-typescript-build-errors",
    title: "TypeScript - Next.js Docs",
    url: `${DOCS}/api-reference/config/typescript`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["when TypeScript errors are present in your project."],
    usedBy: [VERCEL],
  },
  {
    id: "nextjs-docs-environment-variables",
    title: "How to use environment variables in Next.js - Next.js Docs",
    url: `${DOCS}/guides/environment-variables`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["After being built, your app will no longer respond to changes to these environment variables."],
    usedBy: [VERCEL],
  },
  {
    id: "nextjs-docs-css-tailwind",
    title: "CSS - Next.js Docs",
    url: `${DOCS}/getting-started/css`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: [
      "Install Tailwind CSS and its Turbopack loader:",
      "`create-next-app` generates the Turbopack setup by default, and the PostCSS setup when you choose Rspack.",
    ],
    usedBy: [TAILWIND_MUI],
  },
  {
    id: "nextjs-docs-css-in-js",
    title: "How to use CSS-in-JS libraries - Next.js Docs",
    url: `${DOCS}/guides/css-in-js`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["With the registry in place, the CSS rules are part of the server-rendered HTML"],
    usedBy: [CSS_MODULES_SC],
  },
  {
    id: "emotion-docs-ssr",
    title: "Server Side Rendering - Emotion",
    url: "https://raw.githubusercontent.com/emotion-js/emotion/main/docs/ssr.mdx",
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: ["Server side rendering works out of the box in Emotion 10 and above"],
    usedBy: [CSS_MODULES_SC],
  },
  {
    id: "vercel-docs-git",
    title: "Deploying Git Repositories with Vercel",
    url: `${VERCEL_DOCS}/git`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["all the Git branches that are not `main` are considered preview branches."],
    usedBy: [VERCEL],
  },
  {
    id: "vercel-docs-environment-variables",
    title: "Environment variables - Vercel",
    url: `${VERCEL_DOCS}/environment-variables`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["Existing deployments keep their original values, even when a function reads the variable at runtime."],
    usedBy: [VERCEL],
  },
  {
    id: "vercel-docs-instant-rollback",
    title: "Performing an Instant Rollback on a Deployment - Vercel",
    url: `${VERCEL_DOCS}/instant-rollback`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: [
      "Vercel won't update environment variables if you change them in the project settings and will roll back to a previous build",
      "After a rollback, Vercel turns off auto-assignment of production domains.",
    ],
    usedBy: [VERCEL],
  },
  {
    id: "nextjs-docs-prerender-current-time",
    title: "Next.js encountered the unstable value Date.now() while prerendering - Next.js Docs",
    url: "https://nextjs.org/docs/messages/blocking-prerender-current-time",
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["so a timestamp captured at build time can be stale when someone visits the page."],
    usedBy: [WHAT_IS],
  },
  {
    id: "nextjs-new-date-and-link-cache",
    title: "new Date()を書いたページの時刻と、リンクで開き直したページの新しさ（実測）",
    kind: "measured",
    verifiedAt: VERIFIED,
    reproduce:
      "Next.js 16.5.3で、サーバーの部品にnew Date()の時刻を出すページを作り、next devと、next build && next startで2回ずつ開く。cacheComponentsをtrueにしたプロジェクトでも同じページを動かす。別に、export const revalidate = 5のページと、そこへのLinkを置いたページを作り、7秒ほどおきにLinkで行き来したあと、再読み込みを2回する",
    note: "next devでは開くたびに時刻が変わり、ビルドの表では○になって、next startでは時刻が変わらなかった。cacheComponentsを有効にすると、next devの記録にエラーが出て、next buildは止まった。Linkで開き直した4回は同じ時刻のままで、再読み込みの1回目も同じ、2回目で新しい時刻になった",
    usedBy: [WHAT_IS],
  },
  {
    id: "nextjs-create-next-app-16-5-3-files",
    title: "create-next-app 16.5.3が、答えごとに作るファイル（実測）",
    kind: "measured",
    verifiedAt: VERIFIED,
    reproduce:
      "`node scripts/build-next-scaffold.mjs 16.5.3`を実行する。7つの質問の答えの組み合わせごとにcreate-next-appを動かし、できたファイルをclient/src/features/nextjs/setup/scaffold.jsonに書き出す",
    note: "既定の答えでは17個のファイルができ、postcss.config.mjsは無く、next.config.tsに@tailwindcss/turbopackの設定が入った。質問の並びは、npmの配布物の16.4.6と16.5.0を見比べた。App Routerの質問は16.4.6にあり、16.5.0には無い",
    usedBy: [SETUP, TAILWIND_MUI],
  },
  {
    id: "nextjs-styling-first-html",
    title: "見た目の書き方ごとの、最初のHTMLと追加のJavaScript（実測）",
    kind: "measured",
    verifiedAt: VERIFIED,
    reproduce:
      "create-next-app 16.5.3のプロジェクトにstyled-components 6.7.0と@emotion/styled 11.14を入れ、compiler.styledComponentsをtrueにする。同じ部品を、書き方・'use client'の有無・レジストリの有無ごとのページに置いてnext build && next startを実行し、JavaScriptを止めたブラウザと動かしたブラウザで文字の色を読む。転送量はページごとに届いたJavaScriptをgzipで圧縮して比べる",
    note: "最初のHTMLに色が無かったのは、'use client'のstyled-componentsでレジストリが無いときだけだった。Emotionをサーバーの部品で読み込むと、createContextのエラーで500になった。styled-components 6.2.0も、サーバーの部品では同じエラーになった",
    usedBy: [CSS_MODULES_SC],
  },
  {
    id: "nextjs-tailwind-dynamic-class",
    title: "組み立てたクラスの名前では、TailwindのCSSが作られない（実測）",
    kind: "measured",
    verifiedAt: VERIFIED,
    reproduce:
      "Next.js 16.5.3とtailwindcss 4.3.3のページに、const color = 'red'とclassName={`bg-${color}-600 text-lime-700`}を書いてnext buildを実行し、.next/static/chunks/*.cssでbg-red-600とtext-lime-700を探す",
    note: "text-lime-700はあり、bg-red-600は無かった。ビルドは成功した",
    usedBy: [TAILWIND_MUI],
  },
  {
    id: "nextjs-env-in-client-component-html",
    title: "ブラウザの部品に書いた、公開していない環境変数の行き先（実測）",
    kind: "measured",
    verifiedAt: VERIFIED,
    reproduce:
      "Next.js 16.5.3で.env.localにSECRET_KEYを書き、'use client'の部品の画面に{process.env.SECRET_KEY}を出してnext build && next startを実行する。curlで受け取ったHTMLと、.next/staticの中身から値を探す",
    note: "値は最初のHTMLに入り、.next/staticのJavaScriptには入らなかった。ビルドのあとに.env.localだけを変えて起動し直すと、サーバーで読むSECRET_KEYは新しい値になり、NEXT_PUBLIC_の値はビルドのときのままだった",
    usedBy: [VERCEL],
  },
  {
    id: "nextjs-docs-after",
    title: "after - Next.js Docs",
    url: `${DOCS}/api-reference/functions/after`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: [
      "`after` is best-effort: the callback runs in the same process as the request, isn't retried, and stops if the request reaches its `maxDuration` or the server stops.",
      "If it's used within a static page, the callback will execute at build time, or whenever a page is revalidated.",
    ],
    usedBy: [NEXT15],
  },
  {
    id: "nextjs-docs-request-apis-15",
    title: "Upgrading to Version 15: Async Request APIs - Next.js Docs",
    url: `${DOCS}/guides/upgrading/version-15`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["the APIs can temporarily be accessed synchronously."],
    usedBy: [NEXT15, NEXT16],
  },
  {
    id: "nextjs-docs-request-apis-16",
    title: "Upgrading to Version 16: Async Request APIs - Next.js Docs",
    url: `${DOCS}/guides/upgrading/version-16`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["synchronous access is fully removed. These APIs can only be accessed asynchronously."],
    usedBy: [NEXT15, NEXT16],
  },
  {
    id: "nextjs-docs-revalidate-tag-16",
    title: "revalidateTag - Next.js Docs",
    url: `${DOCS}/api-reference/functions/revalidateTag`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["With the recommended `max` profile, users receive stale content while fresh data loads in the background."],
    usedBy: [NEXT16],
  },
  {
    id: "nextjs-docs-caching-shell",
    title: "Caching - Next.js Docs",
    url: `${DOCS}/getting-started/caching`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["The fallback ships with the prerendered shell while the async work runs at request time."],
    usedBy: [PPR],
  },
  {
    id: "nextjs-package-differences",
    title: "next 14.2.35 / 15.5.7 / 16.0.0の配布物の違い（実測）",
    kind: "measured",
    verifiedAt: VERIFIED,
    reproduce:
      "`npm pack next@14.2.35`のように3つを取り、package.jsonのengines、dist/bin/nextの各コマンドの指定、dist/lib/constants.jsのPROXY_FILENAME、dist/server/web/spec-extension/revalidate.d.tsを比べる",
    note: "Node.jsの下限は順に18.17.0、18.18.0、20.9.0。`next build --webpack`と`proxy.ts`の規約は16.0.0にだけあり、revalidateTagの2つ目の引数も16.0.0から型に入っている",
    usedBy: [NEXT16],
  },
  {
    id: "nextjs-14-15-behavior",
    title: "next 14.2.35 / 15.5.7で、書き方ごとの動きを確かめた結果（実測）",
    kind: "measured",
    verifiedAt: VERIFIED,
    reproduce:
      "`app/blog/[slug]/page.tsx`・`app/page.tsx`（fetchの答えに呼ばれた回数を返すサーバーを読む）・`proxy.ts`・webpackの設定・タグを付けたfetchのページと`revalidateTag('posts')`を呼ぶ`route.js`を置いた小さなアプリを、`next dev`と`next build`（続けて`next start`）で動かす",
    note: "15.5.7では、awaitの無い`params.slug`は`next dev`で値を読めて警告が出る。`params: { slug: string }`の型のままだと`next build`は型のエラーで終わる。fetchは14.2.35だけが答えを使い回す。`proxy.ts`はどちらでも動かず、`next build --webpack`は`unknown option`で終わる。`revalidateTag('posts')`のあとは、どちらも最初に開いた1回目から新しい値が出る",
    usedBy: [NEXT15, NEXT16],
  },
];
