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
