import Quiz from "@/components/Quiz";
import ByteRuler from "@/features/rust/split/ByteRuler";
import SplitTracer from "@/features/rust/split/SplitTracer";
import { FIXES, RUNS, SNIPPETS } from "@/features/rust/split/data";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/course/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/course/ui/Terminal";
import {
  Bullets,
  Code,
  RanCode,
  Section,
  WriteCode,
} from "@/features/course/ui/parts";
import csvSource from "@tutorials/rust/step-05-split/src/csv.rs?raw";
import mainSource from "@tutorials/rust/step-05-split/src/main.rs?raw";
import sample from "@tutorials/rust/step-05-split/sample.csv?raw";

const FIRST_MAIN = `fn main() {
    let text = include_str!("../sample.csv");
    for line in text.lines() {
        println!("{:?}", line.split(',').collect::<Vec<_>>());
    }
}`;

const MODULES = [
  { ts: "export function splitLine", rust: "pub fn split_line" },
  { ts: 'import * as csv from "./csv"', rust: "mod csv;" },
  { ts: "csv.splitLine(line)", rust: "csv::split_line(line)" },
];

export default function Split() {
  return (
    <RustPage
      path="/rust/model/split"
      title="CSVの1行を分ける"
      lead="カードの明細は、カンマで区切った文字のファイル（CSV）です。1行を、日付・店名・金額の3つに分けます。"
      goal={{
        before: "1つの支払いの、1年分の額を計算する",
        after: "明細のファイルを列に分ける。店名にカンマがあっても崩れない",
      }}
    >
      <Section title="明細のファイルを置く">
        <p>
          <Code>Cargo.toml</Code>
          と同じ場所に、小さな明細を作ります。3件目の店名には、カンマが入っています。値の中にカンマがあるとき、CSVでは値を
          <Code>"</Code>で囲みます。
        </p>
        <WriteCode file="sample.csv" action="新しいファイル" code={sample} />
      </Section>

      <Section title="カンマで分けるだけでは足りない">
        <p>
          まず、カンマで分けて表示してみます。<Code>include_str!</Code>
          は、ファイルの中身を、コンパイルするときにプログラムへ埋め込みます。
        </p>
        <WriteCode
          file="src/main.rs"
          action="全体を書き換える"
          code={FIRST_MAIN}
        />
        <Terminal run={RUNS.comma} />
        <p>
          3件目が4つに分かれました。店名の途中のカンマでも区切ったためです。
        </p>
        <Bullets>
          <li>
            <Code>collect::&lt;Vec&lt;_&gt;&gt;()</Code>
            は、分けた文字列を1つの<Code>Vec</Code>に集めます。
            <Code>::&lt;…&gt;</Code>は集める先の型で、中の<Code>_</Code>
            は、中身の型をコンパイラーに決めさせる印です。
          </li>
          <li>
            <Code>{"{:?}"}</Code>
            で表示すると、文字列が<Code>"</Code>
            で囲まれ、どこで分かれたかが分かります。
          </li>
        </Bullets>
      </Section>

      <Section title="1文字ずつ見て分ける">
        <p>
          そこで、<Code>"</Code>
          で囲まれている間は、カンマを区切りにしないことにします。文字を1つずつ見て、いま囲みの中か外かを覚えておきます。
        </p>
        <SplitTracer />
        <p>
          <Code>match</Code>は、値がどれに当てはまるかを上から順に調べます。
          <Code>_</Code>は、ここまでに書いた以外の全部です。新しいファイル
          <Code>src/csv.rs</Code>に書きます。
        </p>
        <WriteCode file="src/csv.rs" action="新しいファイル" code={csvSource} />
        <p>
          <Code>'</Code>で囲むと1文字（<Code>char</Code>）、<Code>"</Code>
          で囲むと文字列です。TypeScriptと違い、1文字ずつ比べる
          <Code>match c</Code>では<Code>'</Code>を使います。
          <Code>'"'</Code>は、<Code>"</Code>という1文字です。次の演習の
          <Code>'0'..='9'</Code>は、0から9までの文字です。
        </p>
        <p>
          引数の<Code>&str</Code>は、借りて読むだけの文字列です。返す
          <Code>Vec&lt;String&gt;</Code>
          は、この関数が新しく作り、持ち主ごと呼び出し元に渡します。最後の行の
          <Code>cells</Code>
          のように、セミコロンを付けずに書いた値が戻り値になります。
        </p>
      </Section>

      <FixLab fix={FIXES.match} />

      <Section title="文字は、番号ではなく順番に取り出す">
        <p>
          <Code>line[0]</Code>
          のように番号で1文字を取る書き方は、Rustではコンパイルエラーになります。文字によってバイトの数が違い、番号だけでは文字の区切りが決まらないためです。
          <Code>chars()</Code>を使うと、1文字ずつ順に受け取れます。
        </p>
        <ByteRuler />
        <RanCode title="店名の長さを2通りで数える" snippet={SNIPPETS.length} />
      </Section>

      <Section title="別のファイルの関数を呼ぶ">
        <p>
          <Code>csv.rs</Code>の関数を、<Code>main.rs</Code>
          から呼びます。TypeScriptの書き方と並べると、こうなります。
        </p>
        <Compare pairs={MODULES} />
        <p>
          <Code>import</Code>と違い、<Code>mod csv;</Code>
          を書くのは、アプリの中で1か所だけです。<Code>csv.rs</Code>
          をアプリに加える行だからです。
        </p>
        <WriteCode
          file="src/main.rs"
          action="全体を書き換える"
          code={mainSource}
        />
        <Terminal run={RUNS.quoted} />
        <p>どの行も3つに分かれ、店名のカンマも残りました。</p>
      </Section>

      <Quiz
        question="囲みの中（quotedがtrue）でカンマを読んだとき、split_lineはどう動く？"
        options={[
          { label: "カンマをcellの後ろに足す", correct: true },
          { label: "そこまでをcellsに入れて、次の列に移る" },
          { label: "カンマを読み飛ばす" },
        ]}
        explanation="',' if !quotedの行は、囲みの外のときだけ当てはまります。囲みの中のカンマは_の行に進み、店名の一部としてcellに残ります。"
      />

      <StepFiles step="step-05-split" />
    </RustPage>
  );
}
