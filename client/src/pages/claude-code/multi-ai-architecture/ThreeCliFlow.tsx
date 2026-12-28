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
import HandoffBoard from "@/features/multi-cli/HandoffBoard";
import TriageLab from "@/features/multi-cli/TriageLab";

const SCRIPT_PAGE = "/claude-code/multi-ai/three-cli-review-script";

const roles = [
  {
    who: "Claude Code",
    job: "主役。依頼書を書き、実装し、届いた答えを確かめて直す",
    place: "手元の作業フォルダ",
    limit: "ふだんの権限モード",
  },
  {
    who: "Codex",
    job: "別の目。設計案・差分のレビュー・原因の候補を出す。分けた実装も受け持てる",
    place: "読むだけなら同じフォルダ、書くなら別の作業ツリー",
    limit: "codex execは、指定しなければ読み取り専用",
  },
  {
    who: "agy",
    job: "もう1つの別の目。Codexと同じ依頼を、答えを見せずに渡す",
    place: "使い捨ての作業ツリー",
    limit: "--sandboxを付ける。読み取り専用にする指定は無い",
  },
  {
    who: "人",
    job: "案を選び、仕様を決め、直す物とマージを決める",
    place: "—",
    limit: "—",
  },
];

const failures = [
  {
    sign: "../app-agyがalready existsと出る",
    action:
      "前の回を途中で止めたときの残りです。この回の答えは出ていません。残りは手順の最後で消えるので、同じ手順をもう一度実行します。",
  },
  {
    sign: "Codexが利用枠の上限を知らせて止まる",
    action:
      "agyだけで続け、「Codexは読んでいない」と記録する。待つか、クレジットを足すかは人が決める",
  },
  {
    sign: "agy login --statusの終了コードが1",
    action: "ログインが切れている。人がagy loginを行い、その手順だけをやり直す",
  },
  {
    sign: "agy -pの終了コードが3",
    action: "時間切れか途中のエラー。答えは使わず、依頼を小さくしてやり直す",
  },
  {
    sign: "終了コードは0なのに、「差分を見られなかった」と書いてある",
    action:
      "コマンドが許可されなかっただけでは、agyの実行は失敗にならない。差分をファイルにして渡し直す",
  },
  {
    sign: "使い捨ての作業ツリーに変更が残っている",
    action:
      "読むだけの依頼でも書き換えることがある。取り込まず、作業ツリーごと消す",
  },
  {
    sign: "同じ指摘が、直しても毎回出る",
    action:
      "直さない理由をAGENTS.mdか仕様書に1行書く。口頭で断っても、次の実行には残らない",
  },
];

const pluginCommands = [
  ["/codex:review --base main", "差分のレビュー。見る観点は指定できない"],
  [
    '/codex:adversarial-review --base main "二重送信を疑って"',
    "観点を渡して、設計の判断から疑わせる。ファイルは直さない",
  ],
  ['/codex:rescue "落ちるテストを調べて"', "調査や修正を任せる"],
  ["/codex:transfer", "今の会話をCodexへ引き継ぐ"],
  [
    "/codex:status ・ /codex:result ・ /codex:cancel",
    "裏で動いている仕事の様子を見る・結果を出す・止める",
  ],
];

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mb-4 text-2xl font-bold text-foreground md:text-3xl">
      {children}
    </h2>
  );
}

export default function ThreeCliFlow() {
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
            Claude Code・Codex・agyの連携フロー
          </h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Claude Codeで作り、CodexとAntigravity CLI（<code>agy</code>
            ）には別々に読んでもらう。届いた答えは確かめてから使う。
            この一周を、場面ごとの順番とコマンドで組み立てます。
          </p>
        </div>

        <div className="space-y-14">
          <section>
            <Heading>まず、一周を見る</Heading>
            <HandoffBoard />
          </section>

          <section>
            <Heading>役割の分け方</Heading>
            <p className="mb-4 leading-relaxed text-foreground">
              守ることは2つです。同じ作業フォルダでファイルを書き換えるCLIは1つにします。
              CodexとagyにはClaude Codeの考えや、もう片方の答えを見せません。
              先に答えを見せると、それに沿った返事が戻りやすく、別の目にならないためです。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted text-left text-foreground">
                    <th className="p-3 font-semibold">誰</th>
                    <th className="p-3 font-semibold">受け持ち</th>
                    <th className="p-3 font-semibold">動かす場所</th>
                    <th className="p-3 font-semibold">権限</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.map(({ who, job, place, limit }) => (
                    <tr key={who} className="border-b border-border align-top">
                      <th
                        scope="row"
                        className="whitespace-nowrap p-3 text-left font-semibold text-foreground"
                      >
                        {who}
                      </th>
                      <td className="p-3 text-foreground">{job}</td>
                      <td className="p-3 text-foreground">{place}</td>
                      <td className="p-3 text-foreground">{limit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 leading-relaxed text-foreground">
              この分け方は性能の順位ではありません。Claude
              Codeを主役にしたのは、この講座で使っているためです。ふだん使うCLIを主役に替えても、流れは同じです。
            </p>
          </section>

          <section>
            <Heading>準備: ログインと、共通の指示書</Heading>
            <CodeBlock
              language="bash"
              title="3つともログイン済みかを確かめる"
              code={`claude auth status
codex login status
agy login --status`}
            />
            <p className="mt-4 leading-relaxed text-foreground">
              プロジェクトの決まりは<code>AGENTS.md</code>
              に書きます。Codexとagyはそのまま読みます。Claude Codeは
              <code>CLAUDE.md</code>
              があるとそちらを読むので、中から取り込みます。
            </p>
            <CodeBlock
              language="markdown"
              title="CLAUDE.md"
              code={`@AGENTS.md

# Claude Codeだけの決まり
- Codexとagyの指摘は、再現かコードで確かめてから直す`}
            />
            <p className="mt-4 leading-relaxed text-foreground">
              スキルの置き場所をそろえる方法は
              <Link
                href="/claude-code/multi-ai/multi-ai-coexistence"
                className="text-primary underline underline-offset-4"
              >
                マルチAIツールの共存戦略
              </Link>
              で説明しています。
            </p>
            <div className="mt-6">
              <InfoBox type="warning" title="コードは3つの会社に届く">
                CLIに読ませたコードは、それぞれの提供元へ送られます。
                仕事のコードで使う前に、会社の決まりと、契約ごとのデータの扱いを3つとも確かめてください。
                <code>.env</code>
                のような秘密の値は、作業ツリーに置かないようにします。
              </InfoBox>
            </div>
          </section>

          <section>
            <Heading>依頼書を書く</Heading>
            <p className="mb-4 leading-relaxed text-foreground">
              Codexとagyには、Claude
              Codeとの会話が見えません。知らないと答えが変わることは、すべて依頼書に入れます。
              両方に同じファイルを渡すと、答えを並べて比べられます。
            </p>
            <CodeBlock
              language="markdown"
              title="handoff/task.md"
              code={`# 目的
注文の一覧を、商品名で絞り込めるようにする

# 読む所
- src/orders/
- specs/orders.md

# 決まっていること
- 注文は最大で5万件。1ページ50件ずつ出す
- 検索のために、新しいサービスは足さない

# 返してほしい物
設計案を1つ。変更するファイル、壊れやすい所、確かめ方を書く

# しないこと
ファイルは書き換えない。分からないことは推測せず、質問として書く`}
            />
            <CodingChallenge
              title="2つのCLIに、同じ依頼書を渡す"
              description="handoff/task.mdを、Codexには読み取り専用で、agyには使い捨ての作業ツリーとサンドボックスの中で渡します。3つの空欄を埋めてください。"
              previewType="terminal"
              initialCode={`# Codex: 読み取り専用で頼む
codex exec --sandbox ___ "$(cat handoff/task.md)" > handoff/plan-codex.md

# agy: 使い捨ての作業ツリーを作る
git worktree add ___ ../app-agy HEAD

# agy: サンドボックスの中で頼む
(cd ../app-agy && agy -p "$(cat handoff/task.md)" ___) > handoff/plan-agy.md`}
              answer={`# Codex: 読み取り専用で頼む
codex exec --sandbox read-only "$(cat handoff/task.md)" > handoff/plan-codex.md

# agy: 使い捨ての作業ツリーを作る
git worktree add --detach ../app-agy HEAD

# agy: サンドボックスの中で頼む
(cd ../app-agy && agy -p "$(cat handoff/task.md)" --sandbox) > handoff/plan-agy.md`}
              keywords={[
                ["--sandbox read-only", "--sandbox=read-only"],
                "worktree add --detach",
                // 閉じ括弧まで見て、Codexの行の--sandboxと取り違えない
                "--sandbox) >",
              ]}
              hints={[
                "Codexのサンドボックスはread-only・workspace-write・danger-full-accessの3つです。読むだけの物を選びます",
                "ブランチを作らずに今のコミットを取り出す指定は、「切り離す」という意味の英語です",
                "agyのサンドボックスは、値の無いオプションを1つ付けるだけです",
              ]}
            />
            <p className="mt-4 leading-relaxed text-foreground">
              agyの行は作業ツリーへ移ってから依頼書を読むので、
              <code>handoff/task.md</code>を先にコミットしておきます。
              終わったら<code>git worktree remove --force ../app-agy</code>
              で消します。<code>--force</code>
              は残った変更ごと消すので、使い捨ての場所だけに使います。
            </p>
          </section>

          <section>
            <Heading>届いた指摘を裁く</Heading>
            <p className="mb-4 leading-relaxed text-foreground">
              2つが同じことを言うと正しく見えます。それでも、同じ差分だけを読んで、同じ見落としをすることがあります。
              決め手にするのは言った数ではなく、再現したかどうかです。
            </p>
            <TriageLab />
          </section>

          <section>
            <Heading>Claude Codeの中からCodexを呼ぶ</Heading>
            <p className="mb-4 leading-relaxed text-foreground">
              OpenAIが、Claude
              Code用のプラグインを公開しています。ターミナルを行き来せず、スラッシュコマンドで頼めます。
            </p>
            <CodeBlock
              language="bash"
              title="Claude Codeの中で、1行ずつ実行する"
              code={`/plugin marketplace add openai/codex-plugin-cc
/plugin install codex@openai-codex
/reload-plugins
/codex:setup`}
            />
            <dl className="mt-6 divide-y divide-border rounded-lg border border-border">
              {pluginCommands.map(([command, note]) => (
                <div key={command} className="p-3">
                  <dt className="break-words font-mono text-sm font-semibold text-foreground">
                    {command}
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">{note}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6">
              <InfoBox
                type="warning"
                title="レビューを自動で繰り返す設定は、見ているときだけ"
              >
                <code>/codex:setup --enable-review-gate</code>
                を使うと、Claude
                Codeが答え終わるたびにCodexがレビューし、問題があれば続けさせます。
                2つのCLIが長く回り続け、利用枠を早く使い切ることがあると、公式の説明にあります。
              </InfoBox>
            </div>
            <p className="mt-4 leading-relaxed text-foreground">
              agyは、<code>agy -p</code>をClaude
              Codeのターミナル操作（Bashツール）で実行してもらいます。Codexとagyへ同時に頼んで結果をまとめる仕組みは、次の
              <Link
                href={SCRIPT_PAGE}
                className="text-primary underline underline-offset-4"
              >
                2つのCLIのレビューを1つにまとめる
              </Link>
              で作ります。
            </p>
          </section>

          <section>
            <Heading>費用と、使わない場面</Heading>
            <ul className="list-disc space-y-2 pl-6 leading-relaxed text-foreground">
              <li>
                利用枠は3つ別々に減ります。Codexは対話中の<code>/status</code>
                、agyは<code>agy usage</code>、Claude Codeは<code>/usage</code>
                で確かめます。
              </li>
              <li>
                誤字や1行の直しは、Claude
                Codeだけで終えます。3つに読ませる時間のほうが長くなります。
              </li>
              <li>
                2つに頼むのは、戻しにくい変更に絞ります。お金・認証・データの移行・公開するAPIが目安です。
              </li>
              <li>
                指摘と修正の往復は2回までと決めておきます。3回目に入ったら、依頼か仕様に足りないことがないかを人が見直します。
              </li>
            </ul>
          </section>

          <section>
            <Heading>うまく動かないときの印と、次の一手</Heading>
            <dl className="divide-y divide-border rounded-lg border border-border">
              {failures.map(({ sign, action }) => (
                <div
                  key={sign}
                  className="grid gap-1 p-3 md:grid-cols-2 md:gap-4"
                >
                  <dt className="text-sm font-semibold text-foreground">
                    {sign}
                  </dt>
                  <dd className="text-sm leading-relaxed text-foreground">
                    {action}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <Heading>理解度チェック</Heading>
            <Quiz
              question="Codexとagyに設計案を頼むとき、Claude Codeの案を依頼書に入れないのはなぜ？"
              options={[
                {
                  label: "先に答えを見せると、別の見方が戻りにくくなるから",
                  correct: true,
                },
                { label: "依頼書が長いと、CLIが読み込めないから" },
                { label: "Claude Codeの答えは、ほかのCLIでは読めないから" },
                { label: "利用枠を節約できるから" },
              ]}
              explanation="別のCLIに頼む目的は、独立した見方を得ることです。目的・制約・返してほしい形は渡し、自分の結論は渡しません。比べるのは、答えがそろってからにします。"
            />
            <Quiz
              question="agyに差分を読むだけの依頼をする。手元のファイルを変えられないようにする方法は？"
              options={[
                { label: "agy -pに--mode planを付ける" },
                { label: "依頼文に「書き換えないで」と書けば足りる" },
                {
                  label:
                    "git worktree add --detachで作った、使い捨ての場所で動かす",
                  correct: true,
                },
                { label: "--output-format jsonを付ける" },
              ]}
              explanation="-pには計画を確認する人がいないので、計画モードでも確認は自動で通り、作業が進みます。使い捨ての作業ツリーなら、書き換えられても手元の作業フォルダは変わりません。作業ツリーは場所を分ける仕組みで、フォルダの外への操作を禁じる物ではないので、--sandboxも合わせて付けます。"
            />
          </section>

          <ReferenceLinks
            links={[
              {
                title: "openai/codex-plugin-cc",
                url: "https://github.com/openai/codex-plugin-cc",
                description: "Claude CodeからCodexを呼ぶ、OpenAIのプラグイン",
              },
              {
                title: "Codex: Non-interactive mode",
                url: "https://learn.chatgpt.com/docs/non-interactive-mode",
                description: "codex execの権限と出力",
              },
              {
                title: "Antigravity CLI: CHANGELOG",
                url: "https://github.com/google-antigravity/antigravity-cli/blob/main/CHANGELOG.md",
                description: "agy -pの計画モードと終了コードの扱い",
              },
            ]}
          />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
