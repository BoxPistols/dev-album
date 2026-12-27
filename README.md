# Dev Album

Web開発を「読んで、書いて、その場で動かして」学ぶ日本語の技術マニュアル。React・Claude Code・Three.jsなどのマニュアルを、Web標準とアクセシビリティの観点で解説する。

**デモ: https://dev-album.vercel.app**

[![CI](https://github.com/BoxPistols/dev-album/actions/workflows/ci.yml/badge.svg)](https://github.com/BoxPistols/dev-album/actions/workflows/ci.yml)

[![Dev Albumのトップページ](docs/images/hero.png)](https://dev-album.vercel.app)

## 見どころ

| 項目 | 内容 | 実装 |
|---|---|---|
| 安全なライブプレビュー | 学習者が書いたJSX/Three.jsをSucraseで変換し、srcDoc iframe + CSP（`connect-src 'none'`）で実行する。iframeは親と同一オリジンのため、外部送信の遮断はCSPが担う。描画用のUMDはセルフホスト | [`client/src/lib/preview.ts`](client/src/lib/preview.ts) |
| AIが書いた内容のファクトチェック | 監査結果の逐語引用を出典から実際に取得して照合し、言い換え・捏造を機械で弾く。月次で定期実行 | [`scripts/verify-verdicts.mjs`](scripts/verify-verdicts.mjs) / [`docs/audits/`](docs/audits/) / [`source-checks.yml`](.github/workflows/source-checks.yml) |
| Claude Codeでの運用 | 役割別のサブエージェント7種・スキル8種・照合コマンドを持つ。規約は[AGENTS.md](AGENTS.md)、設計判断は[ARCHITECTURE.md](ARCHITECTURE.md)、仕様は[specs/](specs/README.md)に一元化 | [`.claude/`](.claude/) |

## クイックスタート

```bash
pnpm install
pnpm dev     # 起動時に表示されるURLを開く
```

作者: Ito Atsushi（[ポートフォリオ](https://asagiri-design.carrd.co/) / [GitHub](https://github.com/BoxPistols)）

## ドキュメント

ルールと知識は 3 層 + 仕様で一元管理する（正本は各 1 箇所）。

| ファイル | 役割 |
|---|---|
| [AGENTS.md](./AGENTS.md) | ツール非依存の共通規約（コーディング / テスト / PR / レビュー）の正本 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | アーキテクチャ・意思決定・制約の正本 |
| [CLAUDE.md](./CLAUDE.md) | Claude Code 固有の指示、プレビュー / 教材固有の詳細 |
| [specs/](./specs/README.md) | 機能・教材セクションの自然言語仕様（スペック駆動） |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | 貢献ガイド |

## 技術スタック

| 技術 | 用途 |
|------|------|
| React 19 + TypeScript | UI |
| Vite | ビルド + HMR |
| Tailwind CSS 4 | スタイリング |
| wouter | ルーティング |
| Sucrase | ブラウザ内 JSX トランスパイル（プレビュー） |
| React Three Fiber | 3D プレビュー |
| prism-react-renderer | シンタックスハイライト |
| Vercel | ホスティング（静的配信 + `api/` の Functions） |

## セットアップ

パッケージマネージャは **pnpm 固定**（`packageManager` フィールド）。npm / yarn を混在させない。

```bash
pnpm install
pnpm dev
# → 起動ごとにポートを乱数で選ぶ（30000-39999）。実際の URL は起動時の出力を見る
# ポートを固定したいときは PORT を渡す: PORT=3456 pnpm dev
```

## コンテンツ構成

ページ・セクション・ステップの単一の真実は`client/src/lib/navigation.ts`が持つ（マニュアル数とページ数は`navigation.test.ts`が固定している）。

| マニュアル | 内容 |
|-----------|------|
| Git / GitHub 入門 | 基本操作、ブランチ、PR、AI エージェント連携 |
| React / TypeScript / Next.js入門 | React 19、Next.js 16、CSS、Storybook、a11y、アーキテクチャ |
| Claude Code & 開発環境 | CLI、MCP、AI コーディングエージェント、Hooks、CI/CD |
| Three.js / React Three Fiber入門 | シーン構築、R3F、飛行シミュレーション、海のシェーダー |
| p5.js / ジェネラティブアート入門 | 図形と色、三角関数、乱数とノイズ、フラクタル、カメラと音、3D、ゲーム、物理シミュレーション、作品の公開 |
| AI / Python / 機械学習 | Python・機械学習・LLM・LMOps の基礎 |
| UX デザイン入門 | ユーザーリサーチからプロトタイピング・評価まで |
| API 設計 / OpenAPI 入門 | REST API 設計、OpenAPI/Swagger、API 検証 |
| Vue 3 / Nuxt 入門 | Composition API、Pinia、Nuxt |
| Go入門 | お気に入りのサイトの更新を知らせるアプリを作りながら、文法、エラー処理、goroutine、go test、net/httpを扱う |
| Rust入門 | 所有権と借用、struct、Option / Result、集計、テスト、WebAssembly（カードの明細から毎月続いている支払いを見つけるアプリを作り、公開する） |
| Laravel Rust入門 | Laravel CLI、SQLite、モデルとマイグレーション、入力チェック、業務アプリのCRUD |
| Webセキュリティ入門 | インジェクション、認証とアクセス制御、設定、依存の管理（ページの中の模擬環境で試す） |
| バックエンド / インフラ / DevOps 入門 | ホスティング、エッジ、BaaS、DB、BFF、CI/CD |
| 開発フロー / チーム / DesignOps 入門 | アジャイル、スクラム、コードレビュー、DesignOps |

別途、UI トレーニング（HTML/CSS/JS の実践チャレンジ）を持つ。

## アーキテクチャ

```
client/src/
├── components/          共有コンポーネント
│   ├── CodeBlock.tsx      静的コード表示（シンタックスハイライト）
│   ├── CodePreview.tsx    コード + ライブプレビュー（左右分割）
│   ├── CodingChallenge.tsx  チャレンジエディタ（ハイライト + プレビュー + 判定）
│   ├── Navigation.tsx     サイドバーナビゲーション
│   └── ...
├── contexts/            ThemeContext, LayoutContext
├── data/                トレーニングチャレンジ、お知らせ
├── features/threejs/    Three.js 専用（枠はDemoとR3fDemo、部品は編ごとにsea/・harbor/・flight/・lighthouse/・house/・island/・buoys/）
├── features/p5/         p5.js専用（SketchFrame）
├── features/security/   Webセキュリティの演習の模擬環境
├── features/course/     アプリを作る講座（RustとGo）の共通の部品
├── features/rust/       Rustの図・演習と、rustcやcargoを動かした記録（アプリ本体はtutorials/rust/）
├── features/go/         Goの図・演習と、goを動かした記録（アプリ本体はtutorials/go/）
├── hooks/               useBookmarks, useProgress
├── lib/
│   ├── navigation.ts      マニュアル・セクション・ページ定義（SSOT）
│   ├── preview.ts         プレビュー HTML 生成（JSX / Three.js / p5.js / Terminal / Config / Markdown）
│   └── searchIndex.ts     全文検索インデックス
└── pages/
    ├── git/ react/ claude-code/ threejs/     マニュアル別ページ
    ├── ai-ml/ ux-design/ api/ vue/          〃
    ├── go/ p5js/ infra/ devflow/            〃
    ├── rust/                                 〃
    ├── laravel-rust/                         〃
    ├── Training.tsx     UI トレーニング
    ├── Landing.tsx      LP
    └── BugReport.tsx    バグ報告ページ
```

## プレビューシステム

CodingChallenge / CodePreview のライブプレビューは以下の仕組みで動作する。

```
ユーザーのコード入力
  ↓
resolvePreviewType() で自動判定
  ├── jsx      → Sucrase トランスパイル → React 18.3.1 UMD（セルフホスト）で描画
  ├── threejs  → Three.js 0.160.1 UMD（セルフホスト）で描画。React Three Fiberのコードは、React 18.3.1とfiber 8.18.0で描画
  ├── p5       → p5.js 2.4.0（セルフホスト）でスケッチをグローバルモードのまま実行
  ├── terminal → シンタックスハイライト付きターミナル表示
  ├── config   → JSON バリデーション + ハイライト
  └── markdown → Markdown パーサーで HTML 変換
  ↓
srcDoc iframe（sandbox="allow-scripts allow-same-origin allow-forms allow-modals" + CSP）で表示
（p5.jsのスケッチの枠は別の設定。下の説明を参照）
```

- プレビューが読むUMD（React / ReactDOM / Three / MUI / Tailwind / styled-components / Emotionの計9本とp5.js、Three.jsの追加の部品、React Three Fiber）は`client/public/vendor/`に**セルフホスト**する。CDNを単一障害点にせず、オフライン・社内網でも動かすため。
- 3Dのコードでは、`three`・`three/addons/…`・`react`・`@react-three/fiber`・`@react-three/drei`の`import`文をそのまま書ける。使える部品は、`scripts/build-three-addons.mjs`の`ADDONS`と`scripts/build-r3f.mjs`の`DREI`に並べた物で、足したときはスクリプトを回して`client/public/vendor/`のファイルをcommitする。
- iframe 内の CSP は `default-src 'none'; script-src 'self' 'unsafe-inline'; connect-src 'none'` を軸に組む（正本は `client/src/lib/preview.ts` の `PREVIEW_CSP`）。`'unsafe-inline'` はトランスパイル済みの学習者コードをインラインで実行するために要り、外部ホストのスクリプト読み込みと fetch / XHR / WebSocket による外部送信は `'self'` / `'none'` で構造的に封じる（`img-src https:` を許しているため画像リクエスト経由の外部 GET は残る）。
- `sandbox`に`allow-scripts`と`allow-same-origin`を併せて付けているため、プレビュー内のコードは親ページと同じオリジンで動き、sandboxによる隔離は効かない（Chromeもコンソールでそう警告する）。プレビューが実行するのは教材のコードと学習者が自分で書いたコードに限られる。
- `allow-same-origin`を外さないのは`localStorage`を使う教材のため。外すとiframeが不透明オリジンになり、`localStorage`が`SecurityError`を投げる。例: `/react/hooks-deep/custom-hooks`のuseLocalStorageデモは、外すとリロード後に値が残らない（Chromiumで確認）。`/vendor/`のUMD読み込みは外しても動く。
- 枠の中に開けるページは、`client/index.html`のCSP（`frame-src 'self'`）で自分のサイトだけに限る。JSXとMarkdownの枠（`buildPreviewHtml`・`buildMarkdownPreviewHtml`）では、リンクを押すと、移動の代わりに行き先を表示する
- p5.jsのスケッチ（`setup()`と`createCanvas()`を含むコード）は`buildP5PreviewHtml`が組み立てる。iframeの`sandbox`は`allow-scripts allow-same-origin allow-downloads`（PNG保存のため）で、`allow-forms`と`allow-modals`は付けない。カメラ・マイクは使うスケッチの枠にだけ許す。CSPは`P5_PREVIEW_CSP`を使い、枠の中からの外部ホストへの通信は遮断したまま、データURLと利用者が選んだファイル（`blob:`）だけを通す（親ページを経由した通信はJSXプレビューと同じく止められない）。枠は画面に近づいてからマウントする（`P5Frame`。srcdocのiframeには`loading="lazy"`が効かない）。動き続ける表示は一時停止でき、画面外では自動で止まる
- Vueの`.vue`を書き換える枠（`client/src/features/vue/`）は、上の部品とは別に作ってある。Vue・Vue Router・Pinia・変換プログラム（`@vue/compiler-sfc`）を`client/public/vendor/`から読み、変換プログラムは枠が画面に近づいてから読み込む。バージョンを上げるときは`scripts/build-vue-vendor.mjs`を直して`pnpm build:vue`を回し、`pnpm test client/src/features/vue`で全部の見本と問題を動かす（仕様は`specs/vue-playground.md`）
- p5.jsのスケッチは`pnpm check:p5`で実ブラウザに通す（`scripts/check-p5-sketches.mjs`）。教材ページから全スケッチを取り出して数フレーム回し、描画時のエラーを検出する
- Rustのコード例とターミナルの結果は、`pnpm check:rust`で手元のrustcとcargoに通して記録と比べる（`scripts/check-rust-records.mjs`）。ページの図が使う明細アプリのwasmは`pnpm build:rust`で作り直す
- Goのコード例とターミナルの結果は、`pnpm check:go`で手元のgoに通して記録と比べる（`scripts/check-go-records.mjs`）。最初のページで動く更新チェッカーのwasmは`pnpm build:go`で作り直す
- `detectComponentName()`: `App` が定義されていれば優先的にレンダリング
- `detectLanguage()`: tsx / css / bash / markup を自動判定（ハイライト用）
- Tab / Shift+Tab でインデント操作対応

## Claude Code 統合

### Skills（`/スキル名` で呼び出し）

| スキル | 内容 |
|--------|------|
| `/review` | PR / 変更のコードレビュー |
| `/commit` | 日本語コミットメッセージ生成 + commit |
| `/test` | vitest + Playwright 一括実行 + 失敗修正 |
| `/build-check` | ビルド + テスト + デプロイ確認 |
| `/fix-preview` | プレビューエラー調査・修正 |
| `/create-page` | 新規教材ページ作成（ルーティング込み） |
| `/academic-page` | 一次情報に基づく教材ページ作成（出典を機械検証できる形で残す） |
| `/evidence-check` | 教材の記述が一次情報に基づいているかを検証 |
| `/photoreal-scene` | 3D描画の写実性を上げる・場面を部品に分ける（撮影と画像の比較の道具付き） |

### Commands（`/project:コマンド名` で呼び出し）

| コマンド | 内容 |
|---------|------|
| `/project:deploy-check` | デプロイ前最終チェック |
| `/project:audit-previews` | 全プレビュー検証 |
| `/project:fact-check` | Claude Code 教材を公式ドキュメントと照合 |

### Hooks

| イベント | 処理 |
|---------|------|
| PostToolUse / Write | `.tsx` `.ts` `.css` ファイル書き込み後に prettier 自動フォーマット |

### Permissions

- 許可: ビルド、テスト、Git 操作、ファイル読み書き
- 拒否: `rm -rf /`、`git push --force`
- リポジトリに載せるのはプロジェクトスコープの最小限のみ。これは**セキュリティ境界ではなく**、実効的な防御は CI ゲートとレビューが担う（[ARCHITECTURE.md](./ARCHITECTURE.md) 参照）。

## AIエージェントへの配布（llms.txt / Skills）

各ページの本文をMarkdownとして配っている。ビルドのあとに全ページを描画し、`dist/public`に書き出す（仕様は[specs/content-export.md](specs/content-export.md)）。

| 取得するもの | 場所 |
|---|---|
| 目次（全ページのMarkdownへのリンク） | https://dev-album.vercel.app/llms.txt |
| 1ページぶんのMarkdown | ページのURLの末尾に`.md`を付ける（例: https://dev-album.vercel.app/react/state-events/use-state.md ） |
| 分野ごとの全文 | `https://dev-album.vercel.app/llms-full/<manualId>.md`（例: https://dev-album.vercel.app/llms-full/react.md ） |

Markdownには、コードブロック、理解度チェックの正解と解説、コーディング演習の解答例が入る。動くプレビューは入らない。

選んだ分野だけのAgent Skill（`SKILL.md`と`references/*.md`）を手元で作れる。

```bash
pnpm build:client   # vite buildのあとにMarkdownを書き出す

# ReactとUXデザインの全ページ
pnpm build:skill --name dev-album-react-ux --manual react,ux-design

# デザインシステムに関わるページだけ（セクションとパスの前方一致で選ぶ）
pnpm build:skill --name dev-album-design-system \
  --section design-tokens \
  --path /react/architecture/design-system,/ux-design/ui-design

pnpm build:skill --help
```

出力先は`dist/skills/<名前>/`（`--out`で変えられる）。できたフォルダを`~/.claude/skills/`か、プロジェクトの`.claude/skills/`に置くと、Claude CodeがSkillとして読む。指定できる分野（`manualId`）とセクション（`sectionId`）は[`client/src/lib/navigation.ts`](client/src/lib/navigation.ts)にある。

書き出したMarkdownの検査は`pnpm check:content-export`（全ページぶんあるか、コードブロックが閉じているか、HTMLやJSXの断片が残っていないか）。CIの`verify`でもビルドの直後に走る。

## デザインシステム

### カラートークン

CSS 変数ベース。Light / Dark（高コントラスト）/ Dracula（ソフトダーク）の 3 テーマ。正本は `client/src/index.css`。

| トークン | Light | Dark | Dracula | 用途 |
|---------|-------|------|---------|------|
| `--primary` | #1F5CDB | #93C5FD | #CCABFA | アクション、リンク（マニュアル内では下記のブランド色に差し替わる） |
| `--foreground` | #3F3F46 | #E4E4E7 | #F8F8F2 | 本文テキスト |
| `--muted-foreground` | #67676F | #A8A8B3 | #B4BEDD | 補助テキスト |
| `--background` | #FAFAFA | #09090B | #282A36 | ページ背景 |
| `--card` | #FFFFFF | #18181B | #313545 | カード背景 |
| `--muted` | #F4F4F5 | #27272A | #44475A | セクション背景 |
| `--border` | #E4E4E7 | #27272A | #44475A | ボーダー |

いずれも WCAG AA（4.5:1）を実測で満たす値。手計算せず検算ツールで確定する。

### マニュアル別ブランドカラー

マニュアルを開いている間は `<html data-manual="...">` が付き（`useManualTheme`）、`index.css` の `[data-manual="..."]` ブロックが `--primary` 系（`--primary` / `--accent` / `--ring` / `--sidebar-*`）だけを各ブランド色に差し替える。地の色（`--background` / `--card` / `--foreground`）は共通のまま変わらない。

| マニュアル | Light | Dark | Dracula |
|---|---|---|---|
| `learning` | #456E0D | #A3E635 | #BEF264 |
| `git` | #BE123C | #FB7185 | #FC9EAB |
| `react` | #4F46E5 | #A5B4FC | #A5B4FC |
| `claude-code` | #6D28D9 | #C4B5FD | #C4B5FD |
| `threejs` | #0E6F68 | #2DD4BF | #2DD4BF |
| `ai-ml` | #A14A08 | #F59E0B | #F6A721 |
| `ux-design` | #BE185D | #F9A8D4 | #F9A8D4 |
| `api` | #047253 | #34D399 | #34D399 |
| `vue` | #047253 | #42B883 | #50FA7B |
| `go` | #006C84 | #00ADD8 | #8BE9FD |
| `p5js` | #A21CAF | #E879F9 | #F0ABFC |
| `rust` | #7C4A2D | #DEA584 | #EDC1A6 |
| `laravel-rust` | #B91C1C | #F87171 | #FFA89F |

`infra` / `devflow` は上書きを持たず、既定の `--primary` を使う。

色は**情報を伝える手段ではなく、現在地の手がかり**として使う。マニュアルの識別は番号・アイコン・テキストで行い、色だけに依存しない（色覚多様性への配慮）。

ブランド色はマニュアル数×3テーマに分岐するため、目視や代表ページの抜き取りではAA未達を取りこぼす。`client/src/lib/theme-contrast.test.ts`がソースに実在する「文字色クラス×背景色クラス」の組だけを、ブランド色を持つ全マニュアル×3テーマで評価し、WCAG AA 4.5:1を下回ったら失敗する。ここの色を変えるときはそのテストを通してから確定する。

`text-primary` を重ねる自己色ティントは `bg-primary/10` を上限とする。`bg-primary/α` は下地を文字色そのものへ寄せるため、α を上げるほどコントラストの余地が減る（`bg-primary/5` のセクションヘッダ内に置くと実効 α は 0.145 になる）。

### 禁止パターン

| 禁止 | 推奨 |
|------|------|
| `text-black` / `bg-white` 直接使用 | `text-foreground` / `bg-background` |
| 角丸カードに 1 辺だけのボーダー | hover shadow + 全辺 border |
| `shadow-lg` | `shadow-sm` |
| `duration-500` 以上 | `duration-150` ～ `200` |
| `/* */` in CodingChallenge | `//` コメントを使用 |
| 色だけで情報伝達 | アイコン + テキスト併用 |
| `bg-primary/20` に `text-primary` | `bg-primary/10` まで（自己色ティントで AA を割る） |
| プレビューに React 19 / Three.js 0.161+ | React 18.3.1 / Three.js 0.160.1（UMD 未配布のため） |

## テスト

```bash
pnpm check                       # 型チェック（tsc --noEmit）
pnpm test                        # Unit テスト（Vitest）
pnpm test:e2e                    # E2E 全スペック（Playwright, a11y 含む）
pnpm test:a11y                   # a11y のみ（axe-core, 3 テーマ）
pnpm test src/lib/editor-validation.test.ts   # 全チャレンジコードのトランスパイル検証
```

E2E は `playwright.config.ts` の既定ポート 3400 を使い、その値を dev サーバへ明示的に渡す（`pnpm dev` の既定は乱数なので、渡さないと待ち受け側とずれる）。3400 が他プロジェクトに使われている場合は、そのサーバを再利用して誤った結果になるため、`PORT=3401 pnpm test:e2e` のように空きポートを指定する。

CI（`.github/workflows/ci.yml`）は`verify`（型 → 単体 → ビルド）、`e2e`（Playwrightの全スペック。3Dのデモとそれ以外に分け、それ以外はさらに2つに分けて並べて走らせる）、`p5`（p5.jsのスケッチの実行検査。同じく2つに分ける）の3ジョブ。

## デプロイ

Vercel に自動デプロイ（main push で発火）。

```json
// vercel.json
{
  "buildCommand": "pnpm build:client",
  "outputDirectory": "dist/public",
  "rewrites": [
    { "source": "/api/:path*", "destination": "/api/:path*" },
    { "source": "/(.*)", "destination": "/" }
  ]
}
```

## 品質の定期点検

教材が引用する出典と外部リンクは、こちらが何もしなくても向こう側で変わる。リンク切れ、リダイレクト、本文の改稿、いずれも誰も気づかないまま教材が古くなるので、定期実行で見張る。

頻度は変化の速さと所要時間で分けてある。リンクは連続的にゆっくり腐るのに対し、引用のズレは出典側が改稿したときにまとめて出る。実測でリンク検査は約 5 分、引用の照合は medium だけで 22 分・全部で 40 分。

### 週次 — 外部リンク（`.github/workflows/link-maintenance.yml`）

毎週月曜。人手を必要としない。

1. `pnpm check:links` で教材内の外部URL（約800件）を確認する
2. `pnpm fix:links` でリダイレクトされるものを恒久 URL に書き換える
3. **`pnpm check:links` をもう一度回して、書き換えた URL が本当に届くか測り直す**
4. 切れが増えていなければ PR を出す。増えていたら PR を出さず issue に回す

3 を省かない。書き換えは 2 種類の壊し方をする。短い URL が長い URL の内側にあるときの二重置換（`/docs/installation` が `/docs/installation/using-vite` の前半を書き換える）と、落とせないロケール接頭辞（readthedocs の `/en/stable/` は実際のパス）。どちらも道具側で対策済みだが、無人で本番に 404 を送らないための最後の関門として残している。

差分が 0 件なら PR を作らない。毎週空の PR が出ると、それ自体がノイズになる。

自動マージにはしていない。再検査が見るのは「届くか」だけで、「同じ内容のページか」までは見ない。リダイレクト先が別の内容に差し替わっている場合は素通りする。diff は URL の置換だけなので、そこだけ見ればよい。

### 月次 — 出典の逐語照合（`.github/workflows/source-checks.yml`）

毎月 1 日。引用が原文に今もあるかを照合する。

| 検査 | 見るもの |
|---|---|
| `check:sources` | 出典レジストリの逐語引用が原文にあるか |
| `check:verdicts` | 監査 JSON（medium）の引用が原文にあるか |
| `check:verdicts:low` | 同（low） |
| `check:verdicts:followup` | 追補監査。実ブラウザで描画する出典を含む |
| `check:verdicts:reaudit` | 再監査 JSON |
| `check:freshness` | `verifiedAt` が 180 日より古い出典が無いか |

### 赤の扱い

**PR ゲートには入れない。** 外部に取りに行く検査は相手側の一時的な障害で落ちるので、無関係な PR を止めてしまう。

**通知は issue であって、ワークフローの赤ではない。** 失敗した検査は 60 秒おいて 1 度だけ再実行し、2 回目の結果だけを採る。報告先は**固定タイトルの issue 1 本**で、実行ごとに新しい issue は立てない（`.github/scripts/append-or-create-issue.sh`）。

**取得失敗と不一致を区別する。** 引用の不一致は「原文が変わった」合図なので 1 件でも赤にする。取得できなかったものは全体の 5% を超えたときだけ赤にする。703 URL のうち数件が相手側の都合で取れないことは毎回起こり（GitHub Actions のランナー IP を 403 で弾く出典があり、`web.archive.org` は時々応答しない）、そのたびに赤くすると通知が読まれなくなって本当の変化を運べなくなる。逆に大半が取れていないなら、個別の出典ではなく検査そのものが動いていない。判定は `client/src/lib/verdict-outcome.test.ts` で固定してある。

### 判断が要るものだけを人に回す

件数が膨らむと運用は破綻する。機械で直せるものは自動修正へ回し、issue に残すのは判断が要るものだけにする。

機械で足りるもの（LLM 不要）:

- リダイレクト → 恒久 URL（`fix:links`）
- 動く URL → 版や期間を打った固定 URL（`releases/latest` や `downloads/point/last-month` など）
- 引用の書式ズレ（HTML 版の出典に Markdown の表行を引いている、桁揃えの空白を引用に含めている）

人または AI の判断が要るもの:

- 引用が主張を支えなくなった（出典側が内容を改稿した）
- 主張そのものを落とすか書き直すか

2026-08-23 の実測では、不一致 5 件のうち 4 件が前者、1 件だけが後者だった。AI に修正させる場合も、**PR を作らせるところまでにして機械照合をゲートにし、diff は人が見る**。修正 pass 自体が新しい誤りを持ち込むため（`docs/audits/` に実例がある）。

### 手で回すとき

```bash
gh workflow run link-maintenance.yml   # 週次のリンク点検を今すぐ
gh workflow run source-checks.yml      # 月次の出典照合を今すぐ

pnpm check:links --json > /tmp/links.json   # 手元で確認結果を機械可読で出す
pnpm fix:links /tmp/links.json              # 何をどう書き換えるかを出すだけ
pnpm fix:links /tmp/links.json --write      # 実際に書き換える
pnpm check:links                            # 書き換えた URL が届くか測る
```

手順の詳細と落とし穴は `.claude/skills/evidence-check/SKILL.md` にある。

## バグ報告

- アプリ内: https://dev-album.vercel.app/bug-report
- GitHub Issue: フォーム形式（URL + カテゴリ + スクショ）

## ライセンス

[MIT](./LICENSE)

ほかの作者のコードには、それぞれのライセンスが適用されます（例: `client/src/features/threejs/LICENSE-pcg3d.txt`、`tutorials/laravel-rust/`の各フォルダの`LICENSE.md`）。`tutorials/blender/`のPythonのファイルは、`bpy`を使うため[GPL 3.0以降](./tutorials/blender/LICENSE)です。
