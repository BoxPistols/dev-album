# 出典検査の再照合（2026-12-23）

Issue #246（定期検査の失敗）を受けて、出典レジストリ（`client/src/data/sources*.ts`）と監査の判定（`docs/audits/*-verdicts.json`）の引用を今の一次情報と照合し、合わないものを直した記録。

判定の方法は前回（`docs/audits/2026-12-11-source-recheck.md`）と同じ。合わない引用ごとに今の一次情報を読み、原文から逐語の引用を取り直した。そのうえで本文の主張が今も成り立つかを確かめ、成り立たないものは本文を直した。引用を消して検査を通すことも、検査の条件を緩めることもしていない。

## 照合の範囲

作業した環境は通信できるホストが限られている。監査の判定1368件のうち、この環境で原文を取得できたのは476件で、残りの892件は取得できなかった（引用の誤りという意味ではない）。この892件の状態は、すべてのホストに届くGitHub Actionsの`source-checks.yml`で確かめる。

## 直した件数

| 対象 | 件数 | 内訳 |
|---|---|---|
| 出典レジストリ | 35 | 引用の不一致34件と、404が1件 |
| 監査の判定 | 31 | 引用の不一致30件と、404が1件 |
| 引用の断片 | 2 | `check:quote-fragments`が以前から「文の途中で切れている疑い」としていたもの |

直した監査の判定のうち、照合で見つかった31件は直したあとに原文と照合し直し、すべて一致した。断片の2件のうち`threejs/basics/material.tsx`は、r160の文書の原文と突き合わせた。`react/css-layout/CssGrid.tsx`は、drafts.csswg.orgに届かないため、仕様の元原稿（w3c/csswg-draftsの`css-sizing-3/Overview.bs`）で注記の文を確かめた。

## 到達不能の扱い

| URL | 状況 | 判断 |
|---|---|---|
| nuxt/nuxtのmainの`15.prerendering.md`と`1.server.md` | 404。mainで文書の構成が変わった | 同じ内容を持つタグ`v4.7.1`へ固定した |
| algorithmicbotany.org/papers/#abop | 週次のリンク点検で1件だけ「切れている」と出た | この作業での取得は200を返した。一時的なものとして据え置いた |

## 主な一次情報の変更

- Claude Codeの既定モデルとeffortの既定が変わり、effortの対応表の行が「以降」でまとめられた
- Fast Modeの対応モデルと料金が変わった
- npmで入れるときの要件が、Node.js 22以上から18以上に変わった
- Bashのサンドボックスの説明から「OSが強制する境界」が消え、セキュリティ境界ではないと明記された
- `/plan`がサイドバーで計画を開くセッションができた。その場合はプランモードにならず、計画中も今のモードのまま動く
- 2027年2月16日から、v2.1.348以降の一部の環境で、プランモード中の分類器のレビューが確認の表示に置き換わりうると予告された
- Chrome連携の文書から、DOMの読み取りとFigmaのモックの例が消えた。使えない構成にWSLが加わった
- Claude APIの思考の文書が分かれ、課金の説明はThinking pricingのページへ移った

## 本文を直したページ

| 教材ファイル | 直した内容 |
|---|---|
| `claude-code/claude-core/ExtendedThinking.tsx`、`TokenOptimization.tsx`、`claude-code/claude-intro/SlashCommands.tsx` | 既定モデル、effortの既定と対応モデル、`effortLevel`が無視される範囲、`ultrathink` |
| `claude-code/best-practices/EffectiveWorkflows.tsx` | Fast Modeの対応モデルと料金 |
| `claude-code/claude-core/PermissionModes.tsx`、`ExplorePlanCodeCommit.tsx` | `/plan`がサイドバーで開く場合の補足。PermissionModesは、2027年2月16日からの変更の予告も |
| `claude-code/claude-core/SecurityPermissions.tsx`、`ContextManagement.tsx`、`claude-code/getting-started/WhyClaudeCode.tsx` | サンドボックスでできることと、セキュリティ境界ではないこと。ContextManagementは相対パスの解決の基準も |
| `claude-code/best-practices/BrowserVerification.tsx` | Chrome連携の例と、使えない構成。computer useでほかのアプリが隠れる条件 |
| `claude-code/hooks-advanced/HooksGuide.tsx` | `Setup`と`SessionStart`で使えるHookの種類 |
| `claude-code/mcp/MCPSetup.tsx` | 出力の上限と、超えたときの動き |
| `claude-code/ide-agent-teams/PluginsEcosystem.tsx`、`AgentOrchestration.tsx` | `/plugin`の画面のタブ、`it2`の準備 |
| `claude-code/multi-ai-architecture/FileMap.tsx` | 対象になるCLAUDE.mdの場所 |
| `claude-code/claude-intro/InstallSetup.tsx`、`claude-code/getting-started/Welcome.tsx`、`git/ai-agent/ClaudeCodeSetup.tsx` | npm版のNode.jsの要件 |
| `claude-code/ai-coding-agents/GithubCopilot.tsx` | Freeプランの説明 |
| `ai-ml/lmops/LlmBasics.tsx`、`LmopsWorkflow.tsx` | コード例のモデル、応答からtextのブロックを選ぶ書き方、`max_tokens` |

お知らせは`client/src/data/announcements.ts`の先頭に4件足した。

`scripts/check-links.mjs`は、説明用のドメイン（`.example`で終わるもの）を点検の対象から外した。実在しないホストなので、毎回「切れている」と出ていた。

## 追補: 全件の定期検査で見つかった残り

手元から届かないホストも含めて`source-checks.yml`を作業ブランチで走らせ、残っていた不一致を直した。

- 出典レジストリ: Storybook 8の3件は公式リポジトリの`v8.6.14`のタグへ移した。R2の料金、Vercelのログ（出典を2つに分けた）、VercelのEdge、TypeSafeのモデル、IETFのRateLimitヘッダーの原案（-12）は、今の文面に取り直した
- 監査の判定: medium 16件、reaudit 2件。Nuxtの5件は公式リポジトリの`v4.7.1`のタグ、MUI Xの1件は`v9.20.0`のタグ、Neonの1件は公式リポジトリへ移した。ほかは今の文面に取り直した

| 教材ファイル | 直した内容 |
|---|---|
| `claude-code/ai-coding-agents/OpenAiCodex.tsx` | プランごとに使える場所、利用枠の目安、Proの価格、上限後の続け方 |
| `react/storybook/SbFigma.tsx`、`react/cdd-flow/DesignCodeSync.tsx` | TurboSnapが既定で有効になったこと |
| `infra/edge/EdgeFunctions.tsx` | Next.js 16.3からの`runtime: "edge"`は「非対応」ではなく「非推奨」 |
| `react/deploy/Vercel.tsx` | Let's Encryptが使えないときは別の認証局へ切り替わること |
| `infra/database/ServerlessDb.tsx` | 新しく入れるときは`neon`コマンドが勧められていること |

次の取得失敗は、引用の誤りではなく相手側の応答によるものなので据え置いた。web.archive.org（429・応答なし）、bundlephobia.com・orval.dev・measuringu.com（403）、eur-lex.europa.eu（202）、romanpichler.com（時間切れ）。

### 検査側の変更

- 別々のホストは並行に取りに行く。同じホストへの間隔は守る
- Wikipediaは、汎用のUser-Agentで3秒おきに取り、無いと分かっている`.md`を試さない。約100件中26件あった429が0件になった
- 出典レジストリの照合でも、一時的な失敗（429・5xx・通信の失敗）は5%以内なら落とさない。404・403・不一致は1件でも落とす
- Issueへの報告には、失敗した箇所だけを載せる
