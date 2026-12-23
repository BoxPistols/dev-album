import Quiz from "@/components/Quiz";
import { excerpt, rustItem } from "@/features/rust/core/rust-source";
import HeaderChecker from "@/features/rust/result/HeaderChecker";
import OptionToResult from "@/features/rust/result/OptionToResult";
import cardB from "@/features/rust/result/card-b.csv?raw";
import { FILES, FIXES, RUNS } from "@/features/rust/result/data";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/rust/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/rust/ui/Terminal";
import { Code, Section, WriteCode } from "@/features/rust/ui/parts";
import previousMain from "@tutorials/rust/step-07-option/src/main.rs?raw";
import csvSource from "@tutorials/rust/step-08-result/src/csv.rs?raw";
import mainSource from "@tutorials/rust/step-08-result/src/main.rs?raw";

/** 途中では、別のカードの明細を読む */
const mainForCardB = (source: string) =>
  rustItem(source, "fn main").replace("sample.csv", "card-b.csv");

const THROW = [
  {
    ts: "function parse(text: string): Statement",
    rust: "fn parse(text: &str) -> Result<Statement, ParseError>",
  },
  { ts: "try { … }", rust: "Ok(statement) => …" },
  { ts: "catch (error) { … }", rust: "Err(error) => …" },
];

const ENUM = [
  {
    ts: `type ParseError =
  | { kind: "empty" }
  | { kind: "missingColumn"; name: string };`,
    rust: `enum ParseError {
    Empty,
    MissingColumn(&'static str),
}`,
  },
];

export default function Result() {
  return (
    <RustPage
      path="/rust/errors/result"
      title="失敗の理由を伝える"
      lead="いまのコードは、1列目が日付、2列目が店名、3列目が金額と決めて読みます。見出しから必要な列を探し、足りないときは、その列の名前を伝えるようにします。"
      goal={{
        before: "列の順番が決まった明細だけを読む",
        after: "列の順番が違う明細も読む。列が足りなければ、その名前を伝える",
      }}
    >
      <Section title="列の順番が違うと、1件も読めない">
        <p>
          列の順番と名前は、カードによって違います。別のカードの明細を、
          <Code>sample.csv</Code>と同じ場所に作ります。
        </p>
        <WriteCode file="card-b.csv" action="新しいファイル" code={cardB} />
        <p>
          <Code>main</Code>が読むファイルを、この明細に変えて動かします。
        </p>
        <WriteCode
          file="src/main.rs"
          action="mainを置き換える"
          code={mainForCardB(previousMain)}
        />
        <Terminal run={RUNS.skipped} />
        <p>
          1列目を日付として読むので、どの行も飛ばされました。行番号だけでは、何を直せばよいかが伝わりません。
        </p>
      </Section>

      <Section title="見出しから列を探す">
        <p>
          見出しには、列の名前が書いてあります。日付・店名・金額にあたる名前を用意しておき、それを含む列を使います。
        </p>
        <HeaderChecker />
      </Section>

      <Section title="見つからないときは、理由を付けて返す">
        <p>
          列は、<Code>findIndex</Code>にあたる<Code>position</Code>
          で探します。見つからないと<Code>None</Code>
          が返りますが、どの列が無いのかは分かりません。<Code>ok_or</Code>
          で理由を付けて、<Code>Result</Code>に変えます。
        </p>
        <OptionToResult />
        <p>
          <Code>Result</Code>は、うまくいけば<Code>Ok(値)</Code>、失敗すれば
          <Code>Err(理由)</Code>になる型です。TypeScriptの<Code>throw</Code>
          と違い、失敗するかもしれないことが関数の型に出ます。呼ぶ側は、
          <Code>Err</Code>のときにどうするかを決めてから、中身を使います。
        </p>
        <Compare pairs={THROW} />
      </Section>

      <FixLab fix={FIXES.find} />

      <Section title="理由の型を作る">
        <p>
          明細を読めない理由は、「明細が空」と「必要な列が無い」の2つです。
          <Code>enum</Code>
          は、決まった種類のどれか1つになる型で、種類ごとに値を持てます。
        </p>
        <Compare pairs={ENUM} />
        <WriteCode
          file="src/csv.rs"
          action="先頭に足す"
          code={excerpt(csvSource, "use std::fmt", "use std::fmt")}
        />
        <WriteCode
          file="src/csv.rs"
          action="Statementの前に足す"
          code={[
            rustItem(csvSource, "pub enum ParseError"),
            rustItem(csvSource, "impl fmt::Display"),
          ].join("\n\n")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>use std::fmt;</Code>は、<Code>std::fmt</Code>を
            <Code>fmt</Code>と短く書くための行です。TypeScriptの
            <Code>import</Code>にあたります。
          </li>
          <li>
            <Code>impl fmt::Display for ParseError</Code>は、
            <Code>{"{error}"}</Code>のように表示するときの文を決めます。
            <Code>fn fmt</Code>の行は、いつもこの形です。
          </li>
          <li>
            <Code>write!</Code>は<Code>println!</Code>
            と同じ書き方で、画面ではなく<Code>f</Code>に書き込みます。
          </li>
          <li>
            <Code>&'static str</Code>
            は、プログラムに書いた文字列を借りる型です。プログラムが動いている間、ずっと使えます。
          </li>
        </ul>
      </Section>

      <Section title="列を探すコードを書く">
        <p>
          列の番号をまとめる型と、列の名前の一覧を足します。<Code>const</Code>
          は、プログラムの中で変わらない値です。<Code>let</Code>
          と違い、関数の外に書けて、型を省けません。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="parseの前に足す"
          code={excerpt(csvSource, "/// 日付・店名・金額が", "const YEN")}
        />
        <p>
          図と同じ順に、日付・店名・金額の列を探します。<Code>any</Code>
          は、どれか1つでも条件に合えば<Code>true</Code>を返します（
          <Code>some</Code>にあたる）。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="parseのあとに足す"
          code={[
            rustItem(csvSource, "fn find_columns"),
            rustItem(csvSource, "fn find_column("),
          ].join("\n\n")}
        />
        <p>
          <Code>parse</Code>
          は、日付の名前がある最初の行を見出しとして使います。カードの名前など、見出しの前にある行は読みません。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="parseを置き換える"
          code={rustItem(csvSource, "pub fn parse")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>return Err(…)</Code>は、そこで関数を終えて理由を返します。
          </li>
          <li>
            <Code>Vec&lt;&str&gt;</Code>と型を書くと、<Code>collect()</Code>
            が、分けた行をその型に集めます。
          </li>
          <li>
            <Code>skip(header + 1)</Code>
            は、見出しの行までを飛ばして、その次の行から読みます。
          </li>
        </ul>
        <p>
          <Code>read_row</Code>
          は、決まった番号の代わりに、見つけた番号で値を取り出します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="read_rowを置き換える"
          code={rustItem(csvSource, "fn read_row")}
        />
      </Section>

      <Section title="別のカードの明細を読む">
        <p>
          <Code>main</Code>で、<Code>Ok</Code>と<Code>Err</Code>に分けます。
        </p>
        <WriteCode
          file="src/main.rs"
          action="mainを置き換える"
          code={mainForCardB(mainSource)}
        />
        <Terminal run={RUNS.found} />
        <p>
          同じ明細から、3件を読めました。次に、<Code>card-b.csv</Code>
          の見出しの<Code>ご利用金額(円)</Code>を<Code>お支払い</Code>
          に書き換えて、もう一度動かします。
        </p>
        <Terminal run={RUNS.missing} />
        <p>
          足りない列の名前が出ました。確かめたら、見出しを元に戻し、
          <Code>main</Code>の<Code>card-b.csv</Code>を<Code>sample.csv</Code>
          に戻します。サンプルの明細の結果は、前のページと同じです。
        </p>
      </Section>

      <Quiz
        question="明細全体を読むparseはResultを、1行を読むread_rowはOptionを返す。read_rowがOptionで足りるのはなぜ？"
        options={[
          { label: "1行を読むだけなら、途中で失敗することが無いから" },
          {
            label: "呼ぶ側が残すのは行番号だけで、理由は使わないから",
            correct: true,
          },
          { label: "1行ごとに理由を返すと、プログラムが止まるから" },
        ]}
        explanation="合計の行のように、読まない行は明細にふつうにあります。parseは行番号だけを残すので、読めたかどうかが分かれば足ります。見出しの列が足りないときは、どの列かによって直すところが変わるので、理由も返します。"
      />

      <StepFiles step="step-08-result" files={FILES} />
    </RustPage>
  );
}
