# specs/threejs-ocean.md — Three.jsマニュアル / 海のシェーダー編

## 概要
Three.jsマニュアルに「海のシェーダー編」を新設する。外洋の海面を1枚の板とシェーダーだけで作り、波の形・法線・色・仕上げの順に組み立てる。
データ可視化編の「GLSL入門」「水面と水中の表現」（`ShaderMaterial`、`attribute` / `uniform` / `varying`、フレネル、`onBeforeCompile`）を前提にし、同じ内容は繰り返さずリンクで参照する。
データ可視化編の水面は「深さを読みやすくする」ための簡略な表現で、sin波と画素の差分の法線で足りた。この編は海面そのものを主役にするので、波の尖り・なめらかな陰影・空の映り込み・泡を扱う。

## 入力
- マニュアル: `threejs`、sectionId: `ocean`（title「海のシェーダー編」）、データ可視化編の後ろに置く
- 追加ページ（stepは既存末尾の直後から連番、パスは `/threejs/ocean/<slug>`）
  1. `gerstner` Gerstner波で海面を作る — sin波との違い、頂点の横移動、波長と速さの関係、尖り具合の上限、波の重ね合わせ
  2. `normals` 波の法線と光 — 法線が古いままだと陰影が追従しない、画素の差分・式の微分・有限差分の3つの求め方、法線を色で確かめる
  3. `color` 海の色・空・泡 — 空をシェーダーで描く（空の球の中心はカメラに合わせ続ける）、映り込み（反射ベクトルとフレネル）、波の高さによる色、泡、トーンマッピングと色空間の変換
  4. `finish` 細部と仕上げ — GLSLで書くノイズ（fbm）でさざ波を足す、分割数と解像度の負荷、動きを控える設定、次に進む先（FFTの海、addonsのWater / Sky）
- 既存ページの修正
  - `basics/animation`: `Timer`はこのサイトのプレビュー（three@0.160.1）に入っていないことを注記する
  - `game-dev/terrain`: `CodingChallenge`の`hints`を`keywords`と1対1にする

## 処理フロー
1. `client/src/lib/navigation.ts` にSectionInfo 1件とPageInfo 4件を追加
2. `client/src/lib/navigation.test.ts` の総ページ数とthreejsのページ数を更新
3. `client/src/App.tsx` にlazy importとRouteを4件追加
4. `client/src/pages/threejs/ocean/*.tsx` と共通のコード片 `snippets.ts` を作る（`client/src/features/threejs/`の`Demo`・`STAGE`を使う）
5. `client/src/lib/searchIndex.ts` に検索語を追加
6. `client/src/data/announcements.ts` の先頭にお知らせを追加（1ページ1件）
7. `e2e/a11y.spec.ts` に代表ページを1件追加

## 書き方の決まり
- デモは素のThree.js（プレビューのthree@0.160.1 UMD）で書く。addons（`Water`・`Sky`・`OrbitControls`）は読み込めないので使わず、最後のページで自分のプロジェクトでの読み込み方を示す
- 波の式は1か所（`snippets.ts`のGLSL片）に置き、4ページで同じものを使う。ページごとに式が変わらないようにする
- 1ページで新しく出す概念は3〜4個まで。各概念に「試す」操作（スライダーか切り替え）を付ける
- 「仕様ではX、実測ではY」を先に示す箇所: 尖り具合の合計が1を超えると波が裏返る／`ShaderMaterial`の出力には色空間の変換が自動でかからない／fpsは端末と解像度で変わる
- 物理的に正確な海ではなく、見た目の近似であることを明記する。波長と速さの関係（深い水の分散関係）だけは物理の式を使い、その旨を書く
- 日本語と英数字の間に半角スペースを入れない

## エッジケース
- WebGLが使えない環境 → プレビューは既存の仕組みでエラーを表示する。本文は読める
- 尖り具合を上げすぎる → 波が裏返って見えることを、デモの上限内で再現できるようにし、本文で理由を説明する
- OSで「視差効果を減らす」を設定している読者 → 最後のページのデモは、その設定を読んで波を止めた状態から始める。切り替えで動かせる
- 分割数が少ない → 波が折れて見える。分割数のスライダーで確かめられる

## 出力
- 正常系: 新セクションが目次に出て、4ページが3テーマで描画され、前後のページへ移動できる
- 異常系: プレビューが失敗してもページ本文と静的なコードは読める

## 完了条件
- [ ] `pnpm check` が緑
- [ ] `pnpm test`（navigationの件数、link-integrity、editor-validationを含む）が緑
- [ ] `pnpm build` が成功
- [ ] 各デモが実ブラウザでエラーなく描画され、シェーダーのコンパイルエラーが出ない（Playwrightで全ページを開き、切り替えの各状態で確認）
- [ ] 新ページでaxeのcritical / seriousが0
- [ ] `pnpm check:prose` が新しい行で通る
