import Quiz from "@/components/Quiz";
import RowTable from "@/features/course/ui/RowTable";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import { excerpt } from "@/features/go/core/go-source";
import TestBoard from "@/features/go/testing/TestBoard";
import { RUNS, TEST_ROWS } from "@/features/go/testing/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import dateSource from "@tutorials/go/step-13-testing/date.go?raw";
import dateTest from "@tutorials/go/step-13-testing/date_test.go?raw";
import fetchTest from "@tutorials/go/step-13-testing/fetch_test.go?raw";
import historyTest from "@tutorials/go/step-13-testing/history_test.go?raw";

const PAIRS = [
  {
    ts: 'test("時間の表示", () => {\n  …\n});',
    go: "func TestAgo(t *testing.T) {\n\t…\n}",
  },
  {
    ts: "expect(got).toBe(want);",
    go: 'if got != want {\n\tt.Errorf("%q、期待した値は%q", got, want)\n}',
  },
  {
    ts: "test.each(cases)(…);",
    go: "for _, test := range tests {\n\tt.Run(test.name, …)\n}",
  },
];

export default function Testing() {
  return (
    <GoPage
      path="/go/practice/testing"
      practice={false}
      title="決めたことをテストにする"
      lead="日時の読み方、時間切れ、未読の付け方と、決めたことが増えてきました。Goに初めから入っているテストで、まとめて確かめます。"
      goal={{
        before: "動かして、目で確かめる",
        after: "コマンド1つで、決めたことを全部確かめる",
      }}
    >
      <Section title="日時の読み方を確かめる">
        <p>
          フィードの日時には、「2
          Dec」のように、日が1桁のものもあります。いまのコードで読めるかを、テストにして確かめます。
        </p>
        <WriteCode
          file="date_test.go"
          action="新しいファイル"
          code={dateTest.trimEnd()}
        />
        <Terminal run={RUNS.failed} />
        <p>
          2つ失敗しました。<Code>time.RFC1123</Code>
          は、日が2桁のものだけを読みます。見本の日付を1桁の<Code>2</Code>
          にすると、1桁も2桁も読めます。
        </p>
        <WriteCode
          file="date.go"
          action="layoutsの、上の2行を置き換える"
          code={excerpt(dateSource, '"Mon, 2 Jan 2006 15:04:05 -0700"', "MST")}
        />
        <Terminal run={RUNS.passed} />
        <Bullets>
          <li>
            名前が<Code>_test.go</Code>で終わるファイルの、
            <Code>Test</Code>
            で始まる関数が、テストになります。できあがるアプリには入りません。
          </li>
          <li>
            入れる値と期待する値を表にして、1行ずつ確かめます。読み方が増えたら、1行足します。
          </li>
          <li>
            <Code>ago</Code>には、決まった「いま」を渡します。STEP
            3で引数にしておいたので、いつ動かしても同じ結果になります。
          </li>
          <li>
            <Code>-run Date</Code>
            は、名前に<Code>Date</Code>が入るテストだけを、
            <Code>-v</Code>は、通ったテストも表示する印です。
          </li>
        </Bullets>
      </Section>

      <Section title="通信をテストする">
        <p>
          <Code>httptest</Code>
          を使うと、テストの間だけ動くサイトを開けます。返事をしないサイトも作れるので、時間切れをすぐに確かめられます。
        </p>
        <WriteCode
          file="fetch_test.go"
          action="新しいファイル"
          code={fetchTest.trimEnd()}
        />
        <p>
          <Code>t.Fatal</Code>
          は、続けても意味が無いときに、そのテストを止めます。
          <Code>t.Errorf</Code>は、記録して先へ進みます。
        </p>
        <WriteCode
          file="history_test.go"
          action="新しいファイル"
          code={historyTest.trimEnd()}
        />
        <Terminal run={RUNS.all} />
      </Section>

      <Section title="壊したときに、気づけるか">
        <RowTable
          heads={["テスト", "確かめていること"]}
          rows={TEST_ROWS.map(([name, text]) => [
            <Code key={name}>{name}</Code>,
            text,
          ])}
        />
        <TestBoard />
        <p>
          どれも、コンパイルは通る変え方です。型では守れない決まりを、テストが守ります。
        </p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
        <p>
          Goの標準ライブラリに、<Code>expect</Code>
          はありません。<Code>if</Code>
          で比べて、違ったときの文を自分で書きます。
        </p>
      </Section>

      <Quiz
        question="ある日、読めない日時のフィードが見つかった。最初に何をする？"
        options={[
          { label: "layoutsに、思いつく書き方をたくさん足す" },
          {
            label: "その日時をtestsに1行足して、失敗することを確かめる",
            correct: true,
          },
          { label: "そのサイトを、お気に入りから外す" },
        ]}
        explanation="先にテストへ足すと、直ったことがすぐ分かり、あとで別のところを変えたときにも守られます。失敗を確かめておくと、テストが正しく書けていることも分かります。"
      />

      <StepFiles step="step-13-testing" />
    </GoPage>
  );
}
