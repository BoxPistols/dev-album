# specs/security-manual.md

## 概要
Webアプリケーションのセキュリティを、守る側（ホワイトハット）の視点で基礎から運用まで扱うマニュアル（`security`）を新設する。
対象は初学者から中級者。攻撃の名前と、それによって「サーバーの中で何が起きるか」を結び付けて体感し、自分でコードを直してテストで止まったことを確かめる。

## 要件定義

### 目的と成功の状態
- 各攻撃について、入力した値がサーバーの中でどの解釈器（データベース・シェル・ブラウザ・ファイルシステム）にどう読まれたかを、自分の操作の結果として観察できる
- 脆弱なコードを自分で直し、攻撃のテストが止まり、正規の利用のテストが壊れていないことを機械で確かめられる
- 5W1H・事例・一次情報の出典で、攻撃と対策を説明できる

### 対象読者
- フロントエンド・バックエンドの開発者、Webデザイナー、情報系の学生
- HTTPのリクエストとレスポンス、HTMLフォーム、JavaScriptの関数が読める程度

### 方針（攻撃の扱い）
- 攻撃は教材が示す入力例を学習者が入力・選択し、結果を観察する形にとどめる。ボタン1つで攻撃が完結する形にしない
- 実在の攻撃用スクリプトを生成・実行しない。目印は `alert(1)` 程度の無害なものにする
- 通信はページ内の模擬環境で完結させ、ドメインは `.example` だけを使う。秘密の値・個人情報はすべて架空
- 各ページに「この演習の範囲」と、法的な注意（法律と倫理のページ）への導線を置く

### 機能要件
- F1: 演習の模擬環境（`client/src/features/security/engine/`）はWeb Workerで動く。ミニSQLエンジン（入力の汚染追跡つき）、仮想のファイルシステムとシェル、SHA-256/HMAC、JWT、Express風のサーバー、SameSiteの判定を含むCookie、CORS、Fetch Metadata、SSRF用の内部ネットワーク、攻撃者の受信ログ、CSPの評価を持つ
- F2: 演習（`labs/`）は「舞台のサイト」「脆弱なコード」「模範解答」「ミッション」「テスト（attack / legit）」「入力例」を1ファイルで持つ。`labs.test.ts` が全演習について「脆弱なコードで攻撃のテストが落ちる」「模範解答で全テストが通る」「正規のテストは脆弱なコードでも通る（`failsWhenVulnerable` を除く）」を検証する
- F3: 画面（`SecurityLab`）は、左に模擬ブラウザと被害者の行動、右に「サーバーの中／通信／攻撃者の受信／Cookie」、下にミッションとコードのエディタを置く。幅の広い画面では左右に並べ、狭い画面では縦に積む
- F4: 模擬ブラウザの枠（iframe）は `sandbox=""` で表示のみとし、スクリプトは実行しない。スクリプトとして実行される位置に入った要素は、赤い枠と注記（アイコンとテキスト）で示す
  - 枠の中の移動は、ブラウザの履歴に入れない。`sandbox=""`のiframeは`srcdoc`を書き換えるたびに履歴が増えるので、中身が変わったら新しいiframeを作り、読み込めて描かれるまで2コマ待ってから前のiframeと入れ替える（`PageFrame`）。フォーカスが枠にあったときは、入れ替えたiframeへ移す
  - 枠の中のリンクは押しても動かない形にし、枠の下にボタンで並べる。応答の`iframe`・`meta[http-equiv]`・`template`と、`href`を動かすsvgの`set`・`animate`は、枠に入れる前に取り除く（`pageView.ts`）
  - ヘッダーの「ログイン」のリンクは、ログインの画面がある演習にだけ出す。どのリンクを押しても404にならないことを`labs.test.ts`が検証する
- F5: 入力欄はEnterだけでは送信せず、Ctrl / ⌘ + Enterで送信する（IMEの変換確定と区別するため）。そのことを画面に書く
- F6: ミッションの手がかりは1つずつ開く。模範解答は学習者が開くまで表示しない
- F7: 書き換えたコードと達成状況は `localStorage` の `security-lab:<演習のid>` に保存する
- F8: 各ページの出典は `client/src/data/sources-security.ts` に原文の引用つきで置き、`pnpm check:sources` で照合する。ページの末尾に、前後ナビ（`PageNavigation`）が`PageSources`で表示する。リンクつきの出典が3件を超えるページでは、件数だけを見せて既定で閉じる（本文の読みを妨げない）
- F9: 演習の先頭に、手順（入力例を送る→サーバーの中を見る→コードを直す→テストを実行）と「インストール不要」を図で示す
- F10: 本文のコードは `ExampleCode` で、上に種類（読むためのコード例／自分のプロジェクトで使う例）を示し、演習のエディタと見分けられるようにする
- F11: 攻撃の流れは `AttackFlow` で「攻撃が通るとき」「直したあと」の2段の図にし、成立する段階と止まる段階を印（アイコンと文字）で示す

### 非機能要件
- 演習のコードの実行は1回4秒、テストは20秒で打ち切る
- 色だけで情報を伝えない（危険・安全・内部・外部は、アイコンとテキストを併記）
- 文字の大きさは12px以上
- ブランド色は `theme-contrast.test.ts` でAA 4.5:1を満たす

## 詳細定義

### ページ構成（stepは1から連番）

| section | ページ | path | 演習 |
|---|---|---|---|
| sec-intro | このマニュアルについて | `/security` | — |
| | 概論: 脆弱性はどこで生まれるか | `/security/intro/overview` | — |
| | 法律と倫理 | `/security/intro/law-ethics` | — |
| sec-basics | HTTPとCookieとセッション | `/security/basics/http-session` | Cookieの属性の観察 |
| | オリジンとサイト | `/security/basics/origin-site` | SameSiteの判定表 |
| sec-injection | SQLインジェクション | `/security/injection/sql-injection` | `sql-login` / `sql-union` |
| | クロスサイトスクリプティング | `/security/injection/xss` | `xss-stored` / `xss-reflected` |
| | OSコマンドインジェクション | `/security/injection/os-command` | `os-command` |
| sec-access | 認可の欠落（IDOR） | `/security/access/idor` | `idor` |
| | パストラバーサル | `/security/access/path-traversal` | `path-traversal` |
| | CSRF | `/security/access/csrf` | `csrf` |
| | SSRF | `/security/access/ssrf` | `ssrf` |
| sec-auth | セッション管理とセッション固定 | `/security/auth/session` | `session-fixation` |
| | JWTの検証 | `/security/auth/jwt` | `jwt` |
| | パスワードの保存 | `/security/auth/passwords` | ハッシュ方式の比較 |
| sec-ops | ソフトウェアサプライチェーン | `/security/ops/supply-chain` | 行ごとのレビュー |
| | AIとプロンプトインジェクション | `/security/ops/ai-agents` | 行ごとのレビュー |
| | ログと例外処理 | `/security/ops/logging-errors` | 行ごとのレビュー |
| | 設計から運用まで | `/security/ops/lifecycle` | — |

### 演習ページの構成
1. PageHeader（step・題名・導入）とWhyNowBox（OWASP Top 10:2025の分類・CWE）
2. 何が起きるのか（`AttackFlow` の図、脆弱なコードと、入力がどう解釈されるか）
3. 5W1H（`FiveW1H`。アイコンつきのカード）
4. この演習の範囲
5. 演習（`SecurityLab`）
6. 素朴な対策が漏れる理由と、防御の要点（`DefenseList`）
7. Quiz（出典は`PageNavigation`が出す）

### エッジケース
- 学習者のコードに構文エラーがある: 演習の画面にエラーを出す
- 学習者のコードが止まらない: 4秒で打ち切り、打ち切ったことを表示する
- 素朴な対策（拒否リスト、1回だけの置換、入力時のエスケープ、403と404の使い分け等）: 各演習のテストに、それを落とす入力を最低1つ入れる
- 正規の利用を壊す修正（`/` を全面禁止する、ヘッダーが無いだけで断る等）: legitのテストで落とす
- JWTの入力例は準備で発行されるトークンを写した固定値。`labs.test.ts` が実際のCookieと一致することを確かめる

### 出力
- 19ページ、演習11本、出典はページごとに `usedBy` で割り当てる
