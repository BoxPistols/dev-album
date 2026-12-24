/** ファイルごとの役割。src/の有無と拡張子の違いは、同じ役割として扱う */

const ROLES: readonly [RegExp, string][] = [
  [/^app\/layout\./, "すべてのページを包む枠です。`<html>`と`<body>`、共通のフォント、タブに出る題を書きます。"],
  [/^app\/page\.(tsx|js)$/, "`/`を開いたときの画面です。はじめに書き換えるのは、このファイルです。"],
  [/^app\/globals\.css$/, "すべてのページに効くCSSです。`app/layout`から読み込みます。Tailwind CSSを使うときは、1行目で読み込みます。"],
  [/^app\/page\.module\.css$/, "トップの画面だけで使うCSSです。Tailwind CSSを使わないときに作られます。"],
  [/^app\/favicon\.ico$/, "ブラウザのタブに出る、小さな絵です。"],
  [/^public\//, "そのままのURLで配る絵です。`public/next.svg`は、`/next.svg`で開けます。"],
  [/^next\.config\./, "Next.jsの設定です。Cache ComponentsやReact Compilerを使うと、ここに行が増えます。"],
  [/^package\.json$/, "使うパッケージと、`npm run dev`などのコマンドの一覧です。"],
  [/^tsconfig\.json$/, "TypeScriptの設定です。`@/`がどのフォルダを指すかも、ここに書いてあります。"],
  [/^jsconfig\.json$/, "JavaScriptで書くときの設定です。`@/`がどのフォルダを指すかを書きます。"],
  [/^next-env\.d\.ts$/, "Next.jsの型を読み込むための、自動で作られるファイルです。手では書き換えません。"],
  [/^eslint\.config\.mjs$/, "ESLintの設定です。Next.js向けの規則を読み込みます。`npm run lint`で検査します。"],
  [/^biome\.json$/, "Biomeの設定です。検査と、書き方をそろえる処理を受け持ちます。"],
  [/^AGENTS\.md$/, "コードを書くAIの道具に渡す案内です。手元に入っているNext.jsの説明書を読むように書いてあります。"],
  [/^README\.md$/, "プロジェクトの説明書です。開発サーバーの起動のしかたが書いてあります。"],
  [/^\.gitignore$/, "Gitに入れないファイルの一覧です。`node_modules`や`.next`、`.env*`が入っています。"],
];

export const roleOf = (path: string): string => ROLES.find(([pattern]) => pattern.test(path.replace(/^src\//, "")))?.[1] ?? "";

export const isPicture = (path: string): boolean => /\.(ico|svg)$/.test(path);
