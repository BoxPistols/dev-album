import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import { excerpt, goItem } from "@/features/go/core/go-source";
import ReasonTracer from "@/features/go/errors/ReasonTracer";
import { FIXES, RUNS } from "@/features/go/errors/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import errorsSource from "@tutorials/go/step-08-errors/errors.go?raw";
import feedSource from "@tutorials/go/step-08-errors/feed.go?raw";
import mainSource from "@tutorials/go/step-08-errors/main.go?raw";
import brokenSource from "@tutorials/go/step-08-errors/samples/broken.xml?raw";
import pageSource from "@tutorials/go/step-08-errors/samples/page.xml?raw";
import sitesText from "@tutorials/go/step-08-errors/sites.txt?raw";

const PAIRS = [
  { ts: 'new Error("…")', go: 'errors.New("…")' },
  {
    ts: 'new Error("…", { cause: err })',
    go: 'fmt.Errorf("…: %w", err)',
  },
  { ts: "err === notFeed", go: "errors.Is(err, errNotFeed)" },
  {
    ts: "err instanceof SyntaxError",
    go: "errors.AsType[*xml.SyntaxError](err)",
  },
];

export default function Errors() {
  return (
    <GoPage
      path="/go/types/errors"
      title="読めないサイトで止まらない"
      lead="お気に入りが増えると、閉じたサイトや、書き方の崩れたフィードも混ざります。読めない理由を表示して、残りのサイトを続けて読みます。"
      goal={{
        before: "1つでも読めないと、そこで止まる",
        after: "読めない理由を表示して、残りを続ける",
      }}
    >
      <Section title="いまは、1つ読めないと止まる">
        <p>
          <Code>sites.txt</Code>に、読めないサイトを3つ混ぜます。
          <Code>closed.xml</Code>は、わざと作りません。
        </p>
        <WriteCode
          file="sites.txt"
          action="全体を書き換える"
          code={sitesText.trimEnd()}
        />
        <WriteCode
          file="samples/broken.xml"
          action="新しいファイル。途中で切れたまま保存する"
          code={brokenSource.trimEnd()}
        />
        <WriteCode
          file="samples/page.xml"
          action="新しいファイル"
          code={pageSource.trimEnd()}
        />
        <Terminal run={RUNS.stopped} />
        <p>
          2つ目で止まり、その後ろのサイトは読まれませんでした。理由も英語のままです。
        </p>
      </Section>

      <Section title="エラーの中身を調べる">
        <p>
          <Code>error</Code>
          は、文を返す<Code>Error()</Code>
          を持つインターフェースです。エラーは、別のエラーを中に包めます。包みの中まで調べると、何が起きたかを見分けられます。
        </p>
        <ReasonTracer />
        <Bullets>
          <li>
            <Code>errors.Is</Code>
            は、決まったエラーと同じものが、中に入っているかを調べます。
          </li>
          <li>
            <Code>errors.AsType</Code>
            は、ある型のエラーを取り出します。取り出した値から、行番号などを使えます。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.is} />

      <Section title="理由を、画面に出す文にする">
        <WriteCode
          file="errors.go"
          action="全体を書き換える"
          code={errorsSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>type charsetError string</Code>
            は、文字列から作った、別の型です。<Code>Error()</Code>
            を付けたので、エラーとして返せます。
          </li>
          <li>
            <Code>errors.AsType</Code>
            は、Go
            1.26で入った書き方です。それより前のコードでは、変数を用意して
            <Code>errors.As(err, &target)</Code>と書きます。
          </li>
        </Bullets>
        <p>
          <Code>encoding/xml</Code>
          は、UTF-8のフィードだけを読みます。ほかの文字コードなら
          <Code>charsetError</Code>
          を返すように、文字コードを変える関数を渡しておきます。
        </p>
        <WriteCode
          file="feed.go"
          action="parseFeedの、dec.Entityの下に足す"
          code={excerpt(feedSource, "dec.CharsetReader", "\t}")}
        />
        <p>
          Shift_JISやEUC-JPのフィードを読むには、標準ライブラリの外の部品が要ります。この講座では扱わず、理由を表示します。
        </p>
      </Section>

      <Section title="残りを続ける">
        <p>
          サイトが読めないときは、理由を表示して<Code>continue</Code>
          で次へ進みます。お気に入りの一覧そのものが読めないときは、続けられないので、言葉を足して返します。
        </p>
        <WriteCode
          file="main.go"
          action="runを置き換える"
          code={goItem(mainSource, "func run()")}
        />
        <Terminal run={RUNS.reasons} />
        <p>
          壊れている行の番号は、ファイルの最後に改行があるかどうかで、1つ変わります。
        </p>
        <p>
          最後の写真帖まで読めました。<Code>%w</Code>
          は、エラーを包む印です。<Code>%v</Code>
          でも文は同じになりますが、包まれないので、
          <Code>errors.Is</Code>で中を調べられません。
        </p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
        <p>
          Goにも、その場でプログラムを止める<Code>panic</Code>
          があります。使うのは、コードの間違いのときです。サイトが閉じている、ファイルが無いといった、起こりうることは
          <Code>error</Code>で返します。
        </p>
      </Section>

      <Quiz
        question="サイトを1つ足したら「XMLの宣言がEUC-JP」だった。画面には何が出る？"
        options={[
          { label: "何も出ずに、そのサイトが消える" },
          {
            label: "文字コードがEUC-JPのフィードは読めません、と出る",
            correct: true,
          },
          { label: "文字の化けた題名が並ぶ" },
        ]}
        explanation="宣言がUTF-8でなければ、CharsetReaderが呼ばれ、文字コードの名前を持つcharsetErrorが返ります。reasonがその名前を取り出して、文に入れます。"
      />

      <StepFiles step="step-08-errors" />
    </GoPage>
  );
}
