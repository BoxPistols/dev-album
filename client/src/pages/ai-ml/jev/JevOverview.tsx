import { Link } from "wouter";
import { Scale, GitCompare, ListChecks, HelpCircle } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";

/**
 * Jevとは — System Oneモデル入門
 * STEP 12: Jevセクション
 * - Jev / System Oneモデルの位置づけ
 * - 「文章を生成しない」の意味（入出力の形）
 * - LLMとの違いと、向いている仕事の見分け方
 * - このセクションの進み方
 */

export default function JevOverview() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <span className="step-badge">STEP 12</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          Jevとは — System Oneモデル入門
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          JevはTypeSafe AI
          が公開した、文章を一切生成しないモデルです。入力された状況（state）に対する
          「はい /
          いいえ」「どれか」「何段階目か」という型付きの質問に、確率値で答えます。
          このページでは、LLM
          と何が違うのか、どんな仕事に向いているのかを、実際の入出力の形から確かめます。
        </p>

        <WhyNowBox tags={["Jev", "System One", "確率", "分類", "ルーティング"]}>
          <p>
            LLM
            をアプリに組み込むと、「文章を書いてほしい」場面と「判断だけしてほしい」場面が混ざります。
            後者は、スパムかどうか、どの担当に回すか、どれくらい急ぎか、といった分類・採点・振り分けです。
          </p>
          <p>
            判断だけの場面でLLM
            に文章を書かせると、出力をパースする層と、形式が崩れたときの例外処理が要ります。
            Jevはこの場面専用に作られていて、答えの型が最初から決まっています。
            LLMの講座（STEP
            10–11）を終えた今なら、両者の役割分担を設計に落とせます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          {/* Jevとは */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Scale className="text-primary" size={28} />
              JevとSystem Oneモデル
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              TypeSafe AIはJevを「System One
              モデル」という新しい分類の最初のモデルとして公開しました。 公式
              SDKに同梱されたスキーマでは、モデルの説明例が「General-purpose
              system one model.」、 リリース日の例が2026-09-15
              になっています。名前はモデルIDにも使われていて、SDK
              の既定モデルは
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                jev-latest
              </code>{" "}
              です。
            </p>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              「System
              One」は心理学で言う、速く自動的に働く判断のことです。公式ドキュメントは名前の由来を
              Daniel Kahnemanの著書に置き、「System 1 thinking is fast and
              intuitive. System 2 is slower and more deliberate. Here, the
              emphasis is on fast, focused judgments.」と説明しています。
              本教材では比喩に深入りせず、APIの入出力の形で理解を固めます。
            </p>

            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-xl font-bold text-foreground mb-4">
                入力と出力の形
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-border bg-muted p-4">
                  <p className="text-sm font-semibold text-foreground mb-2">
                    入力（リクエスト）
                  </p>
                  <ul className="text-sm text-muted-foreground space-y-1.5">
                    <li>
                      <span className="font-mono text-foreground">state</span>:
                      判断の対象。テキスト、JSONオブジェクト、配列のいずれか
                    </li>
                    <li>
                      <span className="font-mono text-foreground">
                        questions
                      </span>
                      : 名前付きの質問の集まり。型はnoul / choice / scoreの3
                      つ
                    </li>
                    <li>
                      <span className="font-mono text-foreground">model</span>:
                      モデル名。省略時はSDKが{" "}
                      <span className="font-mono">jev-latest</span> を補う
                    </li>
                  </ul>
                </div>
                <div className="rounded-lg border border-border bg-muted p-4">
                  <p className="text-sm font-semibold text-foreground mb-2">
                    出力（レスポンス）
                  </p>
                  <ul className="text-sm text-muted-foreground space-y-1.5">
                    <li>
                      <span className="font-mono text-foreground">answers</span>
                      : 質問名ごとの答え。型は質問の型と一致する
                    </li>
                    <li>
                      答えの中身は確率（0〜1）、選ばれたラベル、期待値スコアなどの数値
                    </li>
                    <li>
                      <span className="font-mono text-foreground">usage</span>:
                      入力・出力トークン数
                    </li>
                  </ul>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
                出力側に「自由記述のテキスト」を入れる場所がありません。これが「文章を生成しない」の具体的な意味です。
                答えは常に、こちらが用意した型と選択肢の範囲に収まります。
              </p>
            </div>
          </section>

          {/* 最小の例 */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              最小の例で形を見る
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              公式JavaScript SDKのREADME
              にある例をそのまま示します。サポートチケットの本文をstate
              に入れ、 「このチケットは何についてか」を3
              択で聞いています。動かし方は次のページで扱うので、ここでは形だけ追ってください。
            </p>
            <CodeBlock
              language="ts"
              title="公式READMEの例（@typesafe-ai/sdk）"
              code={`import { choice, TypeSafeClient } from "@typesafe-ai/sdk";

const client = new TypeSafeClient();
const response = await client.systemOne({
  state: { document: "I was charged twice. Please fix this ASAP." },
  questions: {
    category: choice("What is this ticket about?", {
      billing: null,
      technical: null,
      other: null,
    }),
  },
});

console.log(response.answers.category.choice);`}
            />
            <p className="text-muted-foreground mt-3 mb-6 leading-relaxed">
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                answers.category
              </code>{" "}
              には、選ばれたラベル
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                choice
              </code>{" "}
              のほかに、答えの分布から計算される
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                confidence
              </code>{" "}
              と、ラベルごとの確率
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                probabilities
              </code>{" "}
              が入ります。 SDKの型定義では、質問の選択肢キーがそのまま{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                probabilities
              </code>{" "}
              のキーの型になります。 選択肢に無いラベルが返る余地は、型の上でも
              APIの上でもありません。
            </p>
            <CodeBlock
              language="json"
              title="choiceの答えの形（公式Quick startの応答例から、departmentの部分）"
              code={`{
  "type": "choice",
  "choice": "billing",
  "probabilities": { "billing": 0.84, "technical": 0.159, "sales": 0.001 },
  "confidence": 0.596
}`}
            />
            <p className="text-muted-foreground mt-3 leading-relaxed">
              この数値は公式ドキュメントのQuick
              startに載っている応答例（2026-09-20時点）のもので、上のREADMEの例とは別の質問（担当チームをbilling
              / technical / salesから選ぶ）への答えです。confidenceは選ばれたラベルの確率（0.84）とは別の値（0.596）になっています。
              公式ドキュメントはconfidenceを、確率分布から計算される統計量と説明しています。読み方はSTEP
              15で扱います。
            </p>
          </section>

          {/* LLMとの違い */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <GitCompare className="text-primary" size={28} />
              LLMとの違い
            </h2>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted">
                    <th className="text-left py-3 px-4 font-bold text-foreground">
                      観点
                    </th>
                    <th className="text-left py-3 px-4 font-bold text-foreground">
                      LLM（Claudeなど）
                    </th>
                    <th className="text-left py-3 px-4 font-bold text-foreground">
                      Jev
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-medium text-foreground">
                      出力
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      自由記述のテキスト。JSONを頼んでも形式はテキスト経由
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      型付きの答え（確率・ラベル・スコア）のみ。テキスト出力の枠が無い
                    </td>
                  </tr>
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-medium text-foreground">
                      答えの範囲
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      プロンプトだけで制約すると外れることがある。スキーマ付きの構造化出力を使えば形式はそろう
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      質問で渡した選択肢・段階の中に必ず収まる
                    </td>
                  </tr>
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-medium text-foreground">
                      確信度
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      「自信は80%
                      です」と書かせても、それは文章であり数値保証ではない
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      確率とconfidenceが数値で返る。しきい値で分岐できる
                    </td>
                  </tr>
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-medium text-foreground">
                      複数の質問
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      1つのプロンプトにまとめるか、複数回呼ぶ
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      1
                      リクエストに名前付きの質問を複数入れ、まとめて答えを受け取る
                    </td>
                  </tr>
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-medium text-foreground">
                      向く仕事
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      要約・生成・対話・コード生成・説明
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      分類・採点・振り分け・可否判定・順位付けの材料
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <InfoBox type="info" title="速さと料金について">
              TypeSafe AIはJevを、LLM
              より速く安く判断を返すモデルとして位置づけています。具体的な応答時間と料金は
              提供側の改定で変わるため、本教材には固定しません。単価は公式ドキュメントのModelsページ（https://docs.typesafe.ai/models）で現在の値を確認してください。
              公式SDKに同梱されたスキーマには、出力トークンが「currently free
              of charge」と記されています（執筆時点）。
            </InfoBox>
          </section>

          {/* 向いている仕事の見分け方 */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <ListChecks className="text-primary" size={28} />
              向いている仕事の見分け方
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              次の3つがそろう仕事はJevの型にはまります。逆に1
              つでも欠けるなら、LLMか従来のルールの方が素直です。
            </p>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm font-bold text-primary mb-2">
                  1. 答えの候補が先に分かる
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  「請求 / 技術 / その他」「急ぎか否か」「0〜2の3
                  段階」のように、選択肢を先に列挙できる。
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm font-bold text-primary mb-2">
                  2. 同じ判断を何度も繰り返す
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  チケット、レビュー、ログ、投稿など、同じ形の入力が大量に流れてくる。
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm font-bold text-primary mb-2">
                  3. 確率で行動を変えられる
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  確信が高ければ自動処理、低ければ人に回す、という分岐が業務として成り立つ。
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <InfoBox type="info" title="形は保証されるが、正しさは別に確かめる">
                公式サイトのFAQは「Jev guarantees the shape of its answers, not
                that every decision is
                correct」と書いています。選択肢の外の答えは返りませんが、選択肢の中で違うものを選ぶことはあります。
                FAQは続けて、確率とconfidenceを使って、自動で処理するか人の確認に回すかのしきい値を決めるよう案内しています。
              </InfoBox>
              <InfoBox type="info" title="日本語で使うときは自分のデータで確かめる">
                この講座の例文とサンプルアプリの入力は日本語です。公式のModelsページ（2026-11-07時点）に言語ごとの精度の記述はありません。
                Model changelogはJev 1.14の変更に多言語対応の改善を挙げていますが、日本語の精度は示していません。
                日本語の業務に組み込むときは、先に自分のデータで正解付きの小さな評価セットを作り、判定の一致率とconfidenceの分布を見てからしきい値を決めます。評価の手順はSTEP
                23で扱います。
              </InfoBox>
            </div>
            <div className="rounded-xl border border-border bg-card p-6 mt-6">
              <h3 className="text-lg font-bold text-foreground mb-3">
                例: Webサービスの中でJevが担える判断
              </h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold mt-0.5">-</span>
                  <span>問い合わせフォームの内容を担当チームへ振り分ける</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold mt-0.5">-</span>
                  <span>
                    投稿がガイドライン違反かどうかを一次判定し、疑わしいものだけ人が見る
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold mt-0.5">-</span>
                  <span>
                    LLM
                    が書いた回答を、公開前に「根拠と矛盾していないか」で採点する
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold mt-0.5">-</span>
                  <span>
                    ユーザーの操作ログから「今このヘルプを出すべきか」を判定する
                  </span>
                </li>
              </ul>
            </div>
          </section>

          {/* セクションの進み方 */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <HelpCircle className="text-primary" size={28} />
              このセクションの進み方
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              ゴールは、STEP 18で作るNext.jsのプロジェクト「jev-apps」1つの中に、Jevを呼ぶ5本のアプリ（/triage・/chart・/dashboard・/design・/flight）をそろえ、ブラウザで動かすことです。
              STEP 25で、そのプロジェクトを公開し、修了チェックで仕上がりを確かめます。
            </p>
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="space-y-3">
                {[
                  {
                    step: "12",
                    label: "Jevとは — System One",
                    desc: "文章を生成しないモデルの位置づけと、LLMとの使い分け（このページ）",
                  },
                  {
                    step: "13",
                    label: "アカウント登録とAPIキー",
                    desc: "アカウントを作り、APIキーを発行して安全に保管する。以降のSTEPはこのキーを使う",
                  },
                  {
                    step: "14",
                    label: "Jevの開発環境構築",
                    desc: "Node.js / Pythonの公式SDKを入れ、最初の呼び出しを通す",
                  },
                  {
                    step: "15",
                    label: "3つの質問型と確率",
                    desc: "noul / choice / scoreの応答の形と、confidenceの意味",
                  },
                  {
                    step: "16",
                    label: "stateと質問の設計",
                    desc: "何をstateに入れるか、質問の分け方、エラーとリトライ",
                  },
                  {
                    step: "17",
                    label: "アプリのアイデア20",
                    desc: "Jevで何が作れるかを一覧で見て、講座で作る5本の位置づけをつかむ",
                  },
                  {
                    step: "18",
                    label: "1. 問い合わせの選別",
                    desc: "jev-appsを作成し、担当チームと緊急度を判定して、confidenceで自動処理（auto）と人の確認（review）に分ける",
                  },
                  {
                    step: "19",
                    label: "2. 図の自動選択",
                    desc: "手元のデータから、折れ線・棒・散布・積み上げ帯のどれで見せるかを選び、図を切り替える。決めきれないときは利用者に尋ねる",
                  },
                  {
                    step: "20",
                    label: "3. 画面の自動強調",
                    desc: "20個の指標を1リクエストでまとめて採点し、いま見るべきものを前に出す。判定できないときは元の並びのまま表示する",
                  },
                  {
                    step: "21",
                    label: "4. デザイン案の探索",
                    desc: "コードが作ったボタンの案を観点ごとに採点し、重みを掛けて順位を決める。決められないときは「決められない」と返す",
                  },
                  {
                    step: "22",
                    label: "5. フライトの自動操縦",
                    desc: "飛行中に判断を繰り返して機体を操縦する。判定できないときは直前の操作を保つ",
                  },
                  {
                    step: "23",
                    label: "応用: 信頼度ゲート",
                    desc: "confidenceの帯で人・LLMに回す設計、LLMとの組み合わせ、評価",
                  },
                  {
                    step: "24",
                    label: "既存アプリへの導入",
                    desc: "動いているアプリに後から足す前に、入れる価値があるかを測ってから組み込む",
                  },
                  {
                    step: "25",
                    label: "公開と修了チェック",
                    desc: "jev-appsを公開し、5本のアプリがそろったかをチェックリストで確かめる",
                  },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-16 text-xs font-bold text-primary mt-0.5">
                      STEP {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <InfoBox type="info" title="前提として用意するもの">
              <ul className="space-y-1">
                <li>- Node.js 22以上（SDK @typesafe-ai/sdk 0.7.0が求めるバージョン）</li>
                <li>- STEP 13で発行するJevのAPIキー</li>
                <li>
                  - Next.jsのApp RouterとRoute Handlerの基本。STEP 18〜22はapp/api/&lt;アプリ名&gt;/route.ts
                  にサーバー側の処理を書きます。初めての場合は{" "}
                  <Link href="/react/nextjs-basics/project-setup" className="text-primary underline">
                    Next.jsプロジェクト作成
                  </Link>
                  と{" "}
                  <Link href="/react/nextjs-practice/route-handlers" className="text-primary underline">
                    Route Handlers
                  </Link>
                  を先に読むと進めやすくなります
                </li>
              </ul>
            </InfoBox>
            <InfoBox type="warning" title="一次情報の扱いについて">
              本セクションのAPIの記述は、TypeSafe AIが公開している公式
              SDK（npmの @typesafe-ai/sdk、PyPIのtypesafe-sdk）に
              同梱された型定義と、APIのOpenAPI
              定義から生成されたスキーマを読んで書いています。
              各ページ末尾の出典欄に、手元で同じものを取り出す再現コマンドを載せています。
              公式ドキュメント（docs.typesafe.ai）の記述が更新されて食い違う場合は、公式を正としてください。
            </InfoBox>
          </section>

          {/* Quiz */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              理解度チェック
            </h2>
            <Quiz
              question="Jevの応答に含まれないものはどれ？"
              options={[
                { label: "選ばれたラベルとconfidence" },
                { label: "選択肢ごとの確率" },
                {
                  label: "判断理由を説明する自由記述のテキスト",
                  correct: true,
                },
                { label: "入力・出力トークン数" },
              ]}
              explanation="Jevの応答は、質問の型に対応する数値（確率・ラベル・スコア）とusageで構成されます。自由記述のテキストを返す枠はAPIの応答にありません。理由の説明が必要ならLLMの役割です。"
            />
            <Quiz
              question="Jevに向いている仕事の条件として適切でないものは？"
              options={[
                { label: "答えの候補を先に列挙できる" },
                { label: "同じ形の判断を繰り返す" },
                { label: "確率に応じて処理を分岐できる" },
                {
                  label: "長い文章を新しく書き起こす必要がある",
                  correct: true,
                },
              ]}
              explanation="文章の生成はJevの対象外です。候補が決まっていて、繰り返し発生し、確率で行動を変えられる判断がJevの守備範囲です。"
            />
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "TypeSafe AI Docs",
                  url: "https://docs.typesafe.ai/introduction",
                  description:
                    "公式ドキュメント。概念（System One）と質問型（primitives）の解説。",
                },
                {
                  title: "TypeSafe AI Docs — Quick start",
                  url: "https://docs.typesafe.ai/introduction/quickstart",
                  description: "応答例の出どころ。choice / score / noulの応答の形。",
                },
                {
                  title: "TypeSafe AI Docs — Models",
                  url: "https://docs.typesafe.ai/models",
                  description:
                    "単価、エイリアス、対応言語（Language support）の記述。",
                },
                {
                  title: "TypeSafe AI",
                  url: "https://typesafe.ai/",
                  description: "公式サイト。FAQに答えの形と正しさについての説明がある。",
                },
                {
                  title: "@typesafe-ai/sdk（npm）",
                  url: "https://www.npmjs.com/package/@typesafe-ai/sdk",
                  description:
                    "公式JavaScript / TypeScript SDK。READMEに最小の例がある。",
                },
                {
                  title: "typesafe-sdk（PyPI）",
                  url: "https://pypi.org/project/typesafe-sdk/",
                  description: "公式Python SDK。",
                },
              ]}
            />
            <PageSources path="/ai-ml/jev/jev-overview" />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
