import Quiz from "@/components/Quiz";
import BorrowPairs from "@/features/rust/borrow/BorrowPairs";
import BorrowTimeline from "@/features/rust/borrow/BorrowTimeline";
import { FIXES, SNIPPETS } from "@/features/rust/borrow/data";
import { SCENES } from "@/features/rust/borrow/scenes";
import { excerpt } from "@/features/rust/core/rust-source";
import Compare from "@/features/rust/ui/Compare";
import PairTable from "@/features/rust/ui/PairTable";
import FixLab from "@/features/rust/ui/FixLab";
import OwnershipStepper from "@/features/rust/ui/OwnershipStepper";
import RustPage from "@/features/rust/ui/RustPage";
import { Code, RanCode, ReadCode, Section } from "@/features/rust/ui/parts";
import libSource from "@tutorials/rust/meisai/src/lib.rs?raw";

const ADD = [
  { ts: "const rows = [990];", rust: "let mut rows = vec![990];" },
  {
    ts: "function add(list: number[], yen: number)",
    rust: "fn add(list: &mut Vec<i64>, yen: i64)",
  },
  { ts: "add(rows, 7700);", rust: "add(&mut rows, 7700);" },
];

const METHODS = [
  excerpt(libSource, "/// 明細を1つ足す", "pub fn add"),
  excerpt(libSource, "/// 足した明細を集計し", "pub fn report"),
].join("\n\n");

export default function Borrow() {
  return (
    <RustPage
      path="/rust/ownership/borrow"
      title="借用の決まり"
      lead="前のページの借用は、値を読むだけの貸し方でした。このページでは、明細を足すために書き換える貸し方と、2つを同時に使える組み合わせを確かめます。"
    >
      <Section title="読む貸し方は、いくつでも">
        <p>
          <Code>&</Code>
          で貸した値は、読むだけです。中身が変わらないので、同時に何か所へでも貸せます。
        </p>
        <OwnershipStepper scene={SCENES.read} />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>vec![990, 7700]</Code>は、JavaScriptの配列にあたる
            <Code>Vec</Code>を作ります。
          </li>
          <li>
            <Code>{"{}"}</Code>と<Code>{"{:?}"}</Code>
            の場所には、後ろに書いた値が順に入ります。
          </li>
          <li>
            <Code>{"{:?}"}</Code>は、並んだ値をまとめて出すときに使います。
          </li>
        </ul>
      </Section>

      <Section title="書き換える貸し方は、1つだけ">
        <p>
          関数に明細を足してもらうときは、<Code>&mut</Code>
          を付けて貸します。書き換える貸し方は、同時に1つだけです。
        </p>
        <OwnershipStepper scene={SCENES.write} />
        <Compare pairs={ADD} />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>let mut</Code>は、あとから書き換える変数の印です。
          </li>
          <li>
            JavaScriptの<Code>const</Code>は配列の中身を変えられますが、Rustの
            <Code>let</Code>は、<Code>mut</Code>
            を付けないと中身も変えられません。
          </li>
          <li>
            <Code>i64</Code>は整数の型で、<Code>Vec&lt;i64&gt;</Code>
            は整数が並んだ<Code>Vec</Code>の型です。
          </li>
          <li>
            呼び出す行にも<Code>&mut</Code>
            を書くので、その行を見るだけで<Code>rows</Code>
            が書き換わると分かります。
          </li>
        </ul>
      </Section>

      <FixLab fix={FIXES.add} />

      <Section title="読んでいる間は、書き換えられない">
        <p>
          借用は、借りた行から、最後に使う行まで続きます。先頭の金額を借りたまま、1件足してみます。
        </p>
        <BorrowTimeline />
        <p>
          メッセージの<Code>immutable borrow</Code>は読む借用、
          <Code>mutable borrow</Code>は書き換える借用です。
          <Code>later used here</Code>
          が指す行まで、読む借用が続いています。
        </p>
        <p>
          <Code>push</Code>
          は、入る場所が足りないと、中身を別の場所へ移すことがあります。移したあとの
          <Code>first</Code>
          は、もう無い場所を指すことになります。そこで、実際に移すかどうかによらず、借用が重なった時点でコンパイルが止まります。
        </p>
        <p>2つの借用を同時に使える組み合わせは、次のとおりです。</p>
        <BorrowPairs />
      </Section>

      <Section title="文字列とVecは、中身だけを借りる">
        <p>
          読むだけの引数は、下の表の右の型で受け取ります。<Code>Row</Code>
          は、あとのページで作る明細1件の型です。
        </p>
        <PairTable
          heads={["持っている型", "借りて読む型"]}
          pairs={[
            ["String", "&str"],
            ["Vec<i64>", "&[i64]"],
            ["Vec<Row>", "&[Row]"],
          ]}
        />
        <p>
          <Code>&[i64]</Code>
          は、並んだ値の全体か一部を借りる型で、スライスと呼びます。同じ関数に、全部の支払いも、一部の支払いも渡せます。
        </p>
        <RanCode title="店の支払いを表示する" snippet={SNIPPETS.slice} />
        <p>
          <Code>&rows[..2]</Code>は、先頭の2件を借ります。JavaScriptの
          <Code>rows.slice(0, 2)</Code>と違い、写しは作りません。
        </p>
      </Section>

      <Section title="アプリではこう使う">
        <p>
          明細アプリの本体から、関数の1行目を抜き出しました。明細を足す
          <Code>add</Code>は<Code>&mut self</Code>、集計する
          <Code>report</Code>は<Code>&self</Code>です。<Code>self</Code>
          は、TypeScriptの<Code>this</Code>にあたります。
        </p>
        <ReadCode title="src/lib.rs（抜粋）" code={METHODS} />
        <p>
          ファイルから読んだ文字は、読むだけなので<Code>&str</Code>
          で受け取ります。<Code>-&gt;</Code>
          の後ろの戻り値の型は、あとのページで扱います。
        </p>
      </Section>

      <Quiz
        question="rowsを読む借用が2つ続いている間に、できることはどれ？"
        options={[
          { label: "rowsに新しい支払いを1件足す" },
          { label: "rowsを読む借用をもう1つ作る", correct: true },
          { label: "rowsの値を、別の変数へ移す" },
        ]}
        explanation="読む借用は、同時にいくつでも作れます。1件足すのは書き換える借用なので、読む借用とは重ねられません。貸している間は、別の変数へ移すこともできません。"
      />
    </RustPage>
  );
}
