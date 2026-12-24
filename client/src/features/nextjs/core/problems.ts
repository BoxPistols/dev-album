import type { Problem, ProblemPhase } from "./types";

/**
 * Next.js（16.5.3で確かめた）やReactが出すエラーの要旨と、日本語の直し方。
 * サーバーのまねとブラウザのまねも同じ一覧を使うので、画面に関わるものは読み込まない。
 */

interface Entry {
  phase: ProblemPhase;
  message: (name: string) => string;
  hint: (name: string) => string;
  warning?: boolean;
}

const entry = (
  phase: ProblemPhase,
  message: Entry["message"],
  hint: Entry["hint"],
  warning = false,
): Entry => ({ phase, message, hint, warning });

export const PROBLEMS = {
  // ---- 書き方 ----
  syntax: entry(
    "build",
    (m) => m,
    () =>
      "書き方が途中で崩れています。括弧・引用符・タグの閉じ忘れが無いか、この行とその前の行を見ます。",
  ),
  "jsx-close": entry(
    "build",
    (tag) => `Expected corresponding JSX closing tag for <${tag}>`,
    (tag) =>
      `<${tag}>を閉じるタグがそろっていません。</${tag}>を、同じ深さのところに書きます。`,
  ),
  "await-not-async": entry(
    "build",
    () => "await isn't allowed in non-async function",
    (side) =>
      `awaitを使う関数には、asyncを付けます。この行を囲むいちばん内側の関数を、async function …か、async (…) => …の形にします。${
        side === "client" ? "ブラウザの部品そのものと、useEffectに渡す関数には付けられないので、中にasyncの付いた関数を作ります。" : ""
      }`,
  ),
  "css-brace": entry(
    "build",
    (m) => m,
    () =>
      "CSSの{と}の数が合っていません。このまとまりの終わりに}を足すか、余った}を消します。",
  ),
  "tailwind-css": entry(
    "browser",
    (m) => m,
    () =>
      "TailwindがCSSを読む途中で止まりました。:と;の書き忘れや、@applyに書いたクラスの名前を確かめます。",
  ),
  "module-not-found": entry(
    "build",
    (spec) => `Module not found: Can't resolve '${spec}'`,
    (spec) =>
      `${spec}が指すファイルが見つかりません。ファイルの名前と置き場所、./や@/からの道を確かめます。`,
  ),
  "package-missing": entry(
    "build",
    (spec) => `Module not found: Can't resolve '${spec}'`,
    (spec) =>
      `${spec}は、この模擬環境には入っていません。react・next/…と、このプロジェクトの中のファイルを読み込めます。`,
  ),
  "next-router": entry(
    "build",
    () =>
      "You have a Server Component that imports next/router. Use next/navigation instead.",
    () =>
      "next/routerは、以前のPages Router用です。App Routerでは、useRouterをnext/navigationから読み込みます。",
  ),
  // ---- サーバーとブラウザの境目 ----
  "client-hook": entry(
    "build",
    (name) =>
      `You're importing a module that depends on \`${name}\` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the "use client" directive.`,
    (name) =>
      `${name}は、ブラウザで動く部品だけが使えます。ファイルの1行目に"use client"を書くか、${name}を使う部分だけを別のファイルに分けて、そのファイルに書きます。`,
  ),
  "server-api": entry(
    "build",
    (name) =>
      `You're importing a module that depends on "${name}" into a React Client Component module. This API is only available in Server Components but one of its parents is marked with "use client", so this module is also a Client Component.`,
    (name) =>
      `${name}は、サーバーの部品だけが使えます。サーバーの部品で読んだ結果を、propsで渡します。`,
  ),
  "directive-position": entry(
    "build",
    (name) =>
      `The "${name}" directive must be placed before other expressions. Move it to the top of the file to resolve this issue.`,
    (name) => `"${name}"は、importより前の、ファイルの1行目に書きます。`,
  ),
  "error-needs-client": entry(
    "build",
    (file) =>
      `${file} must be a Client Component. Add the "use client" directive the top of the file to resolve this issue.`,
    () =>
      'error.tsxは、ブラウザでエラーを受け止める部品です。1行目に"use client"を書きます。',
  ),
  "client-metadata": entry(
    "build",
    (name) =>
      `You are attempting to export "${name}" from a component marked with "use client", which is disallowed. "${name}" must be resolved on the server before the page component is rendered.`,
    (name) =>
      `${name}は、サーバーで先に決めるものです。page.tsxはサーバーの部品のままにして、操作のある部分を別のファイルに分けます。`,
  ),
  "action-not-async": entry(
    "build",
    () => "Server Actions must be async functions.",
    () => "サーバーで動かす関数には、asyncを付けます。",
  ),
  "action-in-client": entry(
    "build",
    () =>
      'It is not allowed to define inline "use server" annotated Server Actions in Client Components. To use Server Actions in a Client Component, you can either export them from a separate file with "use server" at the top, or pass them down through props from a Server Component.',
    () =>
      '"use client"のファイルの中には、サーバーで動かす関数を書けません。1行目に"use server"を書いた別のファイル（例: app/actions.ts）に置き、importします。',
  ),
  "cache-flag": entry(
    "build",
    (name) =>
      `To use "${name}", please enable the feature flag \`cacheComponents\` in your Next.js config.`,
    (name) =>
      `"${name}"を使うには、next.config.tsにcacheComponents: trueを書きます。`,
  ),
  "cache-not-async": entry(
    "build",
    (name) => `"${name}" functions must be async functions.`,
    (name) => `"${name}"を書いた関数には、asyncを付けます。`,
  ),
  "segment-config": entry(
    "build",
    (name) =>
      `Route segment config "${name}" is not compatible with \`nextConfig.cacheComponents\`. Please remove it.`,
    (name) =>
      `cacheComponentsを有効にしたプロジェクトでは、export const ${name}は使いません。この行を消し、残したいデータの関数に"use cache"とcacheLifeを書きます。`,
  ),
  // ---- サーバーで動かしたとき ----
  "no-default-export": entry(
    "server",
    (route) => `The default export is not a React Component in "${route}"`,
    (route) =>
      `${route.split("/").pop()}のファイルから、部品をexport defaultしていません。export default function …の形にします。`,
  ),
  "missing-html": entry(
    "server",
    (tags) =>
      `Missing ${tags} tags in the root layout. Read more at https://nextjs.org/docs/messages/missing-root-layout-tags`,
    () =>
      "いちばん上のlayout.tsxは、<html>と<body>を返します。その中に{children}を置きます。",
  ),
  "missing-layout": entry(
    "build",
    (file) =>
      `${file} doesn't have a root layout. To fix this error, make sure every page has a root layout.`,
    () =>
      "app/layout.tsxがありません。<html>と<body>と{children}を返す部品を置きます。",
  ),
  "event-handler": entry(
    "server",
    (detail) =>
      `Event handlers cannot be passed to Client Component props.\n${detail}\nIf you need interactivity, consider converting part of this to a Client Component.`,
    () =>
      'サーバーの部品には、onClickのような、押したときの処理を書けません。その要素を別のファイルに分け、1行目に"use client"を書きます。',
  ),
  "function-prop": entry(
    "server",
    (detail) =>
      `Event handlers cannot be passed to Client Component props.\n${detail}\nFunctions cannot be passed directly to Client Components unless you explicitly expose it by marking it with "use server".`,
    () =>
      'サーバーの部品から"use client"の部品へは、関数を渡せません。処理は受け取る部品の中に書くか、"use server"を付けた関数にして渡します。',
  ),
  "class-prop": entry(
    "server",
    () =>
      "Only plain objects, and a few built-ins, can be passed to Client Components from Server Components. Classes or null prototypes are not supported.",
    () =>
      '"use client"の部品に渡せるのは、文字・数・配列・ふつうのオブジェクト・Dateなどです。クラスから作った物は、必要な値だけを取り出して渡します。',
  ),
  "promise-child": entry(
    "server",
    (found) => `Objects are not valid as a React child (found: ${found}).`,
    (found) =>
      /Promise/.test(found)
        ? "まだ届いていない値を、そのまま表示しようとしています。部品の関数にasyncを付け、値の前にawaitを書きます。"
        : "オブジェクトを、そのまま表示しようとしています。{post.title}のように、中の文字や数を取り出して書きます。",
  ),
  "element-type": entry(
    "server",
    (found) =>
      `Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: ${found}.`,
    () =>
      "読み込んだ部品が見つかりません。export defaultした部品は波括弧なしで、名前を付けてexportした部品は波括弧ありでimportします。",
  ),
  "dynamic-ssr-false": entry(
    "server",
    () =>
      "`ssr: false` is not allowed with `next/dynamic` in Server Components. Please move it into a Client Component.",
    () =>
      'ssr: falseは「ブラウザでだけ表示する」指定なので、ブラウザの部品に書きます。dynamic(…)を、1行目に"use client"を書いたファイルへ移します。',
  ),
  "window-server": entry(
    "server",
    (name) => `${name} is not defined`,
    (name) =>
      `${name}はブラウザにしかありません。"use client"の部品も、はじめのHTMLを作るためにサーバーで1回動きます。${name}を使う処理は、useEffectか、押したときの関数の中に書きます。`,
  ),
  "relative-fetch": entry(
    "server",
    (url) => `Failed to parse URL from ${url}`,
    (url) =>
      `サーバーには「いま開いているサイト」が無いので、${url}のような省略した書き方では取りに行けません。Route Handlerの中の処理を関数に分けて、サーバーの部品から直接呼びます。`,
  ),
  "fetch-failed": entry(
    "server",
    (url) => `fetch failed: ${url}`,
    (url) => `${url}に答えるAPIは、この見本にはありません。URLを確かめます。`,
  ),
  "cookies-in-render": entry(
    "server",
    () =>
      "Cookies can only be modified in a Server Action or Route Handler.",
    () =>
      "画面を作っている途中では、Cookieを書き換えられません。Server Actionか、route.tsの中で行います。",
  ),
  "revalidate-in-render": entry(
    "server",
    (name) =>
      `\`${name}\` can't be called during render. Call it from a Server Action or Route Handler instead.`,
    (name) =>
      `${name}は、画面を作っている途中では呼べません。Server Actionか、route.tsの中で呼びます。`,
  ),
  "update-tag-place": entry(
    "server",
    () => "updateTag can only be called from within a Server Action.",
    () =>
      'updateTagは、Server Actionの中だけで使えます。route.tsの中では、revalidateTag(…, "max")を使います。',
  ),
  "cache-api-place": entry(
    "server",
    (name) => `\`${name}()\` can only be called inside a "use cache" function.`,
    (name) => `${name}は、"use cache"を書いた関数の中で呼びます。`,
  ),
  "dynamic-in-cache": entry(
    "server",
    (name) =>
      `\`${name}\` can't be read inside \`"use cache"\`. Read it outside the cached function and pass what you need as an argument.`,
    (name) =>
      `残しておく関数の中では、人によって変わる${name}は使えません。関数の外で読み、引数で渡します。`,
  ),
  "auth-interrupts": entry(
    "server",
    (name) =>
      `\`${name}()\` is experimental and only allowed to be enabled when \`experimental.authInterrupts\` is enabled.`,
    (name) =>
      `${name}()は試験的な機能です。使うには、next.config.tsにexperimental: { authInterrupts: true }を書きます。`,
  ),
  "sync-dynamic": entry(
    "server",
    (name) =>
      `Route used \`${name}\`. This is a Promise and must be unwrapped with \`await\` or \`React.use()\` before accessing its properties.`,
    (name) =>
      `${name}の前に、awaitが要ります。Next.js 15から、params・searchParams・cookies()・headers()は、待って受け取る形になりました。`,
    true,
  ),
  "blocking-route": entry(
    "server",
    (route) =>
      `Route "${route}": Next.js encountered uncached or runtime data during prerendering. \`fetch(...)\`, \`cookies()\`, \`headers()\`, \`params\`, \`searchParams\`, or \`connection()\` accessed outside of \`<Suspense>\` prevents the route from being prerendered.`,
    () =>
      '毎回変わるデータを、<Suspense>の外で待っています。待つ部品を<Suspense fallback={…}>で囲むか、残してよいデータなら"use cache"を付けます。',
  ),
  "handler-no-response": entry(
    "server",
    (name) =>
      `No response is returned from route handler '${name}'. Ensure you return a \`Response\` or a \`NextResponse\` in all branches of your handler.`,
    () =>
      "route.tsの関数は、Response.json(…)かNextResponse.json(…)をreturnします。",
  ),
  "handler-default": entry(
    "server",
    (file) =>
      `Detected default export in '${file}'. Export a named export for each HTTP method instead.`,
    () =>
      "route.tsは、export async function GET() …のように、HTTPのメソッドの名前で関数をexportします。",
  ),
  "proxy-export": entry(
    "build",
    (file) =>
      `The file "${file}" must export a function, either as a default export or as a named "${/proxy/.test(file) ? "proxy" : "middleware"}" export.`,
    (file) =>
      `${file}から、export function ${/proxy/.test(file) ? "proxy" : "middleware"}(request) …の形で関数をexportします。`,
  ),
  "action-file-export": entry(
    "server",
    () =>
      'Only async functions are allowed to be exported in a "use server" file.',
    () =>
      '1行目に"use server"を書いたファイルからexportできるのは、asyncの関数だけです。値や型は、別のファイルに分けます。',
  ),
  "image-size": entry(
    "server",
    (detail) => `Image with src ${detail} property.`,
    () =>
      "<Image>には、画像の元の幅と高さ（widthとheight）を書きます。先に場所を空けておき、読み込み中に本文が動くのを防ぐためです。親の大きさに合わせるときはfillを使います。",
  ),
  "image-alt": entry(
    "server",
    (src) => `Image is missing required "alt" property: ${src}`,
    () =>
      "<Image>には、画像の内容を言葉で書いたaltが要ります。飾りの画像なら空の文字（alt=\"\"）にします。",
    true,
  ),
  "image-host": entry(
    "server",
    (detail) => detail,
    () =>
      "外のサイトの画像は、next.config.tsのimages.remotePatternsに、置き場所を書いてから使います。",
  ),
  "link-child": entry(
    "server",
    () =>
      "Invalid <Link> with <a> child. Please remove <a> or use <Link legacyBehavior>.",
    () => "<Link>は自分で<a>になります。中の<a>を外し、文字を直接書きます。",
  ),
  "static-params": entry(
    "server",
    (detail) => `A required parameter ${detail}`,
    () =>
      'generateStaticParamsは、[{ slug: "hello" }]のように、フォルダの[…]と同じ名前を持つオブジェクトの配列を返します。',
  ),
  "empty-static-params": entry(
    "server",
    () =>
      "When using Cache Components, all `generateStaticParams` functions must return at least one result.",
    () =>
      "Cache Componentsを使うときは、generateStaticParamsが空の配列を返せません。代表のURLを1つ以上返します。",
  ),
  "static-to-dynamic": entry(
    "server",
    (detail) => `Page changed from static to dynamic at runtime ${detail}`,
    () =>
      'generateStaticParamsを書いたページは、作り置きの画面として扱われます。cookies()のような毎回変わる物を使うなら、generateStaticParamsを外すか、export const dynamic = "force-dynamic"を書きます。',
  ),
  "search-suspense": entry(
    "server",
    (route) =>
      `useSearchParams() should be wrapped in a suspense boundary at page "${route}".`,
    () =>
      "URLの?より後ろは、開かれるまで決まりません。useSearchParamsを使う部品を<Suspense fallback={…}>で囲むと、そこだけをブラウザで作ります。",
  ),
  // ---- ブラウザで動かしたとき ----
  "async-client": entry(
    "browser",
    (name) =>
      `<${name}> is an async Client Component. Only Server Components can be async at the moment. This error is often caused by accidentally adding \`'use client'\` to a module that was originally written for the server.`,
    (name) =>
      `ブラウザで動く部品${name}には、asyncを付けられません。データはサーバーの部品で読み、propsで渡します。`,
    true,
  ),
  hydration: entry(
    "browser",
    () =>
      "Hydration failed because the server rendered text didn't match the client. As a result this tree will be regenerated on the client.",
    () =>
      "サーバーで作ったHTMLと、ブラウザで作った内容が違います。時刻・乱数・画面の幅のように、動かすたびに変わる値は、useEffectの中で入れます。",
    true,
  ),
  "missing-key": entry(
    "browser",
    () => 'Each child in a list should have a unique "key" prop.',
    () =>
      "mapで並べた要素に、項目ごとに違うkeyを付けます。並びが変わっても、どれがどれかを見分けるためです。",
    true,
  ),
  "hook-place": entry(
    "browser",
    () =>
      "Invalid hook call. Hooks can only be called inside of the body of a function component.",
    () =>
      "useStateなどのフックは、部品の関数のいちばん外側で呼びます。条件や、押したときの関数の中では呼びません。",
  ),
  "render-loop": entry(
    "browser",
    () =>
      "Too many re-renders. React limits the number of renders to prevent an infinite loop.",
    () =>
      "表示している途中で状態を変えているので、表示が終わりません。onClick={() => setCount(1)}のように、関数にして渡します。",
  ),
  "server-hang": entry(
    "server",
    () => "The server did not respond.",
    () =>
      "サーバーの処理が終わらないので、止めました。終わる条件の無いwhileやforが無いか見ます。書き換えると、もう一度動きます。",
  ),
  "load-failed": entry(
    "browser",
    () => "Failed to load React.",
    () =>
      "模擬環境の部品を読み込めませんでした。通信がつながったら、「はじめから」を押すと動きます。",
  ),
  // ---- JavaScriptのエラー ----
  "not-defined": entry(
    "server",
    (name) => `${name} is not defined`,
    (name) =>
      `${name}という名前が、このファイルの中にありません。importの書き忘れか、つづりの違いが無いかを見ます。`,
  ),
  "not-a-function": entry(
    "server",
    (name) => `${name} is not a function`,
    (name) =>
      /\.(map|filter|find|forEach|slice|join)$/.test(name)
        ? `${name.replace(/\.\w+$/, "")}に、配列ではない物が入っています。.json()の前のawaitが抜けているか、APIが失敗を返して、エラーの内容が届いています。awaitと、fetchのすぐ後のres.okを確かめます。`
        : `${name}は、呼び出せる関数ではありません。つづりと、importのしかた（{ }が要るか）を確かめます。`,
  ),
  "read-empty": entry(
    "server",
    (m) => m,
    (m) => {
      const [, value, name] = /of (undefined|null) \(reading '([^']+)'\)/.exec(m) ?? [];
      // importした関数を呼ぶ所は、変換すると.call(…)の形になる
      if (name === "call")
        return "importして使おうとした物が、読み込んだファイルにありません。そのファイルでexportを付けているか、名前のつづりとimportのしかた（{ }が要るか）が合っているかを見ます。";
      return `${name}を読もうとした相手が、${value}（中身が無い状態）でした。ここまでに値が入っているかを確かめるか、?.${name}のように書きます。`;
    },
  ),
  unknown: entry(
    "server",
    (m) => m,
    () => "この行で使っている名前と、受け取った値の中身を確かめます。",
  ),
} as const satisfies Record<string, Entry>;

export type ProblemCode = keyof typeof PROBLEMS;

export function makeProblem(
  code: ProblemCode,
  name = "",
  where: { file?: string; line?: number; phase?: ProblemPhase } = {},
): Problem {
  const { phase, message, hint, warning }: Entry = PROBLEMS[code];
  return {
    phase: where.phase ?? phase,
    code,
    message: message(name),
    hint: hint(name),
    ...(where.file && { file: where.file }),
    ...(where.line && { line: where.line }),
    ...(warning && { warning }),
  };
}

/** エラーに目印（code）を付けて投げる。受け取った側が、同じ一覧から説明を作る */
export class LabError extends Error {
  constructor(
    readonly code: ProblemCode,
    readonly detail = "",
  ) {
    super(PROBLEMS[code].message(detail));
  }
}

/** Reactの、短くまとめられたエラーの番号 */
const REACT_CODES: Record<string, ProblemCode> = {
  "31": "promise-child",
  "130": "element-type",
  "301": "render-loop",
  "306": "element-type",
  "310": "hook-place",
  "321": "hook-place",
  "374": "event-handler",
  "375": "function-prop",
  "404": "hook-place",
  "418": "hydration",
  "425": "hydration",
  "482": "async-client",
  "498": "class-prop",
};

/** 番号といっしょに届く、くわしい内容（args[]）を取り出す */
function reactArgs(raw: string): string {
  const url = /https:\/\/react\.dev\/errors\/\S+/.exec(raw)?.[0];
  if (!url) return "";
  return new URL(url).searchParams
    .getAll("args[]")
    .join(" ")
    .split("\n")
    // ^^^^で場所を示す行は、短くした文では位置が合わない
    .filter((line) => !/^\s*\^+\s*$/.test(line))
    .join(" ")
    .trim();
}

const DEFINED_ONLY_IN_BROWSER =
  /^(window|document|localStorage|sessionStorage|alert) is not defined$/;

/** 画面の中のTailwindが、CSSを読むときに投げる文の書き出し */
const TAILWIND_MESSAGE = /^(Cannot apply |Invalid (custom property|declaration)|Unterminated string:|`@\w)/;

/** ReactやJavaScriptが出した文から、一覧のどれに当たるかを探す */
export function explainMessage(
  raw: string,
  phase: ProblemPhase,
): { code: ProblemCode; name: string } {
  const browserOnly = DEFINED_ONLY_IN_BROWSER.exec(raw);
  if (browserOnly) return { code: "window-server", name: browserOnly[1] };
  const react = /Minified React error #(\d+)/.exec(raw);
  if (react && REACT_CODES[react[1]])
    return { code: REACT_CODES[react[1]], name: reactArgs(raw) };
  if (
    phase === "browser" &&
    /reading 'use(State|Effect|Context|Ref|Memo|Reducer)/.test(raw)
  )
    return { code: "hook-place", name: "" };
  const missing = /^([\w$]+) is not defined$/.exec(raw);
  if (missing) return { code: "not-defined", name: missing[1] };
  const uncallable = /^([\w$.]+) is not a function$/.exec(raw);
  if (uncallable) return { code: "not-a-function", name: uncallable[1] };
  if (/^Cannot read properties of (undefined|null) \(reading '[^']+'\)$/.test(raw)) return { code: "read-empty", name: raw };
  if (TAILWIND_MESSAGE.test(raw)) return { code: "tailwind-css", name: raw };
  return { code: "unknown", name: raw };
}
