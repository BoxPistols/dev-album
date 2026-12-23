import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import AgoLab from "@/features/go/syntax/AgoLab";
import { FIXES, RUNS } from "@/features/go/syntax/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import dateSource from "@tutorials/go/step-03-syntax/date.go?raw";
import mainSource from "@tutorials/go/step-03-syntax/main.go?raw";

const PAIRS = [
  { ts: "const now = new Date();", go: "now := time.Now()" },
  { ts: "let count = 0;", go: "count := 0" },
  { ts: "const DAY = 24 * 60 * 60 * 1000;", go: "const day = 24 * time.Hour" },
  {
    ts: "function ago(t: Date, now: Date): string {\n  …\n}",
    go: "func ago(t, now time.Time) string {\n\t…\n}",
  },
  { ts: "`${n}時間前`", go: 'fmt.Sprintf("%d時間前", n)' },
];

export default function Syntax() {
  return (
    <GoPage
      path="/go/basics/syntax"
      title="何時間前の記事か"
      lead="記事の一覧では、日時より「3時間前」のほうが、新しさがすぐ分かります。記事が出た時刻から、この言葉を作る関数を書きます。"
      goal={{
        before: "決まった1行を表示する",
        after: "記事が出た時刻を「3時間前」のように表示する",
      }}
    >
      <Section title="どこで表示を変えるか">
        <p>
          1分たつまでは「たった今」、1時間たつまでは「〇分前」と、経った時間で出し分けます。
        </p>
        <AgoLab />
        <p>
          上から順に比べて、最初に当てはまった<Code>case</Code>
          だけが動きます。
        </p>
      </Section>

      <Section title="関数を書く">
        <p>
          <Code>main.go</Code>の隣に、<Code>date.go</Code>を作ります。
        </p>
        <WriteCode
          file="date.go"
          action="新しいファイル"
          code={dateSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>passed := …</Code>
            は、変数を作って値を入れます。型は、右側の値から決まります。
          </li>
          <li>
            引数は、名前、型の順に書きます。<Code>t, now time.Time</Code>
            のように、同じ型はまとめられます。最後の<Code>string</Code>
            は、戻り値の型です。
          </li>
          <li>
            <Code>switch</Code>
            は、当てはまったところだけを動かして終わります。<Code>break</Code>
            は要りません。条件を書けるので、<Code>if</Code>
            を並べる代わりになります。
          </li>
          <li>
            <Code>passed</Code>の型は<Code>time.Duration</Code>
            です。長さを表すので、<Code>time.Hour</Code>と比べられます。
          </li>
          <li>
            <Code>passed.Hours()</Code>は<Code>3.5</Code>
            のような小数を返します。<Code>int(…)</Code>
            で小数点から下を捨てます。
          </li>
          <li>
            <Code>Format("2006年1月2日")</Code>
            は、日付の書き方を、見本の日付で示します。見本に使えるのは、2006年1月2日15時4分5秒だけです。
          </li>
        </Bullets>
        <p>
          <Code>const</Code>の<Code>day</Code>
          は、使うところより下に書いても動きます。
        </p>
      </Section>

      <Section title="動かす">
        <p>
          <Code>main.go</Code>から呼びます。同じフォルダの関数なので、
          <Code>import</Code>は要りません。
        </p>
        <WriteCode
          file="main.go"
          action="全体を書き換える"
          code={mainSource.trimEnd()}
        />
        <Terminal run={RUNS.ago} />
        <p>
          いまの時刻を<Code>ago</Code>の中で調べず、引数で受け取っています。STEP
          13で、決まった時刻を渡してテストできるようにするためです。
        </p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
        <p>
          <Code>:=</Code>
          で作った変数は、あとから書き換えられます。書き換えを止める
          <Code>const</Code>
          は、数や文字のように、コンパイルのときに決まる値にだけ使えます。
        </p>
      </Section>

      <FixLab fix={FIXES.type} />

      <Quiz
        question="昨日の23時に出た記事を、今日の8時に見る。表示は？"
        options={[
          { label: "1日前" },
          { label: "9時間前", correct: true },
          { label: "たった今" },
        ]}
        explanation="比べているのは、カレンダーの日付ではなく、経った時間です。9時間は24時間より短いので、日付が変わっていても「9時間前」になります。"
      />

      <StepFiles step="step-03-syntax" />
    </GoPage>
  );
}
