import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import RowTable from "@/features/course/ui/RowTable";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import { excerpt, goItem, goItems } from "@/features/go/core/go-source";
import FeedLab from "@/features/go/interfaces/FeedLab";
import { FIXES, RUNS } from "@/features/go/interfaces/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import errorsSource from "@tutorials/go/step-07-interfaces/errors.go?raw";
import feedSource from "@tutorials/go/step-07-interfaces/feed.go?raw";
import fetchSource from "@tutorials/go/step-07-interfaces/fetch.go?raw";
import mainSource from "@tutorials/go/step-07-interfaces/main.go?raw";
import librarySource from "@tutorials/go/step-07-interfaces/samples/library.xml?raw";
import photoSource from "@tutorials/go/step-07-interfaces/samples/photo.xml?raw";

const PAIRS = [
  {
    ts: "interface Format {\n  feed(): Feed;\n}",
    go: "type format interface {\n\tfeed() Feed\n}",
  },
  {
    ts: "class Atom implements Format {\n  feed() { … }\n}",
    go: "func (f *atom) feed() Feed { … }",
  },
  { ts: "let f: Format = new Atom();", go: "var f format = &atom{}" },
];

export default function Interfaces() {
  return (
    <GoPage
      path="/go/types/interfaces"
      title="3つの形のフィードを読む"
      lead="フィードの形は、1つではありません。ブログやニュースで使われる3つの形を見分け、どれでも同じ記事の一覧として読めるようにします。"
      goal={{
        before: "RSS 2.0のフィードを1つ読む",
        after: "RSS 2.0・RSS 1.0・Atomのどれでも読む",
      }}
    >
      <Section title="いまのコードで、別の形を読むと">
        <p>
          練習用のサイトを2つ足します。図書館はAtom、写真帖はRSS
          1.0という形です。
        </p>
        <WriteCode
          file="samples/library.xml"
          action="新しいファイル"
          code={librarySource.trimEnd()}
        />
        <WriteCode
          file="samples/photo.xml"
          action="新しいファイル"
          code={photoSource.trimEnd()}
        />
        <p>
          <Code>main.go</Code>の<Code>sites[0]</Code>を<Code>sites[1]</Code>
          に変えて、図書館を読んでみます。
        </p>
        <Terminal run={RUNS.before} />
        <p>
          記事が0件で、エラーも出ません。<Code>rss2</Code>
          の印と同じ名前の場所が無いので、フィールドが空のままになりました。
        </p>
      </Section>

      <Section title="最初の要素で見分ける">
        <p>3つの形は、最初の要素の名前が違います。</p>
        <FeedLab />
        <RowTable
          heads={["形", "最初の要素", "記事のある場所"]}
          rows={[
            [
              "RSS 2.0",
              <Code key="a">rss</Code>,
              <Code key="b">channel &gt; item</Code>,
            ],
            [
              "RSS 1.0",
              <Code key="a">rdf:RDF</Code>,
              <>
                <Code>item</Code>（channelの外）
              </>,
            ],
            ["Atom", <Code key="a">feed</Code>, <Code key="b">entry</Code>],
          ]}
        />
      </Section>

      <Section title="どの形も、同じように扱う">
        <p>
          3つの型に、同じ名前のメソッド<Code>feed()</Code>
          を付けます。「<Code>feed()</Code>
          を持つ型なら、どれでもよい」と書いたものが、インターフェースです。
        </p>
        <WriteCode
          file="errors.go"
          action="新しいファイル"
          code={errorsSource.trimEnd()}
        />
        <WriteCode
          file="feed.go"
          action='importの"os"を、この2つに置き換える'
          code={excerpt(feedSource, '"io"', '"slices"')}
        />
        <WriteCode
          file="feed.go"
          action="keyの後ろに足す"
          code={goItems(
            feedSource,
            "type Feed struct",
            "type format interface",
            "func parseFeed",
            "func findRoot",
          )}
        />
        <Bullets>
          <li>
            <Code>var f format</Code>
            には、<Code>{"&rss2{}"}</Code>も<Code>{"&atom{}"}</Code>
            も入ります。<Code>implements</Code>
            と書く必要はありません。メソッドがそろっていれば、当てはまります。
          </li>
          <li>
            <Code>findRoot</Code>
            は、XMLを最初の要素まで読みます。続きは<Code>DecodeElement</Code>
            が読み、選んだ型に入れます。
          </li>
          <li>
            <Code>SortStableFunc</Code>
            は、記事を新しい順に並べます。日時の無い記事は、最後になります。
          </li>
          <li>
            <Code>Strict</Code>と<Code>Entity</Code>の設定で、
            <Code>&amp;nbsp;</Code>
            のようなHTMLの書き方が混ざったフィードも読めます。
          </li>
        </Bullets>
      </Section>

      <Section title="形ごとの型を書く">
        <p>
          <Code>rss2</Code>の後ろを、下のコードに置き換えます。
          <Code>items</Code>と<Code>readRSS</Code>は消し、<Code>plain</Code>
          は残します。
        </p>
        <WriteCode
          file="feed.go"
          action="rss2の後ろから、plainの前までを置き換える"
          code={goItems(
            feedSource,
            "type rss1 struct",
            "type rssItem struct",
            "func (f *rss2) feed",
            "func (f *rss1) feed",
            "func rssFeed",
            "type atom struct",
            "func (f *atom) feed",
          )}
        />
        <Bullets>
          <li>
            <Code>rss1</Code>と<Code>rss2</Code>
            は、記事の場所だけが違います。中身の変え方は、<Code>rssFeed</Code>
            にまとめました。
          </li>
          <li>
            <Code>xml:"rel,attr"</Code>の<Code>attr</Code>
            は、要素の中身ではなく、属性を読む印です。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.receiver} />

      <Section title="ファイルからも、通信からも読めるようにする">
        <p>
          <Code>parseFeed</Code>は、ファイルの名前ではなく、
          <Code>io.Reader</Code>を受け取ります。<Code>io.Reader</Code>
          は、<Code>Read</Code>
          を持つものなら何でも入る、標準ライブラリのインターフェースです。開いたファイルも、STEP
          9で使う通信の返事も、これに当てはまります。
        </p>
        <WriteCode
          file="fetch.go"
          action="新しいファイル"
          code={fetchSource.trimEnd()}
        />
        <WriteCode
          file="main.go"
          action="runを置き換える"
          code={goItem(mainSource, "func run()")}
        />
        <Terminal run={RUNS.three} />
        <p>3つの形のフィードが、同じ見た目で並びました。</p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
      </Section>

      <Quiz
        question="JSON Feedという4つ目の形を足したい。parseFeedの後ろで、記事を使っている側のコードはどうなる？"
        options={[
          { label: "変えなくてよい", correct: true },
          { label: "形ごとに、分けて書き足す" },
          { label: "Itemに、形の名前を足す" },
        ]}
        explanation="使う側が受け取るのは、いつもFeedです。形の違いは、parseFeedの中で終わっています。新しい形を足すときに変えるのは、見分けるところと、その形の型だけです。"
      />

      <StepFiles step="step-07-interfaces" />
    </GoPage>
  );
}
