# specs/content-export.md — 本文のMarkdown書き出しとllms.txt・Skills

## 概要
各ページの本文をMarkdownとして書き出し、AIエージェントが読める形で配る（issue #218）。
本文はTSXのJSXの中に直接書かれていて、データとしては持っていない。ビルドが焼き込むのは`<head>`だけなので、JavaScriptを実行しない読み手には本文が届かない。
ビルドのあとに全ページを描画してMarkdownに直し、目次（`llms.txt`）と、分野ごとの全文、選んだ分野だけのAgent Skillを作れるようにする。
画面の表示とルーティングは変えない。

## 入力
- ページの一覧: `client/src/lib/navigation.ts`の`pages`（`path`・`title`・`sectionId`・`manualId`）。`/`や`/announcements`のような、navigation.tsに載らない単独のページは対象にしない
- パスとページの対応: `client/src/App.tsx`のルート。対応表を別に持たない
- Skillsの生成の引数
  - `--name`（必須）: Skillの名前。小文字の英数字とハイフン、64文字まで
  - `--manual`: 分野（`manualId`）。`--section`: セクション（`sectionId`）。`--path`: パスの前方一致。どれもカンマ区切りか繰り返しで複数を指定でき、どれかに合うページを選ぶ。3つのうち少なくとも1つが必須
  - `--description`（任意、1024文字まで）、`--out`（任意、既定は`dist/skills`）

## 処理フロー
1. `vite build`が`dist/public`を作る（これまでどおり）
2. `scripts/export-content.ts`が、ViteのSSR（`ssrLoadModule`）で`client/src/export/entry.tsx`を読み込み、`react-dom/static`の`prerenderToNodeStream`で`App`を1ページずつ描画する。lazyのページが読み込まれるまで待ち、Suspenseの中身は大きさによらずその場に出力させる
3. 描画の前に、jsdomの`window`・`localStorage`・`matchMedia`などをグローバルに置く（`scripts/lib/browser-globals.ts`）。描画の途中でこれらを読む部品があるため
4. 描画結果の`<main>`を、`client/src/export/html-to-markdown.ts`でMarkdownに直す。TSXのソースは読まない
5. 描画結果から本文を戻せない部品と、本文でない部品は、書き出しのときだけ`client/src/export/stubs/`の置き換えに差し替える。置き換えは元の部品と同じ相対パスに置き、元の部品のpropsの型をそのまま受け取る
   - 内容を素直なHTMLで出すもの: `CodeBlock`・`CodePreview`・`CodingChallenge`・`LiveEditor`・`Quiz`・`Faq`・`InfoBox`・`WhyNowBox`・`MermaidDiagram`・`ReferenceLinks`・`SliderChallenge`・Three.jsの`Demo`（`features/threejs/Demo.tsx`）
   - 位置と説明だけを1行で残すもの: `SketchFrame`・`previewOnly`の`CodePreview`
   - 出典欄だけを残すもの: `PageNavigation`・Three.jsの`PageLayout`
   - 何も出さないもの: `Navigation`・`ChatWidget`・`BookmarkButton`・`StepIndicator`・`SectionBadge`・`PageNotes`・`PageToc`・`OSToggle`など
6. OSの選択で本文を出し分けるページ（`useOS`・`usePlatform`を読むページ）は、macOSとWindowsの両方で描画する。同じブロックは1回だけ出し、違う部分だけを「macOSの場合」「Windowsの場合」に分けて並べる
7. 各ページを`dist/public/<path>.md`に書く。先頭にfrontmatter（`title`・`url`・`manual`・`manualId`・`section`・`sectionId`・`exportedOn`）を置く
8. `dist/public/llms.txt`（分野ごとに各`.md`へのリンクを並べた目次）と、`dist/public/llms-full/<manualId>.md`（分野の全ページを1つにまとめたもの）を書く
9. `scripts/build-skill.ts`が、書き出した`.md`から条件に合うページを選び、`<out>/<name>/SKILL.md`（frontmatterに`name`と`description`）と`references/<path>.md`を作る
10. `scripts/check-content-export.mjs`が`dist/public`を読み、全ページぶんの`.md`があること、本文が短すぎないこと、コードブロックが閉じていること、HTMLやJSXの断片が残っていないこと、登録した出典がそのページに出ていて出典欄が1つだけであること、`llms.txt`と分野ごとの全文に全ページが入っていることを確かめる

## ビルドへの組み込み
- `package.json`に`build:client`（`vite build`のあとに書き出し）を足し、`build`はそれを呼ぶ。`vercel.json`の`buildCommand`も`pnpm build:client`にする。本番とCIが同じ手順で書き出す
- Viteのプラグイン（`closeBundle`）には入れない。別のスクリプトにしておくと、`vite build`をやり直さずに書き出しだけを再実行できる（`pnpm export:content`）
- 書き出しは`vite.config.ts`を読まず、ReactとエイリアスだけのViteのサーバーを立てる。PWAやAPIのプラグインは描画に要らない
- CIは`verify`ジョブのビルドの直後に検査（`pnpm check:content-export`）を足す。ジョブの数と名前は変えない
- Service Workerの画面遷移のルート（`vite.config.ts`の`runtimeCaching`の先頭）から`.md`と`/llms.txt`を外す。外さないと、オフラインで開いたときに`index.html`が返る

## エッジケース
- 描画できないページ、本文が200文字に満たないページ、閉じていないコードブロックのあるページ → 一覧を出して終了コード1で止める。空のファイルは書かない
- Suspenseの内側で例外が出たページ → Reactは例外を投げずに読み込み中の表示を出すので、`onError`で受けて失敗として扱う
- コードがバッククォート3つを含む（Markdownを例示するページ） → それより長いフェンスで囲む
- 本文に`<div>`のようなタグが文字として書かれている → `\<div>`とエスケープし、MarkdownのHTMLとして解釈させない
- 文章の中にJSXの属性を書いているページ（JSXの理解度チェックなど） → 検査の許可リスト（`check-content-export.mjs`の`JSX_IN_PROSE`）にパスと理由を書く
- 元の部品を改名・移動して置き換えが外れた → 単体テストが「置き換えと同じ相対パスに元の部品がある」ことを確かめて検出する
- Skillsの生成で、存在しない分野・セクション、1件も合わないパスを指定した → 例外にする。空のSkillは作らない
- Skillsの出力先に、Skill以外のファイルが入ったフォルダがある → 消さずに止める

## 出力
- 正常系: `dist/public/<path>.md`（全ページ）、`dist/public/llms.txt`、`dist/public/llms-full/<manualId>.md`（分野の数）。本番では`https://dev-album.vercel.app/<path>.md`で取得できる
- Skillsの生成: `<out>/<name>/SKILL.md`と`<out>/<name>/references/**/*.md`
- 異常系: 書き出せないページの一覧と理由を標準エラーに出し、終了コード1

## Markdownに含めるもの・含めないもの
- 含める: 見出し、段落、箇条書き、表、リンク（絶対URL）、コードブロック（言語つき）、理解度チェックの問い・選択肢・正解・解説、コーディング演習の最初のコード・ヒント・解答例、よくある質問の答え、InfoBoxの種類と題、mermaidの図のソース
- 含めない: ナビゲーション、ブックマークや完了のボタン、ページ内の目次、メモ欄、動くプレビュー（Three.js・p5.js・編集できるエディタ）。動く部品のあった位置には「元のページで動かせます」の1行を残す
- キーボードの表記（`⌘`と`Ctrl`の出し分け）は、ビルドする環境のユーザーエージェントで決まる。jsdomの上では`Ctrl`になる

## 今回やらないこと
- MCPサーバー（`search_pages`・`get_page`・`list_manual`）。Skillsと`llms.txt`で足りなくなり、検索を何度も引く使い方が出てきた段階で、書き出した`.md`を読むだけのサーバーとして足す
- 作ったSkillをzipにして配ること、リポジトリにコミットして置くこと
- `check:freshness`の結果を書き出しに添えること。いまは書き出した日（`exportedOn`）だけを持つ
- 開発サーバー（`pnpm dev`）での`.md`と`llms.txt`の配信
- `/`・`/announcements`・`/training`など、navigation.tsに載らないページの書き出し

## 完了条件
- [x] `pnpm check`・`pnpm test`・`pnpm build`が緑
- [x] `pnpm check:content-export`が全ページで問題0件
- [x] `pnpm check:prose`が新しい行で通る
- [x] コードの多いページ、理解度チェックのあるページ、表のあるページ、Three.jsとp5.jsのページ、OSで出し分けるページの`.md`を読み、崩れが無いことを確かめた
- [x] `pnpm build:skill --name dev-album-react-ux --manual react,ux-design`でSkillができる
- [ ] 本番で`https://dev-album.vercel.app/llms.txt`と`.md`が取得でき、文字コードがUTF-8で返ることを確かめる（デプロイ後）
