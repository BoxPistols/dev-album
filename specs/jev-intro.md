# specs/jev-intro.md — Jev（System Oneモデル）入門セクション

## 概要

AI・MLマニュアルに「Jev / System Oneモデル」セクションを新設する。JevはTypeSafe AIが2026-09-15に公開した、
文章を生成せず、状態（state）に対する型付きの質問（noul / choice / score）へ確率値で答えるモデル。
「ゼロからの解説 → 環境構築 → 基礎知識 → 設計 → サンプルアプリ → 応用」の流れを、他の講座と同じ構成で扱う。

## 入力

- マニュアル: `ai-ml`、sectionId: `jev`（LMOpsの後ろ）
- 追加ページ（stepは既存末尾の直後・連番。正本は`client/src/lib/navigation.ts`）:
  1. `/ai-ml/jev/jev-overview` Jevとは（System Oneモデルの位置づけ、LLMとの違い、セクションの進み方と前提）
  2. `/ai-ml/jev/jev-account` アカウント登録とAPIキー・課金の準備（直接契約 / Vercel AI Gatewayの2ルート、疎通確認、予算上限）
  3. `/ai-ml/jev/jev-setup` 開発環境の構築（Node / Python SDK、.envの読ませ方、最初の呼び出し）
  4. `/ai-ml/jev/jev-primitives` 3つの質問型と確率の読み方（noul / choice / score）
  5. `/ai-ml/jev/jev-state-design` stateと質問の設計、複数質問の一括評価、エラーとリトライ
  6. `/ai-ml/jev/jev-app-ideas` サンプルアプリのアイデア20（概要のみ。講座で作る5本を明示）
  7. `/ai-ml/jev/jev-triage-app` サンプルアプリ1: 問い合わせの選別（choice + noulの基本形。プロジェクトjev-appsを作り、一覧画面と規則のテストもここで用意する）
  8. `/ai-ml/jev/jev-chart-picker-app` サンプルアプリ2: 図の自動選択（判断の結果で描画が切り替わる。要約はコード、選択はJev）
  9. `/ai-ml/jev/jev-dashboard-app` サンプルアプリ3: 画面の自動強調（20枚のカードを1リクエストで一括採点し、帯と並びを組み替える）
  10. `/ai-ml/jev/jev-design-search-app` サンプルアプリ4: デザイン案の探索（コードが候補を作り、Jevが観点ごとに採点し、コードが重みで順位を決める）
  11. `/ai-ml/jev/jev-flight-app` サンプルアプリ5: フライトの自動操縦（制御ループの中で判断を使う。判断の周期と描画の周期を分ける）
  12. `/ai-ml/jev/jev-advanced` 応用: 信頼度ゲート、LLMとの組み合わせ、評価、制約
  13. `/ai-ml/jev/jev-adoption` 既存アプリへの導入（測ってから入れる。入れない判断も同じ根拠で下す）
  14. `/ai-ml/jev/jev-deploy` 公開と修了チェック（Vercelへのデプロイ、本番のキー、公開エンドポイントの保護、修了チェック、次に学ぶこと）

### サンプルアプリの共通の形（2026-12-19に追加）

学習者がAPIキーだけを持って始め、最後に動くアプリが手元に残ることを到達点にする。5本はSTEP 18で作る1つのNext.jsプロジェクト`jev-apps`に足していく。

- 各アプリは`lib/<app>.ts`（型と純粋な規則）、`app/api/<app>/route.ts`（Route Handler）、`app/<app>/page.tsx`（`"use client"`の画面）の3ファイルを全文で載せる。断片だけを載せる場合は、全文も別に置く
- Route Handlerはリクエストの中でクライアントを作り、失敗時は`console.error`で原因を残したうえで、安全側の答え（人の確認・元の並び・決めない・前回の操作を保つ）を503で返す
- 各アプリのページに「作るファイル」「実行して確認する」（`npm run dev`、画面のURL、curl）を置く
- 測っていない応答の値は書かない。応答例を出せない場合は応答の型を示す

## 処理フロー

1. `client/src/lib/navigation.ts` にSectionInfo 1件 + PageInfo 14件を追加
2. `client/src/lib/navigation.test.ts` の総ページ数・ai-mlのページ数を更新
3. `client/src/App.tsx` にlazy import + Routeを14件追加
4. `client/src/pages/ai-ml/jev/*.tsx` を作成（既存ai-mlページの構造に準拠）
5. `client/src/pages/ai-ml/Home.tsx` のカリキュラムカードに1件追加
6. `client/src/lib/searchIndex.ts` に検索キーワードを追加
7. `client/src/data/sources.ts` に出典を登録（公式SDKの型定義 / OpenAPI由来スキーマは手元で展開して実測扱い、PyPIのREADMEは逐語引用）
8. `client/src/data/announcements.ts` の先頭にお知らせを追加（1ページ1件）
9. `client/src/lib/navigation.ts` にPageInfoを足したときは、`client/src/pages/ai-ml/Home.tsx`のカードのSTEP範囲と、JevOverviewの「進み方」も同じ内容に直す

## 体感のための仕掛け（2026-09-21に追加）

読んで手順どおりに書くだけでは、Jevが「型付きの分類API」にしか見えない。Jevの利点は1回の応答の質ではなく、呼ぶ回数を気にしなくてよいことなので、回数と、確率を行動に変える線を、読者が動かせる形にする。

- 計測パネル（`JevMeter`）は、処理した仕事の数を増やすと、リクエスト回数・応答時間の合計・入力トークン・料金の概算が伸びる。2つの送り方を並べて比べられる。値は1リクエストあたりの実測にリクエスト数を掛けた概算で、ページからJevは呼ばない。その旨をパネル内に明記する
- しきい値ラボ（`SliderChallenge`）は、判定の値は実測のまま固定し、しきい値や重みだけを動かす。動かした結果が画面の振り分け・順位・可否として出る
- 実測が無い数字は出さない。入力トークンを測っていないページでは料金の列を出さず、その理由を書く
- 1件ずつの値を記録していない帯（問い合わせの残り7件など）にしきい値が入ったときは、結果を出さずに「測り直しが要る」と表示する
- `SliderChallenge`は配色をテーマトークンに直し、一覧や表を横幅いっぱいに置く`layout="stacked"`を持たせる

## エッジケース

- 公式サイト（typesafe.ai / docs.typesafe.ai）は執筆環境から取得できない → APIの形は公式SDK（npm `@typesafe-ai/sdk` 0.6.0、PyPI `typesafe-sdk` 0.7.0）に同梱された型定義とOpenAPI生成スキーマを一次情報とし、再現コマンドを出典に残す
- 料金・応答時間は変動する → 数値を本文に固定せず、公式の料金ページで確認するよう書く。二次情報の数値は載せない
- サンプルアプリ5本は実際にJevを呼ぶ前提（プロジェクト作成・.env.local・curlでの疎通・実ページ）で書く。学習ステップのチャレンジはブラウザ内の練習でよい
- API呼び出しはブラウザから行えない（SDKが既定で拒否する）→ プレビュー付きCodingChallengeは「シミュレーション」と明記し、サーバー応答と同じ形の固定データでUI側の判定ロジックだけを扱う
- 公式サイト・コンソールの登録画面は執筆環境から確認できない → アカウントページでは根拠の強さ（公式SDK / 二次情報 / Vercel公式）を分けて書き、画面手順は公式quickstartを正とする
- 教材の題材に、執筆者の所属や業務領域を推測させる例を入れない
- サンプルアプリの題材は「一般の人が日常生活ですぐ使えるもの」「デザイナーに役立つもの」「プロダクト作りに関わる人に役立つもの」「医療現場の業務」「マーケティング分析」など、課題を速く解く実用のものから選ぶ
- （採用しなかった題材の条件。題材を戻すときのために残す）医療の題材では診断・医学的判断を質問の候補に入れない。緊急の兆候は低いしきい値で人へ回し、失敗は自動処理側に倒さない。要配慮個人情報の扱い（同意・委託・保存）を本文の先頭で扱う
- アイデア一覧のフライトシミュレーターのコラムは、Route Handlerとゲームループ側の本物の呼び出しコードを載せたうえで、ブラウザ内はシミュレーションと明記する
- Python / シェルのコードは実行プレビューできない → 静的 `CodeBlock`、または `preview={false}` のCodingChallengeを使う

## 出力

- 正常系: 新セクションがサイドバーに表示され、14ページが3テーマで描画・相互リンクする。TOPの「最新のお知らせ」に各ページのお知らせが出る
- アイデア一覧は「できること」を1行で示すだけに留める。実装は5本のサンプルアプリのページに置く

## 完了条件（検証可能な形で）

- [ ] `pnpm check`（型）緑
- [ ] `pnpm test`（navigationカウント・link-integrity・sources・editor-validation・theme-contrast含む）緑
- [ ] `pnpm build` 成功
- [ ] 本文のAPI仕様の記述が、出典に登録したSDKの型定義 / スキーマと一致する
- [ ] STEP 18〜22の各ページに、lib・route・pageの全文があり、`@typesafe-ai/sdk`（出典に登録した版）とreactの型で`tsc --noEmit`が通る
- [ ] 各サンプルアプリのページに、curlの例と画面のURLを含む「実行して確認する」がある
