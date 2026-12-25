# ARCHITECTURE.md

アーキテクチャ・意思決定・制約の正本（SSOT）。**コードを読めば分かることは書かない**。
「なぜこう作ったか」「何が前提か」だけを残す。日々の操作規約は [AGENTS.md](./AGENTS.md)、
Claude Code 固有の指示は [CLAUDE.md](./CLAUDE.md)、機能仕様は [specs/](./specs/) にある。

<!-- 2026-08-16: DESIGN.md から改名。DESIGN.md は Google Labs が Stitch から切り出した
     ビジュアルアイデンティティ記述フォーマットの名前として実在する（YAML front matter の
     デザイントークン + Markdown の根拠、Apache-2.0、draft）。本ファイルの内容は
     アーキテクチャ決定記録であり、その仕様とは別物なので名前の衝突を解消した。
     https://github.com/google-labs-code/design.md -->

> **UI のビジュアル仕様はここには書かない。** 色・書体・角丸・余白などのデザイントークンは
> `client/src/index.css` が正本（[CLAUDE.md](./CLAUDE.md) のカラートークン節を参照）。

このリポジトリは「Web 開発の実践リファレンス教材」であると同時に、**教材が説く実践（3 層ドキュメント・SSOT・スペック駆動・a11y ゲート）を自ら体現する**ことを設計方針とする。

## アーキテクチャ

- クライアントは React 19 + TypeScript + Vite の SPA。ルーティングは wouter。ホスティングは Vercel（SPA の静的配信 + `api/` の Vercel Functions）。
- Service Worker（`vite.config.ts`のVitePWA）: HTMLは常にネットワークから取り、オフラインのときだけprecacheの`index.html`を返す。precacheを先に返すと、デプロイ後の再訪で消えたチャンクを参照して画面が出なくなる。`pnpm check:sw-update`がビルド結果でこれを確かめる。
- サーバレスAPI: `api/chat.ts`がAIチャットの代理エンドポイント（OpenAI / Gemini、Redisによるクォータ制御）。`vercel.json`が`/api/:path*`を関数へ、残りをSPAへrewriteする。`api/keepalive.ts`は`vercel.json`の`crons`から1日1回呼ばれ、Upstashの無料プランが使われない期間に回数制限のRedisを止めないよう書き込みを1件送る（`CRON_SECRET`が必須。未設定なら実行せず、Vercel Cron以外からは呼べない）。`server/index.ts`（Express）はローカル/代替の静的配信サーバで、Vercel本番の主経路ではない。
- Jevの代理エンドポイント: `api/jev.ts`。質問はサーバ固定で、利用枠はチャットと共用する（[specs/jev-live-triage.md](./specs/jev-live-triage.md)）。
- 教材ページは `client/src/pages/<manual>/<section>/*.tsx`。ページ・セクション・ステップの一覧は `client/src/lib/navigation.ts` が単一の真実として持ち、`App.tsx` のルートと対応する。
- ライブプレビュー基盤: 学習者のコードを Sucrase でブラウザ内トランスパイルし、iframe 内で描画する（JSX / terminal / config / markdown / threejs を `resolvePreviewType()` で判定）。
- 3Dのプレビュー（`threejs`）は、素のThree.jsとReact Three Fiberの両方を動かす。教材には自分のプロジェクトでそのまま使える`import`文を載せ、`linkThreeImports()`が、読み込み済みのグローバル（`THREE`・`THREE_ADDONS`・`React`・`ReactThreeFiber`）から取り出す形に置き換える。
- 海のシェーダー編と開発編（飛行ゲーム）の3Dは、`client/src/features/threejs/`の`sea/`と`flight/`にある素のJavaScriptの部品を`?raw`で読み、ページごとに必要な分をつないでプレビューに渡す。本文に載せるコードも同じ部品から抜き出す。操作した値は、作り直さずに`postMessage`で届ける（`features/threejs/useDemoChannel.ts`、[specs/threejs-ocean.md](./specs/threejs-ocean.md)・[specs/threejs-game-dev.md](./specs/threejs-game-dev.md)）。基礎編と応用編の灯台も、`lighthouse/`の部品で同じように作る（[specs/threejs-basics.md](./specs/threejs-basics.md)）。
- 実践編の3Dは、iframeを使わずページの中で直接描く（`features/threejs/R3fDemo.tsx`。React 19・fiber 9・drei 10・Three.js 0.187）。描いているファイルを`?raw`でも読み、そのまま本文に載せる。読み込む模型（`client/public/models/`）は、`scripts/build-models.mjs`が計算で作る。
- 3 テーマ（Light / Dark 高コントラスト / Dracula）は CSS 変数（`client/src/index.css` の `:root` / `.dark` / `.dark-soft`）＋ html クラス切替で実現。Dracula は `.dark` に `.dark-soft` を重ねて適用する（`.dark` の上に上書き）。

## 主要な制約

- **アクセシビリティは必須要件**。WCAG AA（コントラスト 4.5:1）を満たす。色トークンは実測値で決める（手計算しない）。`text-black`/`text-white`/`bg-white` 直接使用は禁止（テーマ非対応になるため）。
- プレビューiframeは既定`sandbox="allow-scripts allow-same-origin allow-forms allow-modals"`（正本は`lib/preview.ts`の`PREVIEW_SANDBOX`）。`allow-forms`が無いとsubmitイベントが起きず、教材のフォームが動かない。`allow-modals`が無いと`alert()`が何も出さない。ページの外への送信はCSPの`form-action 'none'`で止める。枠の中のCSPは別のページへ移ると効かなくなるので、外のページを枠の中に開くことを`client/index.html`の`frame-src 'self'`で止め、JSXとMarkdownの枠のリンクは、移動の代わりに行き先を表示する（`#`のリンクは枠の中のその場所へ移す）。`allow-same-origin`はセルフホストした`/vendor/`のUMDを同一オリジンとして解決するために要る。緩めた分はiframe内のCSP（`default-src 'none'` / `script-src 'self' 'unsafe-inline'` / `connect-src 'none'`）で多層防御する。`'unsafe-inline'`はトランスパイル済みの学習者コードをインラインで実行するために外せない。3Dのコードのうち`GLTFLoader`を使う物だけは、模型の置き場所（`/models/`）と`blob:`を`connect-src`で許し、`img-src`は`data:`と`blob:`だけにする（`threeModelCsp`）。p5.jsのスケッチの枠は`PREVIEW_SANDBOX`を使わず、`allow-scripts allow-same-origin allow-downloads`にする（`p5IframeAttributes`。フォームの送信と`alert()`は動かない）。カメラ・マイクは使うスケッチの枠にだけ`allow`で許す（使わない枠には`'none'`を明示する。付けないだけでは同一オリジンの枠は既定で許可される）。専用のCSP（`P5_PREVIEW_CSP`）で`'unsafe-eval'`（p5.strandsがシェーダーを組み立てるために使う）と`connect-src data: blob:`を許し、`img-src`は`data:`と`blob:`だけにする。ただしCSPが止めるのは枠の中からの直接の通信だけで、同一オリジンの親ページ（`parent.fetch`など）を経由した通信や`localStorage`への到達は止められない。JSXプレビューと同じく、プレビューが実行するのは教材のコードと学習者が自分で書いたコードに限られる、という前提に立つ。
- Vueの枠（`client/src/features/vue/`）も、同じCSPの考え方で動かす（`VUE_PREVIEW_CSP`）。違いは、画像を`data:`と`blob:`だけにすること。`.vue`の変換は親ページで行い、変換プログラム（`@vue/compiler-sfc`。gzipで約250KB）は枠が画面に近づいてからscriptタグで読む。Viteのバンドルには入れないので、ほかのページの読み込み量は変わらない。
- Next.jsの枠（`client/src/features/nextjs/`）は、サーバーの役をWeb Workerで、画面をiframeで動かす。どちらも`connect-src 'none'`のCSPの中に置き、`fetch`は見本に書いた返事を返す。2つのiframeには`allow-same-origin`を付けず、別のオリジンとして動かすので、学習者のコードから親のページや`localStorage`へは届かない。`/vendor/`のファイルは、CSPに置き場所を書いて絶対URLで読む。Reactは、ほかのプレビューの18.3.1とは別に、19のサーバー用とブラウザ用を`/vendor/`に置く（`scripts/build-react19.mjs`）
- Reactの練習の枠（`client/src/features/react-lab/`）は、Next.jsの枠と同じ部品で切り離した1つのiframeの中で、Vite＋Reactの小さなプロジェクトを動かす。React Routerは`scripts/build-react-router.mjs`で`/vendor/`に書き出す
- 学習記録などは`localStorage`に置く。サイトのデータを遮断したブラウザーでは読むだけで例外になるので、`main.tsx`の先頭で読み込む`lib/install-storage-fallback.ts`が、読めないストレージをメモリ上の`MemoryStorage`に差し替える（記録はタブを閉じると消える）。プレビューのiframeは別の`window`なので、`STORAGE_FALLBACK_SCRIPT`をJSX・Three.js・p5のHTMLの先頭に入れて同じことをする。読めても書けない環境（容量切れなど）があるので、書き込みは`writeStorage`・`removeFromStorage`を通し、例外を出さない。`useSyncExternalStore`で読む学習記録（完了・ブックマーク・ストリーク・実績）は`lib/stored-json.ts`の`createStoredJson`で作り、書き込みに失敗してもそのタブの中では新しい値を返す。
- 教材のトーンはフラットで実用的。エモーショナルなコピー・ネガティブ訴求・クリシェを禁止。

## 意思決定の記録

### 採用: wouter（React Router ではない）
- 理由: 教材 SPA にはフルルーターは過剰。軽量で `App.tsx` の宣言的ルートと相性が良い。
- 画面の位置: 別のページへ移ったら、一番上から見せる。wouterは位置を動かさないので、`main.tsx`の`Router`の`aroundNav`で送る。リンクやボタンの側に`scrollTo`を書かない。

### 採用: Sucrase によるブラウザ内トランスパイル + セルフホスト UMD でプレビュー描画
- 理由: ビルドを挟まず「書いて即結果」を実現するのが教材の核。
- 配信:プレビューが読むUMDはReact / ReactDOM / Three / MUI / Tailwind / styled-components / Emotionの計9本とp5.js、3Dのコードが使うThree.jsの追加の部品（`OrbitControls`・`EffectComposer`など）とReact Three Fiber（dreiの一部を含む）を**すべて`client/public/vendor/`にセルフホスト**する（`client/src/lib/preview.ts`）。最後の2つはグローバル版が配布されていないので、`scripts/build-three-addons.mjs`と`scripts/build-r3f.mjs`でまとめて作る。使うコードの枠だけが読み込む。`/vendor/`は1年間取り直さない設定なので、この2つはファイル名に中身のハッシュを入れ、作り直すと名前も変わる。CDNを単一障害点にせず、オフライン・社内網でも動かすため。iframeのCSPは`script-src 'self' 'unsafe-inline'`のため、外部ホストのスクリプトは構造的に読み込めない（インライン許可は学習者コードの実行にのみ効く）。
- 制約: プレビューのReactは**18.3.1**、Three.jsは**0.160.1**、React Three Fiberは**8.18.0**（dreiは9.122.0）、MUIは**v5.18**に固定する。React 19 / Three.js 0.161+ / MUI v6+はUMDビルドを配布しておらず、セルフホストする成果物が存在しないため。
- 版ずれ検知: `pnpm freshness` で npm レジストリの最新版との乖離を検出する。

### 採用: 3 テーマ + CSS 変数トークン
- 理由: ダークモードと色覚多様性を教材自身が体現する。
- 構成: 地の色（`--background` / `--card` / `--foreground` / `--muted*` / `--border`）はテーマごとに 1 組だけ持ち、全マニュアルで共通にする。

### 採用: マニュアル別ブランドカラーは primary 系トークンだけを差し替える
- 理由: 複数のマニュアルを横断するSPAで「いま自分がどのマニュアルにいるか」を色で示したい。一方で色を情報伝達の唯一の手段にはできない（色覚多様性）。そこで色は現在地の手がかりに留め、識別は番号・アイコン・テキストで行う。
- 構成: `useManualTheme` が `<html data-manual="...">` を付け、`index.css` の `[data-manual="..."]` / `.dark[data-manual="..."]` / `.dark-soft[data-manual="..."]` が `--primary` / `--accent` / `--ring` / `--sidebar-*` のみを上書きする。地の色は触らないので、コンポーネント側は `bg-primary` / `text-primary` を書くだけでマニュアルを意識せずに済む。`infra` / `devflow` は上書きを持たず既定色にフォールバックする。
- 代償: primaryが「ブランド色を持つマニュアル数×3テーマ」通りに分岐し、コントラスト検査の対象がその倍数になる（マニュアルの数は増えるので件数はここに書かない。正本は`client/src/lib/navigation.ts`と`index.css`の`[data-manual]`）。axe（`e2e/a11y.spec.ts`）は実描画を見るぶん代表ページの抜き取りにならざるを得ず、これだけでは取りこぼす。
- 対策: `client/src/lib/theme-contrast.test.ts`を単体テストとして置き、ソースに実在する「文字色クラス × 背景色クラス」の組を全マニュアル × 全テーマのトークン値で評価する。仮想の組み合わせではなく実在する組だけを見るので、使っていない色の理論値で落ちない。axeは実描画の裏取り、こちらは全網羅という分担。

### 採用: `text-primary` に重ねる自己色ティントは `bg-primary/10` を上限とする
- 理由: `bg-primary/α` は下地を primary 自身へ寄せるため、同じ primary の文字を載せるとコントラストの余地が α に比例して減る。`bg-primary/5` のセクションヘッダ内に `bg-primary/10` のバッジを置く定型では実効 α が 1−(1−0.05)(1−0.10) = 0.145 まで上がる。
- 経緯: ブランドカラー導入後の全マニュアル検査で、`bg-primary/20 text-primary`（ステップ番号バッジ）が複数マニュアルで AA 未達だった。選択肢は「24 通りのトークンを組み直す」か「ティントの上限を決める」かの二択で、後者を採った。前者は色相を保てず、ブランド色である意味が薄れるため。
- 結果: ティント上限を `/10` に揃えたうえで、AA に届かなかった 7 トークンだけを色相を保ったまま微調整した（`threejs` `#0F766E`→`#0E6F68` / `ai-ml` `#B45309`→`#A14A08` / `api`・`vue` `#047857`→`#047253` / Dracula 既定 `#BD93F9`→`#CCABFA` / Dracula `git` `#FB7185`→`#FC9EAB` / Dracula `ai-ml` `#F59E0B`→`#F6A721`）。

### 採用: Light の primary = `#1F5CDB`（旧 `#2563EB` から変更）
- 理由: `text-primary × bg-primary/10` が旧値で 4.48:1 と AA 未達だった。`#1F5CDB` で 5.04:1。Dark/Dracula は別 primary のため不変。
- 経緯: テスト戦略セクション追加時の 3 テーマ axe 検査で検出。局所修正はサイト全体で多用されるパターンのためモグラ叩きになるので、Light の primary トークン群を一括で調整した。

### 採用: E2E 全体を CI ゲート化（a11y を含む単一ジョブ）
- 理由: 「ビルドが通る ≠ 正しく描画される」。コントラスト退行・プレビュー描画の破綻を PR 段階で止める。
- 構成: `verify`（型/単体/ビルド）と `e2e`（Playwright 全スペック）の 2 ジョブ。a11y を別ジョブに分けないのは、依存と Chromium の再インストールで CI 時間がほぼ倍になり、得られる signal（どのスペックが落ちたか）はレポートで分かるため。
- 対象: a11y（代表ページ + コードブロックページ × 3 テーマ、critical/serious ゼロ）/ プレビュー基盤（実ライブラリ描画・エラー不変条件）/ Three.js / マニュアル導線。
- 分け方: 3Dのデモのスペック（`e2e/webgl/`）は、ほかのスペックと別の並びで走らせ、5つに分ける（ほかのスペックは2つ）。GPUの無いランナーではCPUで描くので、1つの並びにまとめると、遅い回が10分の上限で打ち切られた。
- 安定性: 共有ランナーのタイミング揺れは `retries: 2`（CI のみ）で吸収し、毎回落ちる実バグと切り分ける。失敗時のみ HTML レポートをアーティファクト保存する。

### 採用: 幅320pxまで、横のはみ出しを基本のCSSと共通の部品で防ぐ
- 理由: WCAG 1.4.10（リフロー）は、縦に読むページが幅320pxで横スクロールなしに読めることを求める。幅1280pxの画面を400%に拡大したときの幅と同じ。
- 折り返し（`client/src/index.css`）: 文節で折り返し、行より長い語だけを途中で割る。横に並べた札が1文字まで縮まないように、最小幅を変えない`break-word`を既定にし、`anywhere`は`h1`・`h2`・`p`と、印と横に並ぶ箇条書きの文、640px未満の`h3`・`h4`に限る。ほかの所で要るときは、その要素に`wrap-anywhere`を付ける。
- 部品: `Button`は、入れ物の幅に入りきらないときだけ折り返す。表と長いコードは`overflow-x-auto`の枠の中だけが動く。幅を決めた名前と説明の横並びは、640px未満では縦に積む。
- 段組み: 768px以上では横の目次が出て、本文の幅が画面より256px狭くなる。文字の多い段組みは、画面の幅ではなく本文の幅（`@container`）で列の数を決める。`@container`の`rem`は、サイトの設定の文字サイズに合わせて伸びる（`md:`などの画面の幅の条件は伸びない）ので、文字を「大」にすると列が早めに減る。
- 検査: `e2e/narrow-width.spec.ts`が、はみ出し方の種類ごとに選んだページを320・375・390pxで、トップを320〜1280pxで測る。文字を「大」にした代表のページと、768pxの段組みでカードから文字が出ないことも見る。全ページは`NARROW_ALL=1 pnpm test:e2e e2e/narrow-width.spec.ts --project=chromium`で測る。

### 採用: syntax ハイライトの一部トークン色を AA 準拠へ差し替え
- 理由: `CodeBlock` が使う prism `vsDark` の 3 トークン色（prolog/constant/punctuation）がコード背景 `#1e1e2e` で AA 未達だった。該当色のみ派生テーマで差し替え（色相は維持、他は不変）。

### 採用: RustとGoの実行結果とwasmは、動かした記録をコミットする
- 理由: 配信のビルド（Vercel）にも読者のブラウザにもrustcやgoが無い。コンパイルエラーや実行結果を手で書くと、実物とずれても気づけない。
- 構成: コード例の元は`client/src/features/{rust,go}/<ページ>/snippets.ts`、ターミナルの実行は`runs.ts`に置き、`pnpm check:rust --write`と`pnpm check:go --write`が動かした結果を`recorded.json`に残す。
- アプリ: 明細アプリ（`tutorials/rust/meisai`）のwasmは`pnpm build:rust`、更新チェッカーの見本（`tutorials/go/demo`）のwasmは`pnpm build:go`で作り、コミットする。`vite-course-apps-plugin.ts`が、画面のファイルを`/apps/meisai/`と`/apps/koshin/`の下に配る（画面のURLは末尾に`index.html`が付く。省いたURLは`vercel.json`が転送する）。更新チェッカーの画面は、読者が作る`koshin/web`と同じファイルを使う。
- 検査: 元のコードと記録（またはwasm）の組がそろっているかは`rust.test.ts`と`go.test.ts`がハッシュで見る。実際に動かした結果との一致は`tutorials-rust.yml`と`tutorials-go.yml`が見る。エラーの文はコンパイラのバージョンで変わるので、記録を取ったのと同じバージョンで動かす。
- 読者の再現: 講座の各ページの終わりの状態を`tutorials/{rust,go}/step-*`に置き、前のページから増えた行がすべてページに載っていることを`rust-pages.test.tsx`と`go-pages.test.tsx`で確かめる。

### ハーネスの範囲: Inform / Verify / Correct を主軸に置き、Constrain はプロジェクト最小限にとどめる
- 本リポジトリの「ハーネス」（AI・人間が正しく作業するための足場）は 4 象限で整理する: **Inform**（何をどう作るかを伝える = 3 層ドキュメント・specs）/ **Verify**（正しさを機械で確かめる = CI の型・単体・a11y）/ **Correct**（逸脱を正す基準 = レビュー規約）/ **Constrain**（危険な操作を機械的に封じる）。
- 品質の主軸は Inform / Verify / Correct に置く。Constrain は Claude Code のプロジェクトスコープ設定（`.claude/settings.json` の permission 許可・拒否リストと整形 hook）に**最小限だけ**載せる。
- オペレータ個人スコープの設定（`~/.claude/settings.json`、承認モード、外部ツール接続）は**リポジトリに載せない**。権限は個々の環境・信頼境界に依存し、リポジトリに固定すると環境差で壊れるか、誤った安心を与えるため。非目標として明記する（欠落ではなく設計判断）。
- 重要な前提: リポジトリ内の Constrain は**セキュリティ境界ではない**。手元の設定で容易に上書きできるので、実効的な防御は Verify（CI ゲート）と Correct（レビュー）が担う。

## 既知の課題

- E2E は Chromium 単一ブラウザでの検証。WebKit/Firefox 固有の描画差は捕捉できない。
- a11y 検査は代表ページの抜き取りで、全 300 ページ超を網羅していない。新セクション追加時は `e2e/a11y.spec.ts` の `PAGES` に代表 1 ページを足す運用で補う。
- axe-core は自動検出できる違反のみを捕捉する（キーボード操作の妥当性・読み上げ順序の自然さ等は人手の確認が要る）。
- 依存の major 更新は ADR を切って計画的に取り込む（CI が緑でも互換モードで動いているだけのことがある）。

## 参考資料

- 変更履歴・お知らせ: `client/src/data/announcements.ts`
- 貢献ガイド: [CONTRIBUTING.md](./CONTRIBUTING.md)
