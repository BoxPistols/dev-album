import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import { excerpt, goItem, goItems } from "@/features/go/core/go-source";
import TagMap from "@/features/go/structs-methods/TagMap";
import { FIXES, RUNS } from "@/features/go/structs-methods/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import dateSource from "@tutorials/go/step-06-structs-methods/date.go?raw";
import feedSource from "@tutorials/go/step-06-structs-methods/feed.go?raw";
import historySource from "@tutorials/go/step-06-structs-methods/history.go?raw";
import mainSource from "@tutorials/go/step-06-structs-methods/main.go?raw";
import cafeSource from "@tutorials/go/step-06-structs-methods/samples/cafe.xml?raw";
import siteSource from "@tutorials/go/step-06-structs-methods/site.go?raw";
import storeSource from "@tutorials/go/step-06-structs-methods/store.go?raw";

const PAIRS = [
  {
    ts: "interface Item {\n  title: string;\n  url: string;\n}",
    go: "type Item struct {\n\tTitle string\n\tURL   string\n}",
  },
  {
    ts: 'const item: Item = { title: "A", url: "/1" };',
    go: 'item := Item{Title: "A", URL: "/1"}',
  },
  {
    ts: "class Item {\n  key() { return this.url; }\n}",
    go: "func (i Item) key() string {\n\treturn i.URL\n}",
  },
  { ts: "const copy = { ...item };", go: "copied := item" },
  { ts: "const same = item;", go: "same := &item" },
];

export default function StructsMethods() {
  return (
    <GoPage
      path="/go/types/structs-methods"
      title="サイトと記事の型を作る"
      lead="ニュースやブログには、記事の一覧を「フィード」というXMLのファイルで配っているものがあります。フィードを読み、題名・URL・日時を持つ記事の型に入れます。"
      goal={{
        before: "コードに書いた題名から、新しい記事を選ぶ",
        after: "フィードのファイルから、記事の題名と日時を読む",
      }}
    >
      <Section title="サイトの型を作る">
        <p>
          いままでは、場所と名前を別々の変数で受け渡していました。1つの型にまとめます。
        </p>
        <WriteCode
          file="site.go"
          action="全体を書き換える"
          code={siteSource.trimEnd()}
        />
        <p>
          いくつかの値をまとめた型を、構造体（struct）と呼びます。
          <Code>{"Site{}"}</Code>
          は、すべてのフィールドが空の値です。文字列なら
          <Code>""</Code>、数なら<Code>0</Code>が入ります。
        </p>
        <p>
          <Code>store.go</Code>
          は、表示する代わりに、サイトの一覧を返すように変えます。
        </p>
        <WriteCode
          file="store.go"
          action="全体を書き換える"
          code={storeSource.trimEnd()}
        />
      </Section>

      <Section title="フィードを用意する">
        <p>
          <Code>samples</Code>
          フォルダを作り、その中に、練習用のフィードを置きます。形は、RSS
          2.0という決まりに沿っています。
        </p>
        <WriteCode
          file="samples/cafe.xml"
          action="新しいファイル"
          code={cafeSource.trimEnd()}
        />
      </Section>

      <Section title="XMLを型に入れる">
        <p>
          標準ライブラリの<Code>encoding/xml</Code>
          は、型のフィールドに付けた印（タグ）を見て、XMLの中身を入れます。
        </p>
        <TagMap />
        <WriteCode
          file="feed.go"
          action="新しいファイル"
          code={feedSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>Item</Code>
            はアプリで使う形、<Code>rss2</Code>
            はフィードに書いてある形です。分けておくと、次のページで別の形のフィードを足しても、
            <Code>Item</Code>を使う側は変わりません。
          </li>
          <li>
            <Code>Title</Code>
            のように大文字で始めたフィールドだけを、ほかのパッケージから読み書きできます。小文字にすると、
            <Code>encoding/xml</Code>が値を入れられません。
          </li>
          <li>
            <Code>cmp.Or</Code>
            は、空でない最初の値を返します。TypeScriptの<Code>||</Code>
            にあたります。
          </li>
        </Bullets>
      </Section>

      <Section title="型に、関数を付ける">
        <p>
          <Code>func (i Item) key()</Code>
          のように、名前の前に型を書くと、その型のメソッドになります。
          <Code>item.key()</Code>と呼べます。<Code>i</Code>は、
          <Code>this</Code>にあたる値です。
        </p>
        <p>
          <Code>&file</Code>
          は、ポインターです。値そのものではなく、置き場所を渡します。型は
          <Code>*rss2</Code>
          と書きます。Goは、値を渡すたびにコピーします。渡した先で書き換えてもらうときと、大きい値のコピーを避けたいときに、ポインターを使います。
        </p>
      </Section>

      <FixLab fix={FIXES.pointer} />

      <Section title="日時を読む">
        <p>
          フィードの日時は、文字で書いてあります。使われている書き方を並べておき、合うものが見つかるまで試します。
        </p>
        <WriteCode
          file="date.go"
          action='importに"strings"を足し、agoの前に足す'
          code={
            excerpt(dateSource, '"strings"', '"strings"') +
            "\n\n" +
            goItems(dateSource, "var layouts", "func parseDate")
          }
        />
        <p>
          どの書き方にも合わなければ、<Code>{"time.Time{}"}</Code>
          を返します。これも空の値で、<Code>IsZero()</Code>で見分けます。
          <Code>ago</Code>の最初に、その場合を足します。
        </p>
        <WriteCode
          file="date.go"
          action="agoのswitchの先頭に足す"
          code={excerpt(dateSource, "case t.IsZero()", "日時不明")}
        />
      </Section>

      <Section title="動かす">
        <p>
          <Code>pickNew</Code>も、題名の代わりに<Code>Item</Code>
          を受け取るように変えます。前回の記事を覚えておくSTEP
          12で、また使います。
        </p>
        <WriteCode
          file="history.go"
          action="pickNewを置き換える"
          code={goItem(historySource, "func pickNew")}
        />
        <WriteCode
          file="main.go"
          action="全体を書き換える"
          code={mainSource.trimEnd()}
        />
        <Terminal run={RUNS.rss} />
        <p>
          フィードの2件を読めました。1週間より前の記事なので、日付で出ています。日付は、動かすPCの時刻の設定に合わせて表示します。
        </p>
        <p>
          失敗を<Code>run</Code>からまとめて返し、<Code>main</Code>
          の1か所で表示する形にしました。このあとのページでも、同じ形を使います。
        </p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
      </Section>

      <Quiz
        question="b := aとコピーしてから、b.Titleを書き換えた（aとbはItem）。a.Titleはどうなる？"
        options={[
          { label: "aも、同じ題名に変わる" },
          { label: "aは、元のまま変わらない", correct: true },
          { label: "コンパイルエラーになる" },
        ]}
        explanation="構造体を代入すると、中身がコピーされ、aとbは別の値になります。TypeScriptのオブジェクトとは違うところです。同じ値を指したいときは、b := &aと書きます。"
      />

      <StepFiles step="step-06-structs-methods" />
    </GoPage>
  );
}
