# specs/api-console.md

## 概要
API設計マニュアル（`api`）の各ページに、ページの中で完結する操作部品を置く。リクエストを自分で書き換えて送り、生のレスポンスとサーバー側のデータの変化を見て、本文の説明を確かめられるようにする。
対象は、フロントエンド・デザイン・マーケの仕事をする大人の初学者。外部には通信しない。

## 部品と置き場所

| 部品 | 置くページ | すること |
|---|---|---|
| `ApiConsole` | `basics/http`・`basics/rest`・`basics/resources`・`rest-design/*`の7ページ・`build/auth`・`build/rate-limiting`・`build/validation`・`build/versioning`・`build/webhooks`・`quality/debugging-tools` | リクエストを編集して送り、結果を見比べる |
| `BrowserCacheLab` | `rest-design/caching` | `Cache-Control`の値ごとに、ブラウザが控えを使う場面を見る |
| `DocumentLab` | `openapi/document-structure` | 誤りのあるYAMLを直し、指摘を0件にする |
| `SchemaLab` | `openapi/schema-components` | スキーマとデータを突き合わせる |
| `OpenApiTryout` | `openapi/swagger-ui` | 小さなOpenAPI文書から作った画面で、操作を実行する |
| `FetchStates` | `practice/react` | 返事を届ける順番と中身を決め、待機・成功・失敗・空の表示を切り替える |

- 最初の部品は、冒頭の説明（WhyNowBox）のすぐ後に置く。幅360pxでも2画面以内に始まる
- 各部品に、ミッションを2〜4個付ける。順番は強制せず、達成すると印が付く

## 入力
- `lab: Lab<S>`（必須）: `ApiConsole`の設定。`client/src/features/api/labs/`に1ページ1ファイルで置く
  - `initial`: サーバーの最初の状態。`now`（秒）を必ず持ち、時刻はここから作る（本物の時計を読まない）
  - `handle(request, state) → { response, state, note }`: 模擬サーバー。純関数
  - `tables(state)`: 画面に出すサーバー側のデータ
  - `examples`: ボタンで読み込むリクエスト。`missions`: 達成の判定は送った記録だけから行う
  - `tools`: 時間を進める・ETagを付けるなど、ページごとの操作（任意）

## 処理フロー
1. 編集欄（メソッド・パス・ヘッダー・本文）を読み取り、HTTPのメッセージの形にする（`engine/http.ts`）。読めないときは送らず、どこが読めないかを伝える
2. `handle`に渡し、レスポンスと次の状態を受け取る。`engine/router.ts`が、パスの変数・404・405と`Allow`・`HEAD`・`OPTIONS`を共通で受け持つ
3. 状態行・ヘッダー・空行・本文に分けて出し、サーバーのデータは増えた行・変わった行・消えた行に印を付ける
4. 履歴に足す。履歴の1件を選ぶと、そのときの内容に戻って見られる。「前との違い」は、1つ前の送信と行ごとに比べる
5. ミッションの達成を`localStorage`の`api-lab:<labのid>`に残す

OpenAPIの部品は、YAMLの読み取り（`openapi/yaml.ts`）、文書の検査（`document.ts`）、データの検査（`schema.ts`）を通る。どれも純関数で、行番号つきの理由を返す。

## 省略していること
- YAMLは、入れ子・一覧・1行の`[ ]`と`{ }`・引用符・コメントだけを読む。アンカー・複数行の文字列は読まない
- 文書の検査はOpenAPI 3.1.0の決まりの一部だけを見る
- 認証のトークン・鍵・利用者は、すべて練習用の固定値。トークンの中身は検証しない
- レスポンスには`Date`や`Content-Length`など、説明に使わないヘッダーを出さない
- ページごとの省略は、部品の下に1文で書く（`Lab.omits`）

## エッジケース
- 全角のコロン・`/`で始まらないパス・ヘッダーの形の誤り → 送らず、何行目かを添えて伝える
- `GET`と`HEAD`に本文が書かれている → 本文は送らない。欄を閉じて理由を出す
- 返事だけが失われた場合（`idempotency`） → サーバーのデータは変わり、画面には「返事が届かなかった」と出す。「前との違い」でも、届かなかった返事の中身は見せない
- 書いている途中の壊れたYAML・JSON → 落とさず、最後に読めた画面を残したまま理由を出す。書きかけの行だけでは、ミッションの達成にしない
- 100段より深い入れ子 → 読むのをやめ、深すぎることを伝える
- 画面の中身のように入れ替わる表（`DataTable.replaced`） → 消えた行を残さず、いま並んでいるものだけを出す
- 道具（`tools`）が別のリクエストに替えた → 選んだ例の印も、そのリクエストに合わせる
- `localStorage`が使えない → 達成の印は残らないが、操作はできる

## 出力
- 正常系: レスポンス・データの表・履歴・差分。結果と、達成したミッションの名前は`aria-live`で短く読み上げる
- Markdownの書き出し: `client/src/export/stubs/features/api/ui/`で置き換え、ミッションと、用意した例をはじめの状態に送った生のやり取りを残す

## 完了条件（検証可能な形で）
- [ ] `labs/labs.test.ts`: 全ページの全ミッションが、はじめは達成しておらず、決めた手順で達成する。原因を当てる演習は、逆の順でも達成する
- [ ] `openapi/*.test.ts`: 検査の指摘と行番号、途中まで書いた文書で落ちないこと
- [ ] `engine/engine.test.ts`: JSONの読み取りが`JSON.parse`と同じ可否になる
- [ ] `e2e/api.spec.ts`: 幅360pxで横にはみ出さない、キーボードだけで送れる、外部へ通信しない、送っても部品の高さがほとんど変わらない
- [ ] `pnpm test:a11y`: 代表ページが3テーマで違反なし
- [ ] HTTPの挙動の根拠を`client/src/data/sources-api.ts`に置き、`pnpm check:sources`で一致する
