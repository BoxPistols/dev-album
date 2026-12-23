import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import {
  Bullets,
  Code,
  NewTabLink,
  Section,
  WriteCode,
} from "@/features/course/ui/parts";
import { goItem, goItems } from "@/features/go/core/go-source";
import HistoryLab from "@/features/go/generics/HistoryLab";
import { FIXES, RUNS } from "@/features/go/generics/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import feedSource from "@tutorials/go/step-12-generics/feed.go?raw";
import historySource from "@tutorials/go/step-12-generics/history.go?raw";
import mainSource from "@tutorials/go/step-12-generics/main.go?raw";
import storeSource from "@tutorials/go/step-12-generics/store.go?raw";

const PAIRS = [
  {
    ts: "function decode<T>(text: string): T { … }",
    go: "func decode[T any](text string) (T, error) { … }",
  },
  { ts: "decode<Settings>(text)", go: "decode[Settings](text)" },
  { ts: "JSON.parse(text)", go: "json.Unmarshal([]byte(text), &value)" },
  {
    ts: "JSON.stringify(value, null, 2)",
    go: 'json.MarshalIndent(value, "", "  ")',
  },
];

export default function Generics() {
  return (
    <GoPage
      path="/go/types/generics"
      title="前回の結果を覚えておく"
      lead="いまのアプリは、動かすたびに全部の記事を並べます。前回までの記事をファイルに残し、増えた記事だけを知らせるようにします。"
      goal={{
        before: "動かすたびに、いまある記事を全部並べる",
        after: "前回から増えた記事だけを知らせる",
      }}
    >
      <Section title="覚えておくこと">
        <HistoryLab />
        <p>
          初めて読めたときは、いまある記事を既読にします。サイトを足した日に、古い記事が未読で何十件も並ばないようにするためです。
        </p>
      </Section>

      <Section title="記事に、未読の印を付ける">
        <p>
          ファイルには、JSONで残します。フィールドの右の
          <Code>json:"title"</Code>
          は、JSONでの名前です。XMLを読んだときのタグと同じ仕組みです。
        </p>
        <WriteCode
          file="feed.go"
          action="Itemを置き換える"
          code={goItem(feedSource, "type Item struct")}
        />
        <WriteCode
          file="history.go"
          action="pickNewの前に足す"
          code={goItems(
            historySource,
            "const keepItems",
            "type History struct",
            "func (h *History) update",
          )}
        />
        <Bullets>
          <li>
            <Code>update</Code>は<Code>*History</Code>
            に付けたメソッドなので、呼んだ<Code>History</Code>
            そのものを書き換えます。
          </li>
          <li>
            <Code>append(fresh, h.Items...)</Code>の<Code>...</Code>
            は、スライスの中身を1つずつ渡す印です。新しい記事が前に来ます。
          </li>
          <li>
            <Code>Read</Code>は、初めて読めたときに<Code>true</Code>
            になります。記事が無かったサイトの、最初の1件も知らせられます。
          </li>
          <li>
            読めなかったときは、理由だけを覚えて、記事はそのまま残します。
          </li>
        </Bullets>
      </Section>

      <Section title="どの型でも読める関数を書く">
        <p>
          JSONを読む手順は、中身の型が違っても同じです。型の名前のところを
          <Code>T</Code>
          にしておき、呼ぶときに決めます。この書き方を、ジェネリクスと呼びます。
        </p>
        <WriteCode
          file="store.go"
          action='importに"encoding/json"と"io"を足し、最後に足す'
          code={goItems(
            storeSource,
            "func decodeJSON",
            "func loadJSON",
            "func saveJSON",
            "func replaceFile",
          )}
        />
        <Bullets>
          <li>
            <Code>[T any]</Code>は、「<Code>T</Code>
            には、どんな型でも入る」という意味です。
          </li>
          <li>
            <Code>var zero T</Code>は、その型の空の値です。
            <Code>T</Code>
            が何になるか分からないので、<Code>nil</Code>や<Code>""</Code>
            とは書けません。
          </li>
          <li>
            <Code>replaceFile</Code>
            は、別の名前で書き終えてから、入れ替えます。書いている途中でアプリが止まっても、前の中身が残ります。
          </li>
        </Bullets>
        <p>
          画面を作るSTEP 14では、同じ<Code>decodeJSON</Code>
          で、画面から届くJSONを読みます。
        </p>
      </Section>

      <FixLab fix={FIXES.infer} />

      <Section title="動かす">
        <p>
          <Code>main.go</Code>
          は、前回の結果を読み、サイトごとに足して、最後に保存します。
          <Code>show</Code>は、もう使わないので消します。
        </p>
        <WriteCode
          file="main.go"
          action="全体を書き換える"
          code={mainSource.trimEnd()}
        />
        <Terminal run={RUNS.first} />
        <p>
          1回目は、どのサイトも0件です。<Code>history.json</Code>
          ができていることを確かめます。
        </p>
        <NewTabLink href="http://localhost:9000">
          練習用のサイトを開く（動かしている間だけ）
        </NewTabLink>
        <p>「角のパン屋」の「記事を足す」を押してから、もう一度動かします。</p>
        <Terminal run={RUNS.second} />
        <p>増えた1件だけが出ました。題名は、足すたびに変わります。</p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
        <p>
          TypeScriptの<Code>{"decode<T>"}</Code>
          は、中身が本当に<Code>T</Code>
          かどうかを、動かすときには確かめません。Goは、JSONを読みながら、型に合わない値をエラーにします。
        </p>
      </Section>

      <Quiz
        question="history.jsonを消してから動かすと、どうなる？"
        options={[
          { label: "エラーになって止まる" },
          { label: "全部の記事が、新しい記事として並ぶ" },
          {
            label: "初めて動かすときと同じになり、0件と出る",
            correct: true,
          },
        ]}
        explanation="ファイルが無いことは、errors.Isで見分けて、空のマップから始めています。どのサイトも初めて読めたことになるので、いまある記事を既読で覚え直します。"
      />

      <StepFiles step="step-12-generics" />
    </GoPage>
  );
}
