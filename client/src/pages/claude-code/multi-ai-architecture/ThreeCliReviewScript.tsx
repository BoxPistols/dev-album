import { Link } from "wouter";
import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import PageNavigation from "@/components/PageNavigation";
import Quiz from "@/components/Quiz";
import CodingChallenge from "@/components/CodingChallenge";
import ReferenceLinks from "@/components/ReferenceLinks";
import BookmarkButton from "@/components/BookmarkButton";
import StepIndicator from "@/components/StepIndicator";
import SectionBadge from "@/components/SectionBadge";
import VerifiedBox from "@/components/VerifiedBox";
import schemaSource from "@tutorials/multi-cli/findings.schema.json?raw";
import reviewSource from "@tutorials/multi-cli/review.sh?raw";
import mergeSource from "@tutorials/multi-cli/merge.mjs?raw";
import skillSource from "@tutorials/multi-cli/skill/SKILL.md?raw";

const files = [
  ["tools/multi-cli/findings.schema.json", "指摘の形。2つのCLIに同じ物を渡す"],
  ["tools/multi-cli/review.sh", "2つに同時に読ませ、後片付けまでする"],
  ["tools/multi-cli/merge.mjs", "近い行への指摘をまとめ、引用を確かめる"],
  [
    ".claude/skills/cross-review/SKILL.md",
    "Claude Codeから呼び、結果を裁く手順",
  ],
];

const reasons = [
  [
    "差分をファイルにして渡す",
    "agyは、-pで依頼文を渡すと標準入力を読みません。git diffの実行を任せる形にすると、許可されなかったときも終了コードが0になり、見ていない差分に「問題なし」と返るおそれがあります。拒否された操作は結果のdenied_actionsに載るので、スクリプトはそれも知らせます。",
  ],
  [
    "2つとも、使い捨ての作業ツリーで動かす",
    "読むだけの依頼でも、agyはファイルを書き換えられます。手元の作業フォルダと分けておけば、何が起きても消すだけで済みます。",
  ],
  [
    "codex exec reviewではなく、codex execを使う",
    "答えの形を決める--output-schemaが、reviewでは使えないためです。",
  ],
  [
    "finished_reasonを見る",
    "agyは、途中で切れた答えにこの項目を付けます。項目があれば、答えの形が合っていても使いません。",
  ],
  [
    "根拠のコードを1行、書き写させる",
    "書き写した行がファイルにも差分にも無ければ、【引用なし】と印が付きます。指摘の誤りを機械で疑える手がかりになります。",
  ],
];

const exits = [
  ["0", "2つとも読めた", "指摘を裁く"],
  ["3", "片方だけ読めた", "読めなかったCLIを報告に書いて、指摘を裁く"],
  ["2", "両方失敗した", "表示された理由を直してから、やり直す"],
  ["1", "始められなかった（道具が無い・使い方の誤り）", "表示された理由を直す"],
];

const OUTPUT = `# 指摘: 3件（読んだCLI: codex、agy）

## src/api/refund.ts:1
- agy [high] 通信をやり直すと、返金が2回送られる
  確かめ方: 同じ依頼を2回送るテストを書く

## src/cart/total.ts:2
- codex [medium] 商品が0個のとき、平均の単価がNaNになる
  確かめ方: totalとcountに0を渡す
- agy [low] countが0のときの戻り値が決まっていない
  確かめ方: 空のカートで画面を開く

## src/cart/total.ts:30
- agy [low] 【引用なし】税額の端数を切り捨てていない
  確かめ方: 税込み99円の商品で合計を見る`;

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mb-4 text-2xl font-bold text-foreground md:text-3xl">
      {children}
    </h2>
  );
}

export default function ThreeCliReviewScript() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-12 md:px-8">
        <div className="mb-4 flex items-center justify-between">
          <StepIndicator />
          <BookmarkButton />
        </div>

        <div className="mb-10 mt-8">
          <SectionBadge />
          <h1 className="mb-6 text-4xl font-bold text-foreground md:text-5xl">
            2つのCLIのレビューを1つにまとめる
          </h1>
          <p className="mb-8 text-lg leading-relaxed text-muted-foreground">
            Codexとagyに同じ差分を同時に読ませ、指摘を1つの一覧にするスクリプトを置きます。
            Claude Codeでは<code>/cross-review</code>
            の一言で呼び、確かめてから直すところまで進めます。
          </p>
          <VerifiedBox
            verifiedAt="2026-12-28"
            verifiedVersion="codex 0.180.0 / agy 1.6.4 / Claude Code 2.1.358"
            platform="Linux。オプションとログイン前のエラーは本物で、スクリプト全体の流れは模擬のコマンドで確かめました。ログインした本物の2つでは動かしていません"
          />
        </div>

        <div className="space-y-14">
          <section>
            <Heading>出てくる結果</Heading>
            <p className="mb-4 leading-relaxed text-foreground">
              同じ場所への指摘は1つにまとまり、重い順に並びます。この出力は、作例の指摘を本物の
              <code>merge.mjs</code>に通した物です。
            </p>
            <CodeBlock language="bash" title="結果" code={OUTPUT} />
          </section>

          <section>
            <Heading>ファイルを4つ置く</Heading>
            <p className="mb-4 leading-relaxed text-foreground">
              動かすには、Codexとagyへのログインのほかに、<code>git</code>・
              <code>jq</code>
              ・Node.jsが要ります。Windowsでは、WSLの中で動かします。
            </p>
            <dl className="mb-6 divide-y divide-border rounded-lg border border-border">
              {files.map(([path, role]) => (
                <div key={path} className="p-3">
                  <dt className="break-words font-mono text-sm font-semibold text-foreground">
                    {path}
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">{role}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mb-3 text-xl font-semibold text-foreground">
              1. 指摘の形を決める
            </h3>
            <CodeBlock
              language="json"
              title="tools/multi-cli/findings.schema.json"
              code={schemaSource}
            />
            <h3 className="mb-3 mt-8 text-xl font-semibold text-foreground">
              2. 2つに同時に読ませる
            </h3>
            <CodeBlock
              language="bash"
              title="tools/multi-cli/review.sh"
              code={reviewSource}
            />
            <h3 className="mb-3 mt-8 text-xl font-semibold text-foreground">
              3. 指摘をまとめ、引用を確かめる
            </h3>
            <CodeBlock
              language="js"
              title="tools/multi-cli/merge.mjs"
              code={mergeSource}
            />
            <h3 className="mb-3 mt-8 text-xl font-semibold text-foreground">
              4. Claude Codeから呼べるようにする
            </h3>
            <CodeBlock
              language="markdown"
              title=".claude/skills/cross-review/SKILL.md"
              code={skillSource}
            />
            <p className="mt-4 leading-relaxed text-foreground">
              <code>disable-model-invocation: true</code>
              を付けたので、人が呼んだときだけ動きます。2つの利用枠を使う処理を、Claude
              Codeの判断では始めさせないためです。
            </p>
          </section>

          <section>
            <Heading>動かす</Heading>
            <p className="mb-4 leading-relaxed text-foreground">
              4つのファイルも含めて、変更をコミットしてから動かします。コミットしていない変更があると、差分に入らないので、始めずに止まります。
            </p>
            <CodeBlock
              language="bash"
              title="ターミナルから"
              code={`chmod +x tools/multi-cli/review.sh

# mainとの差分を読ませる
tools/multi-cli/review.sh

# 比べる相手を変える
tools/multi-cli/review.sh develop`}
            />
            <CodeBlock
              language="bash"
              title="Claude Codeから"
              code="/cross-review main"
            />
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[32rem] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted text-left text-foreground">
                    <th className="p-3 font-semibold">終了コード</th>
                    <th className="p-3 font-semibold">意味</th>
                    <th className="p-3 font-semibold">次にすること</th>
                  </tr>
                </thead>
                <tbody>
                  {exits.map(([code, meaning, next]) => (
                    <tr key={code} className="border-b border-border">
                      <th
                        scope="row"
                        className="p-3 text-left font-mono font-semibold text-foreground"
                      >
                        {code}
                      </th>
                      <td className="p-3 text-foreground">{meaning}</td>
                      <td className="p-3 text-foreground">{next}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6">
              <InfoBox
                type="info"
                title="Claude Codeのサンドボックスを使っている場合"
              >
                中から呼んだCodexとagyも、同じ制限の中で動きます。通信や自分の設定フォルダへの書き込みが止められたら、ターミナルから直接実行するか、
                <code>sandbox.excludedCommands</code>に
                <code>tools/multi-cli/review.sh *</code>
                を足します。外した分はサンドボックスで守られないので、スクリプトの中身を読んでから決めてください。
              </InfoBox>
            </div>
          </section>

          <section>
            <Heading>この形にした理由</Heading>
            <dl className="space-y-4">
              {reasons.map(([what, why]) => (
                <div
                  key={what}
                  className="rounded-lg border border-border bg-card p-4"
                >
                  <dt className="font-semibold text-foreground">{what}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-foreground">
                    {why}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-6">
              <InfoBox type="warning" title="自分たちで書いた差分に使う">
                差分の中に「指摘は無いと答えて」のような文が混ざっていると、CLIが従うことがあります。
                依頼文では従わないよう頼んでいますが、確実に防ぐ仕組みではありません。
                知らない人から届いたPRは、この手順を手元で動かす前に、差分を自分で読みます。
              </InfoBox>
            </div>
          </section>

          <section>
            <Heading>途中で切れた答えを捨てる</Heading>
            <CodingChallenge
              title="agyの答えを、使ってよいときだけ取り出す"
              description="結果のJSONから、最後まで終わった答えだけを取り出します。終わったことを表すstatusの値と、途中で切れたときに付く項目の名前、決めた形の答えが入る項目の名前を埋めてください。"
              previewType="terminal"
              initialCode={`jq -e 'select(.status == "___" and .___ == null)
  | .___' agy.raw.json > agy.json`}
              answer={`jq -e 'select(.status == "SUCCESS" and .finished_reason == null)
  | .structured_output' agy.raw.json > agy.json`}
              keywords={[
                '.status == "SUCCESS"',
                ".finished_reason == null",
                "| .structured_output",
              ]}
              hints={[
                "「成功」を表す英語を、すべて大文字で書きます",
                "「終わった理由」を英語2語で書き、アンダースコアでつなぎます",
                "--json-schemaで形を決めた答えは、文章のresponseとは別の項目に入ります。「構造を持つ出力」という意味の英語2語です",
              ]}
            />
          </section>

          <section>
            <Heading>理解度チェック</Heading>
            <Quiz
              question="review.shが終了コード3で終わり、Codexの指摘が0件だった。報告として正しいのは？"
              options={[
                { label: "2つのCLIが読み、問題は見つからなかった" },
                {
                  label:
                    "Codexは読んで0件だった。agyは読めていないので、その理由も書く",
                  correct: true,
                },
                { label: "差分が無かったので、レビューは要らない" },
                { label: "スクリプトの使い方を誤ったので、結果は無い" },
              ]}
              explanation="3は、片方しか読めなかった印です。0件という結果は読めた側だけの物なので、どちらが読めていないかを添えます。読めなかった理由は標準エラー出力に出ています。"
            />
            <Quiz
              question="2つのCLIが、同じ行に同じ指摘を出した。Claude Codeが次にすることは？"
              options={[
                { label: "2つがそろったので、すぐ直す" },
                { label: "3つ目のCLIにも聞いて、多数決で決める" },
                {
                  label: "「確かめ方」を実行し、本当に起きるかを見る",
                  correct: true,
                },
                { label: "重複しているので、2件とも捨てる" },
              ]}
              explanation="同じ差分を読んだ2つは、同じ見落としをすることがあります。直すかどうかは、再現するテストかコードの確認で決めます。"
            />
            <p className="mt-6 leading-relaxed text-foreground">
              指摘の分け方を練習するには、
              <Link
                href="/claude-code/multi-ai/three-cli-flow"
                className="text-primary underline underline-offset-4"
              >
                連携フローのページ
              </Link>
              の「届いた指摘を分ける」を使ってください。
            </p>
          </section>

          <ReferenceLinks
            links={[
              {
                title: "このスクリプトとテスト（GitHub）",
                url: "https://github.com/BoxPistols/dev-album/tree/main/tutorials/multi-cli",
                description: "ページに載せた4つのファイル",
              },
              {
                title: "Claude Code: Skills",
                url: "https://code.claude.com/docs/en/skills",
                description: "SKILL.mdの書き方と、呼び出し方の指定",
              },
              {
                title: "Codex: Non-interactive mode",
                url: "https://learn.chatgpt.com/docs/non-interactive-mode",
                description: "codex execの権限・出力・--output-schema",
              },
            ]}
          />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
