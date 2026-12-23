import Quiz from "@/components/Quiz";
import { excerpt, rustItem } from "@/features/rust/core/rust-source";
import RowChecker from "@/features/rust/option/RowChecker";
import { FILES, FIXES, RUNS } from "@/features/rust/option/data";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/rust/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/rust/ui/Terminal";
import { Code, ReadCode, Section, WriteCode } from "@/features/rust/ui/parts";
import sample from "@tutorials/rust/step-07-option/sample.csv?raw";
import csvSource from "@tutorials/rust/step-07-option/src/csv.rs?raw";
import mainSource from "@tutorials/rust/step-07-option/src/main.rs?raw";

const VALUES = [
  {
    ts: "function readYen(cell: string): number | undefined",
    rust: "fn read_yen(cell: &str) -> Option<i64>",
  },
  { ts: "return 1290;", rust: "Some(1290)" },
  { ts: "return undefined;", rust: "None" },
];

const QUESTION = [
  {
    ts: `const yen = readYen(cell);
if (yen === undefined) return undefined;`,
    rust: "let yen = read_yen(cell)?;",
  },
];

export default function Option() {
  return (
    <RustPage
      path="/rust/errors/option"
      title="読めない行で止まらない"
      lead="実際の明細には、カンマ入りの金額や、最後の合計の行があります。読めない行があっても止まらず、残りを集計して、どの行を飛ばしたかを伝えるようにします。"
      goal={{
        before: "整った3件の明細を読む",
        after: "読めない行があっても止まらず、残りを集計して、行番号を伝える",
      }}
    >
      <Section title="本物に近い明細で動かす">
        <p>
          6か月分の明細に入れ替えます。金額にはカンマが入り、最後に合計の行があります。
        </p>
        {/* 行が多いので、枠の中でスクロールさせる */}
        <div className="[&_[role=region]]:max-h-80 [&_[role=region]]:overflow-y-auto">
          <WriteCode
            file="sample.csv"
            action="中身を入れ替える"
            code={sample}
          />
        </div>
        <p>前のページのコードのまま、動かします。</p>
        <Terminal run={RUNS.stopped} />
        <p>
          1件も表示されないまま止まりました。3行目の金額<Code>4,280</Code>
          にはカンマがあり、数にならないためです。
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>src/csv.rs:32:31</Code>は、止まったコードの場所です。金額の
            <Code>unwrap()</Code>を指しています。
          </li>
          <li>
            <Code>thread 'main'</Code>の後ろの番号は、動かすたびに変わります。
          </li>
        </ul>
      </Section>

      <Section title="「値が無い」を型で表す">
        <p>
          数にならないかもしれない金額は、<Code>Option&lt;i64&gt;</Code>
          という型で返します。数になれば<Code>Some(数)</Code>、ならなければ
          <Code>None</Code>です。
        </p>
        <Compare pairs={VALUES} />
        <p>
          <Code>Some(1290)</Code>は、<Code>1290</Code>
          とは別の型なので、そのままでは足し算に使えません。
          <Code>None</Code>のときにどうするかを決めて、中身を取り出します。
        </p>
      </Section>

      <FixLab fix={FIXES.sum} />

      <Section title="1行を、順に調べる">
        <p>
          <Code>Option</Code>を返す関数の中では、<Code>?</Code>
          で取り出せます。<Code>None</Code>なら、そこで関数を終えて
          <Code>None</Code>を返します。
        </p>
        <Compare pairs={QUESTION} />
        <p>
          明細の1行は、店名・日付・金額の順に調べます。どれかが
          <Code>None</Code>なら、残りは調べずに、行も<Code>None</Code>
          になります。
        </p>
        <RowChecker />
        <p>
          この動きを書いていきます。まず、年と月が範囲の中のときだけ
          <Code>Month</Code>を作る関数です。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="impl Monthの中に足す"
          code={rustItem(csvSource, "pub fn new")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>2000..=2099</Code>は、2000から2099までの範囲です。
            <Code>contains</Code>で、その中に入るかを調べます。
          </li>
          <li>
            <Code>self</Code>を受け取らない関数は、
            <Code>Month::new(2026, 9)</Code>のように、型の名前から呼びます。
          </li>
        </ul>
        <p>次に、日付と金額を読む関数です。</p>
        <WriteCode
          file="src/csv.rs"
          action="split_lineの前に足す"
          code={[
            rustItem(csvSource, "fn read_month"),
            rustItem(csvSource, "fn read_yen"),
          ].join("\n\n")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>split(|c: char| !c.is_ascii_digit())</Code>
            は、数字でない文字で分けます。<Code>|c: char|</Code>
            は、アロー関数の<Code>(c) =&gt;</Code>にあたります。
          </li>
          <li>
            <Code>ok()</Code>は、<Code>parse()</Code>の結果を
            <Code>Option</Code>に変えます。
          </li>
          <li>
            <Code>replace([…], "")</Code>は、並べた文字をすべて取り除きます。
          </li>
        </ul>
        <p>
          <Code>read_row</Code>は、この2つを使う形に直します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="read_rowを置き換える"
          code={rustItem(csvSource, "fn read_row")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>cells.get(1)</Code>は、その番号の列が無ければ
            <Code>None</Code>になります。<Code>cells[1]</Code>
            と書くと、そこでプログラムが止まります。
          </li>
          <li>
            <Code>cells.first()</Code>は、<Code>cells.get(0)</Code>
            と同じです。
          </li>
          <li>
            <Code>?</Code>
            が2つある行は、内側で列が無いとき、外側で値を読めないときに、関数を終えます。
          </li>
          <li>
            <Code>trim()</Code>は借りた文字列を返すので、
            <Code>to_string()</Code>で、<Code>Row</Code>
            が持つ文字列にします。
          </li>
        </ul>
      </Section>

      <Section title="飛ばした行の番号を残す">
        <p>
          明細の全体を読む関数<Code>parse</Code>を足します（数に変える
          <Code>.parse()</Code>とは別のものです）。読めた行は
          <Code>rows</Code>に、読めない行は番号を<Code>skipped</Code>
          に入れます。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="read_rowの前に足す"
          code={[
            rustItem(csvSource, "pub struct Statement"),
            rustItem(csvSource, "pub fn parse"),
          ].join("\n\n")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>match</Code>は、<Code>Some(row)</Code>
            に当てはまると、中身を<Code>row</Code>として取り出します。
          </li>
          <li>
            <Code>enumerate()</Code>
            は、0から始まる番号を付けます。行番号は1から数えるので、
            <Code>index + 1</Code>を入れます。
          </li>
          <li>
            <Code>usize</Code>は、番号や個数に使う、0以上の整数の型です。
          </li>
        </ul>
        <p>
          <Code>split_line</Code>は、<Code>csv.rs</Code>
          の中だけで使うようになったので、<Code>pub</Code>を外します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="split_lineのpubを外す"
          code={excerpt(csvSource, "fn split_line", "fn split_line")}
        />
        <p>
          <Code>main</Code>は、読んだ結果を<Code>show</Code>
          に渡すだけにします。<Code>total</Code>は、前のページのままです。
        </p>
        <WriteCode
          file="src/main.rs"
          action="mainを置き換える"
          code={[
            rustItem(mainSource, "fn main"),
            rustItem(mainSource, "fn show"),
          ].join("\n\n")}
        />
        <Terminal run={RUNS.skipped} />
        <ReadCode
          title="結果の最後の2行"
          code={RUNS.skipped.output.split("\n").slice(-2).join("\n")}
          language="text"
        />
        <p>
          止まらずに30件を集計し、32行目を飛ばしたことも伝わりました。32行目は、合計の行です。そこに書かれた
          <Code>107,250</Code>と、計算した合計が同じになっています。
        </p>
      </Section>

      <Quiz
        question="最後の合計の行は、店名が空です。この行をread_rowに渡したとき、金額の「107,250」はどうなる？"
        options={[
          { label: "数に変えたあとで、捨てられる" },
          { label: "調べないまま、関数が終わる", correct: true },
          { label: "0円の支払いとして、足される" },
        ]}
        explanation="read_rowは、店名から調べます。店名が空なので、そこでNoneを返し、日付と金額には進みません。parseはNoneを受け取り、行番号をskippedに入れて、次の行へ進みます。"
      />

      <StepFiles step="step-07-option" files={FILES} />
    </RustPage>
  );
}
