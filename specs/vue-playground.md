# specs/vue-playground.md

## 概要
Vue / Nuxtマニュアルの各ページに、`.vue`を書き換えると結果が変わる枠と、空欄を埋めて動きで確かめる問題を置く。Nuxtのうちサーバーやビルドが関わる内容は、ブラウザの中の模擬で体験できるようにする。
読むだけだったページを、「何をすると、何が起きるか」を自分の操作で確かめられるページに変えるのが目的。対象は、フロントエンド・デザイン・マーケティングの仕事をしている初学者。

## 入力

### VuePlayground（`client/src/features/vue/VuePlayground.tsx`）
- sample: `VueSample`（必須）
  - files: はじめのファイル。`main.ts`があればそこから、無ければ`App.vue`（Nuxtの模擬では`app.vue`）から動かす
  - missions: 2〜4個。`done`（達成の判定）と`solve`（書いてあるとおりに解く手順。テストが使う）を必ず持つ
  - nuxt: trueなら、足りないimportを補い、`useFetch`・`$fetch`・`server/api/`の模擬を読み込む
  - note: 本物との違いを1文で書く

### VueChallenge（`client/src/features/vue/VueChallenge.tsx`）
- exercise: `VueExercise`（必須）
  - files: 空欄`___`のあるファイル。空欄は4個までを目安にし、hintsは空欄に対応させる
  - answer: 空欄のあるファイルごとの解答
  - checks: 描画した画面を押す・打つ・見る手順。空欄の文字ではなく、動かした結果で判定する

### Nuxtの図（`client/src/features/vue/nuxt/`）
- 状態の計算は純関数（`pages-router.ts`・`rendering.ts`・`middleware.ts`・`runtime-config.ts`）に分け、画面は`〜Lab.tsx`に置く

## 処理フロー
1. 枠が画面に近づいたら、変換プログラム（`@vue/compiler-sfc`）を`/vendor/`からscriptタグで読む。1ページで1回だけ
2. 入力が0.4秒止まったら、親ページで変換する（`core/compile.ts`）。`<script setup>`・`<template>`・`<style scoped>`・`<style module>`・CSSの`v-bind()`・TypeScriptの型注釈を扱う
3. 変換したファイルをiframeの`srcdoc`に埋め込む（`core/preview-html.ts`）。Vue Router・Piniaは、使うコードのときだけ読み込む
4. 枠の中の`core/preview-runtime.js`がアプリを立ち上げ、描いた結果・コンソール・注意・エラー・いまのURLを`postMessage`で返す
5. 新しい枠が動いたと分かってから、前の枠と入れ替える
6. 答え合わせは、項目ごとに新しくアプリを立ち上げ、見えない枠の中で手順を実行する

## 配るファイル
- `scripts/build-vue-vendor.mjs`（`pnpm build:vue`）が、npmの配布物を縮めて`client/public/vendor/`に書き出す。ライセンスの表記を残し、ファイル名に中身のハッシュを入れる。名前とバージョンの正本は`core/vendor.json`
- 変換プログラムはViteのバンドルに入れない。ほかのページの読み込み量を増やさないため

## エッジケース
- 書きかけで変換に失敗した → 前に動いた結果を残し、その旨と、行番号・日本語の説明・元の英語を出す
- 動かしている途中のエラー → 変換後の行番号を元の`.vue`の行へ戻して示す
- 空欄が残っている → 動かさず、書き換えを促す。残りの行に印を付け、行の番号を並べる（`specs/coding-challenge.md`）。「はじめに戻す」で空欄に戻ったときも、前の結果は残さない。答え合わせのボタンは押せないことを`aria-disabled`で伝える
- 答え合わせで合わなかった → 理由は、同じものを1つにまとめ、はじめの1つだけを出して残りを畳む。画面が大きく伸びないようにするため。止まった理由は、場所と日本語の説明で出す
- 正解したあとに、もう一度答え合わせを押した → 正解の数は、ページを開いてから1問につき1つだけ増やす
- 押した結果、もう押せなくなるボタン（最後のヒント・コードを戻す・前のページへ戻るなど）→ `disabled`にせず`aria-disabled`にして、フォーカスの場所を保つ
- Vueの注意（行番号が付いてこない）→ 出てくる名前を手がかりに、書いたコードの行を探して添える（`lineOfName`）
- 変換プログラムを読み込めない → 読み直しのボタンを出す
- 使えないパッケージや、無いファイルをimportした → 使えるものの名前を添えて知らせる
- フォームの送信 → `@submit.prevent`は動く。実際の送信は`form-action 'none'`で塞ぐ
- 部品の中で`localStorage`を使い、ブラウザが遮断している → `STORAGE_FALLBACK_SCRIPT`がメモリ上のものに差し替える
- 終わらない繰り返し（`while (true)`など）を書いた → 枠と親ページは同じオリジンで動くので、ページごと止まる。ほかのプレビューと同じ制約
- Tabキー → 字下げに使う。範囲を選んでいるときは、かかっている行をすべて動かす。Escの後のTabで次の操作へ移る（`CodingChallenge`の編集欄と同じ。計算は`lib/indent.ts`）
- 長い行の空欄 → 開いたときと、その行へ動いたときに、空欄が見える所まで横にも動かす

## 出力
- 正常系: 画面・HTML・コンソールの3つの見方を切り替えられる。ルーターを使うアプリでは、URLと戻る・進むを出す
- 異常系: 結果の下の欄（`role="status"`）に、場所・説明・元のメッセージを出す
- Markdownの書き出し: `client/src/export/stubs/features/vue/`が、はじめのコード・ミッション・ヒント・解答を文章とコードで残す。Nuxtの図は題だけを残す

## 模擬の範囲
- 型は調べない。注釈を取り除いて動かす
- Vue Routerは、履歴をメモリに置く。`createWebHistory()`と書いても、同じ動きになる
- Nuxtは動かさない。自動importは教材で使う名前だけ、`useFetch`は待ち時間0.7秒の模擬（失敗したときと`clear`のあとは`default`の値に戻る。`immediate: false`なら、1度取るまで自動では取り直さない）、`server/api/`のファイルは枠の中で呼ぶ
- 模擬を使う部品は、題を「模擬: 」で始め、本物との違いを部品の下に書く

## 完了条件（検証可能な形で）
- [ ] `pnpm test client/src/features/vue`が緑（全部の見本が動き、全ミッションが手順どおりに達成でき、全問題が解答で合う）
- [ ] `client/public/vendor/`のファイル名のハッシュが、中身と合っている
- [ ] メインのエントリ（`assets/index-*.js`）に変換プログラムが入っていない
- [ ] 360px幅で横にはみ出さず、キーボードだけで編集・確認・答え合わせができる
- [ ] `pnpm check:content-export`が緑
