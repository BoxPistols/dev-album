# specs/threejs-dataviz.md — Three.js マニュアル / データ可視化編

## 概要
Three.js マニュアルに「データ可視化編」を新設する。題材は架空の漁港の海底地形と、測量船・漁船の計測データ。
格子データを 3D にする流れから、陰影・GLSL・水中の表現・操作・React との分担・性能の測り方までを、素の Three.js で順に組み立てる。
既存の基礎編（シーン・カメラ・ジオメトリ・マテリアル・ライト）を前提にし、同じ内容は繰り返さずリンクで参照する。
完成形の React アプリは演習用リポジトリ（dev-album-lab）に置き、各ページから対応する箇所へリンクする。

## 入力
- マニュアル: `threejs`、sectionId: `dataviz`（title「データ可視化編」）、既存の開発編の後ろに置く
- 追加ページ（step は既存末尾の直後から連番、パスは `/threejs/dataviz/<slug>`）
  1. `overview` 計測データを3Dで読む — 題材・全体像・各ページで作るもの
  2. `grid-terrain` 格子データから地形を作る — BufferGeometry、頂点と面、法線、高さの強調、欠損値
  3. `color-mapping` 値を色で表す — 頂点色、色の補間、色空間、凡例、等深線
  4. `shading` 陰影と影で起伏を読ませる — 法線と光、シャドウマップ、bias、影の範囲
  5. `glsl-basics` GLSL 入門 — ShaderMaterial、attribute / uniform / varying、頂点とフラグメント
  6. `underwater` 水面と水中の表現 — 波とフレネル、onBeforeCompile、深さによる減光、フォグ
  7. `particles` 粒子と光の筋 — Points、加算合成、透明物の描画順、動きを GPU で計算する
  8. `picking` クリックで読む — Raycaster、画面→3D→格子、断面図
  9. `react` React と Three.js の分担 — 作成と破棄、Strict Mode、UI の値を渡す、R3F との使い分け
  10. `performance` 測って軽くする — renderer.info、fps と処理時間、dispose、解像度の比較、CPU から GPU へ、コンテキストの消失、LOD の考え方
  11. `workflow` 業務の画面に組み込む — 新旧データの重ね合わせ、判定、モック API（422 / 409）、完成形への道筋

## 処理フロー
1. `client/src/lib/navigation.ts` に SectionInfo 1 件と PageInfo 11 件を追加
2. `client/src/lib/navigation.test.ts` の総ページ数と threejs のページ数を更新
3. `client/src/App.tsx` に lazy import と Route を 11 件追加
4. `client/src/pages/threejs/dataviz/*.tsx` を作る（既存ページの構造と部品に合わせる）
5. `client/src/lib/searchIndex.ts` に検索語を追加
6. `client/src/data/announcements.ts` の先頭にお知らせを追加（1 ページ 1 件）
7. Three.js マニュアルのトップにセクションが出ることを確かめる

## 書き方の決まり
- デモは素の Three.js（プレビューの three@0.160.1 UMD）で書く。UMD には OrbitControls が無いので、カメラの回転はコード内に短く書き、仕組みも説明する
- 1 ページで新しく出す概念は 3〜4 個まで。各概念に「試す」操作（スライダーかコードの書き換え）を付ける
- 「仕様では X、実測では Y になることがある」箇所を先に示す（fps、Strict Mode の二重実行、色空間、影のにじみ）
- 架空の題材であることを明記し、実在の企業名・製品名を出さない
- 日本語と英数字の間に半角スペースを入れない（新しく書く文章とコード内のコメント）

## エッジケース
- WebGL が使えない環境 → プレビューは既存の仕組みでエラーを表示する。本文は読める
- 重い表現（影・粒子） → 画質を下げる切り替えを同じデモ内に置き、負荷の差を数値で見せる
- R3F で書くべきか迷う読者 → `react` ページで判断の基準を示し、既存の R3F ページへつなぐ

## 出力
- 正常系: 新セクションが目次に出て、11 ページが 3 テーマで描画され、前後のページへ移動できる
- 異常系: プレビューが失敗してもページ本文と静的なコードは読める

## 完了条件
- [ ] `pnpm check` が緑
- [ ] `pnpm test`（navigation の件数、link-integrity、editor-validation を含む）が緑
- [ ] `pnpm build` が成功
- [ ] 新ページで axe の critical / serious が 0（3 テーマ）
- [ ] 各デモが実ブラウザでエラーなく描画される（Playwright で全ページを開いて確認）
- [ ] `pnpm check:prose` が新しい行で通る
