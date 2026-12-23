import Quiz from "@/components/Quiz";
import { rustItem } from "@/features/rust/core/rust-source";
import ParseLab from "@/features/rust/struct/ParseLab";
import RowMapper from "@/features/rust/struct/RowMapper";
import { FILES, FIXES, RUNS } from "@/features/rust/struct/data";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/rust/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/rust/ui/Terminal";
import { Code, Section, WriteCode } from "@/features/rust/ui/parts";
import csvSource from "@tutorials/rust/step-06-struct/src/csv.rs?raw";
import mainSource from "@tutorials/rust/step-06-struct/src/main.rs?raw";

const TYPES = [
  {
    ts: `interface Row {
  month: Month;
  shop: string;
  yen: number;
}`,
    rust: `struct Row {
    month: Month,
    shop: String,
    yen: i64,
}`,
  },
  {
    ts: "const month: Month = { year: 2026, month: 9 };",
    rust: "let month = Month { year: 2026, month: 9 };",
  },
];

export default function Struct() {
  return (
    <RustPage
      path="/rust/model/struct"
      title="明細の型を作る"
      lead="1行を3つの文字列に分けましたが、文字列のままでは足し算になりません。月・店名・金額を持つ型に入れて、合計を出します。"
      goal={{
        before: "明細のファイルを、文字の列に分ける",
        after: "1行を、月・店名・金額を持つ型にして、合計を出す",
      }}
    >
      <Section title="3つの列を、1つの型にする">
        <p>
          分けた列は、どれも文字列です。年・月・金額は数に変え、店名は文字列のまま、1つの
          <Code>Row</Code>にまとめます。
        </p>
        <RowMapper />
      </Section>

      <Section title="型を書く">
        <p>
          名前を付けた値をまとめて、<Code>struct</Code>
          で1つの型にします。TypeScriptの<Code>interface</Code>
          は形の説明だけで、動くときには残りません。<Code>struct</Code>
          は、値そのものの作りを決めます。
        </p>
        <Compare pairs={TYPES} />
        <WriteCode
          file="src/csv.rs"
          action="split_lineの前に足す"
          code={[
            rustItem(csvSource, "pub struct Row"),
            rustItem(csvSource, "pub struct Month"),
          ].join("\n\n")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>pub</Code>は、ほかのファイルから使える印です。
            <Code>Month</Code>の<Code>year</Code>と<Code>month</Code>
            には付けていないので、<Code>csv.rs</Code>の外からは触れません。
          </li>
          <li>
            <Code>#[derive(Debug)]</Code>を付けると、<Code>{"{:?}"}</Code>
            で中身を表示できます。
          </li>
          <li>
            <Code>Clone, Copy</Code>
            を付けると、数と同じように、渡しても移動せずにコピーされます。小さい型に付けます。
          </li>
        </ul>
        <p>
          <Code>impl</Code>
          の中に書いた関数は、その型に付きます。クラスのメソッドにあたります。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="split_lineの前に足す"
          code={rustItem(csvSource, "impl Month")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>self</Code>は、メソッドを呼び出した値です。
            <Code>row.month.label()</Code>なら<Code>row.month</Code>
            を指します。JavaScriptの<Code>this</Code>にあたります。
          </li>
          <li>
            <Code>format!</Code>は、<Code>println!</Code>
            と同じ書き方で、表示する代わりに文字列を返します。
          </li>
          <li>
            <Code>{"{:02}"}</Code>は、2桁になるよう、前を0で埋めます。
            <Code>9</Code>は<Code>09</Code>になります。
          </li>
        </ul>
      </Section>

      <Section title="文字列を数にする">
        <p>
          <Code>parse()</Code>は、文字列を数に変えます。<Code>unwrap()</Code>
          は、うまくいったとして中身を取り出し、失敗していたら、そこでプログラムを止めます。
        </p>
        <ParseLab />
        <p>
          この2つを使って、分けた列から<Code>Row</Code>を作る関数を書きます。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="split_lineの前に足す"
          code={rustItem(csvSource, "pub fn read_row")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>split('/')</Code>は<Code>/</Code>で分け、<Code>next()</Code>
            は、前から1つずつ取り出します。
          </li>
          <li>
            <Code>parse()</Code>でどの型の数にするかは、入れる場所の型（
            <Code>year: u16</Code>など）から決まります。
          </li>
          <li>
            <Code>cells</Code>は借りているだけなので、店名は<Code>clone()</Code>
            で複製して持ちます。
          </li>
        </ul>
      </Section>

      <Section title="合計を出す">
        <p>
          1行ずつ<Code>Row</Code>にして<Code>Vec</Code>
          に集め、表示してから合計します。
        </p>
        <WriteCode
          file="src/main.rs"
          action="全体を書き換える"
          code={mainSource}
        />
        <Terminal run={RUNS.total} />
        <p>3件の合計が出ました。</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>for row in &rows</Code>は、明細を借りて1件ずつ見ます。
            <Code>&</Code>を付けないと持ち主が移り、そのあとの
            <Code>rows.len()</Code>で使えません。
          </li>
          <li>
            <Code>{"{:>6}"}</Code>は、6文字の幅で右にそろえます。
          </li>
          <li>
            <Code>let mut sum</Code>に、<Code>+=</Code>で1件ずつ足します。
          </li>
        </ul>
        <p>
          いまの<Code>read_row</Code>は、<Code>1,290</Code>
          のような金額を読むと止まります。次のページで、止まらない形に直します。
        </p>
      </Section>

      <FixLab fix={FIXES.label} />

      <Quiz
        question="金額の型を、0以上の数だけが入るu32に変えました。返金の「-1290」の行を読むと、どうなる？"
        options={[
          { label: "0円として読み、次の行へ進む" },
          { label: "その行で、プログラムが止まる", correct: true },
          { label: "符号を外し、1290円として読む" },
        ]}
        explanation="0以上の数しか入らない型なので、「-1290」のparse()は失敗します。read_rowはunwrap()で中身を取り出しているため、そこで止まります。"
      />

      <StepFiles step="step-06-struct" files={FILES} />
    </RustPage>
  );
}
