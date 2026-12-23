import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import SeenTracer from "@/features/go/collections/SeenTracer";
import { FIXES, RUNS } from "@/features/go/collections/data";
import { excerpt } from "@/features/go/core/go-source";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import historySource from "@tutorials/go/step-05-collections/history.go?raw";
import mainSource from "@tutorials/go/step-05-collections/main.go?raw";

const PAIRS = [
  { ts: 'const titles = ["A", "B"];', go: 'titles := []string{"A", "B"}' },
  { ts: "titles.push(title);", go: "titles = append(titles, title)" },
  { ts: "titles.length", go: "len(titles)" },
  {
    ts: "for (const title of titles) { … }",
    go: "for _, title := range titles { … }",
  },
  {
    ts: "const seen = new Map<string, boolean>();",
    go: "seen := map[string]bool{}",
  },
  { ts: "seen.set(title, true);", go: "seen[title] = true" },
  { ts: "seen.has(title)", go: "_, ok := seen[title]" },
];

export default function Collections() {
  return (
    <GoPage
      path="/go/basics/collections"
      title="新しい記事だけを選ぶ"
      lead="フィードには、前に見た記事も並んでいます。見た記事を覚えておき、まだ見ていないものだけを取り出します。"
      goal={{
        before: "お気に入りのサイトの一覧を読む",
        after: "読んだ記事から、まだ見ていない記事だけを選ぶ",
      }}
    >
      <Section title="前に見た記事と比べる">
        <SeenTracer />
        <p>
          順番に並ぶものはスライス、名前で引くものはマップに入れます。TypeScriptの配列と
          <Code>Map</Code>にあたります。
        </p>
      </Section>

      <Section title="選ぶ関数を書く">
        <WriteCode
          file="history.go"
          action="新しいファイル"
          code={historySource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>[]string</Code>は文字列のスライス、
            <Code>map[string]bool</Code>
            は、文字列から真偽値を引くマップの型です。
          </li>
          <li>
            <Code>range</Code>
            は、番号と中身を1組ずつ返します。使わない番号は、<Code>_</Code>
            で受けて捨てます。
          </li>
          <li>
            マップに無い名前を引くと、エラーにならず、<Code>false</Code>
            が返ります。
          </li>
          <li>
            <Code>append</Code>
            は、足したあとのスライスを返します。元の変数に入れ直して使います。
          </li>
        </Bullets>
        <p>
          <Code>var fresh []string</Code>のように値を入れずに宣言すると、
          <Code>nil</Code>から始まります。<Code>nil</Code>
          のスライスには、そのまま<Code>append</Code>できます。
        </p>
      </Section>

      <FixLab fix={FIXES.nil} />

      <Section title="動かす">
        <p>
          フィードを読むのは、次のページからです。ここでは、記事の題名をコードに書いて試します。
        </p>
        <WriteCode
          file="main.go"
          action="mainの最後に足す"
          code={
            excerpt(
              mainSource,
              "// 記事は、次のページで",
              'fmt.Println("新しい記事:"',
            ) + "\n}"
          }
        />
        <Terminal run={RUNS.fresh} />
        <p>前に見た「年末年始の営業時間」だけが、除かれました。</p>
        <Bullets>
          <li>
            マップは、渡した先で書き換えると、元のマップも変わります。
            <Code>pickNew</Code>を呼んだあとの<Code>seen</Code>
            には、新しい2件も入っています。
          </li>
          <li>
            マップを<Code>range</Code>
            で回す順番は、決まっていません。動かすたびに変わるので、並べて表示するものはスライスに入れます。
          </li>
        </Bullets>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
        <p>
          最後の行の<Code>ok</Code>
          は、入っているかどうかです。値が<Code>false</Code>
          のときと、入っていないときを見分けられます。
        </p>
      </Section>

      <Quiz
        question="titlesが空のスライスのとき、pickNewは何を返す？"
        options={[
          { label: "エラーになって止まる" },
          { label: "長さが0のスライスを返す", correct: true },
          { label: "seenに入っている記事を返す" },
        ]}
        explanation="rangeは1回も回らず、freshはnilのまま返ります。nilのスライスは、len()が0で、rangeで回しても何も起きません。呼び出した側は、空かどうかを特別に確かめなくて済みます。"
      />

      <StepFiles step="step-05-collections" />
    </GoPage>
  );
}
