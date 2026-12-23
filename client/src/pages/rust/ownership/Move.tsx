import Quiz from "@/components/Quiz";
import MessageParts from "@/features/rust/move/MessageParts";
import { FIXES } from "@/features/rust/move/data";
import { SCENES } from "@/features/rust/move/scenes";
import { excerpt } from "@/features/rust/core/rust-source";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/course/ui/FixLab";
import OwnershipStepper from "@/features/rust/ui/OwnershipStepper";
import RustPage from "@/features/rust/ui/RustPage";
import { Bullets, Code, ReadCode, Section } from "@/features/course/ui/parts";
import libSource from "@tutorials/rust/meisai/src/lib.rs?raw";

const FIRST_CODE = [
  { ts: "function main() { … }", rust: "fn main() { … }" },
  { ts: 'const shop = "喫茶";', rust: 'let shop = String::from("喫茶");' },
  { ts: "console.log(`${shop}`);", rust: 'println!("{shop}");' },
];

const LIST_CODE = [
  {
    ts: "const rows = [990, 300, 1280];",
    rust: "let rows = vec![990, 300, 1280];",
  },
  {
    ts: `function total(yen: number[]): number {
  return yen.reduce((a, b) => a + b, 0);
}`,
    rust: `fn total(yen: Vec<i64>) -> i64 {
    yen.iter().sum()
}`,
  },
  {
    ts: "console.log(`${rows.length}件`);",
    rust: 'println!("{}件", rows.len());',
  },
];

export default function Move() {
  return (
    <RustPage
      path="/rust/ownership/move"
      title="所有権と移動"
      lead={
        <>
          明細アプリは、読み込んだ明細をいくつもの集計で使い回します。JavaScriptなら配列を渡すだけですが、Rustでは「誰が値の持ち主か」を決めて渡します。その決まりを、図を1行ずつ進めながら確かめます。
        </>
      }
    >
      <Section title="値には持ち主が1人いる">
        <p>
          Rustの値は、どれか1つの変数が持ち主（所有者）になります。持ち主の範囲が終わると、値は自動で片付きます。JavaScriptは、使い終わった値を、動かしている間に探して片付けます。Rustは、片付ける行が先に決まるので、その仕組みが要りません。
        </p>
        <OwnershipStepper
          scene={SCENES.scope}
          hint="「次の行へ」を押すと、その行を動かしたあとの、変数と値のつながりが分かります。"
        />
        <Compare pairs={FIRST_CODE} />
        <Bullets>
          <li>
            <Code>fn main</Code>は、動かすと最初に呼ばれる関数です。
          </li>
          <li>
            <Code>String::from("喫茶")</Code>
            は、持ち主のある文字列を作ります。<Code>::</Code>
            は、型の名前から関数を呼ぶ書き方です。
          </li>
        </Bullets>
      </Section>

      <Section title="代入すると持ち主が移る">
        <p>
          <Code>String</Code>
          のような値を別の変数に入れると、持ち主が移ります。これを移動（ムーブ）と呼びます。持ち主が2人いると、同じ場所を2回片付けてしまうためです。
        </p>
        <OwnershipStepper scene={SCENES.move} />
      </Section>

      <Section title="移動しない値もある">
        <p>整数や真偽値は、移動ではなくコピーされます。</p>
        <OwnershipStepper scene={SCENES.copy} />
        <p>
          <Code>"喫茶"</Code>
          とだけ書いた文字列は、プログラムに書いた文字を指すだけなので、整数と同じようにコピーされます。
        </p>
        <p>
          文字列を2つに増やしたいときは、<Code>clone()</Code>
          と書いて複製します。
        </p>
        <OwnershipStepper scene={SCENES.clone} />
        <p>
          読むだけなら、複製しなくても、<Code>&</Code>
          を付けて借りられます（借用）。持ち主は変わりません。
          <Code>println!</Code>は、<Code>&</Code>
          を付けなくても、値を借りて表示します。
        </p>
      </Section>

      <Section title="エラーのメッセージを読む">
        <p>
          持ち主の決まりに合わないコードは、動かす前に、コンパイラーが止めます。メッセージは英語ですが、見るところは決まっています。次の演習に出てくるメッセージで見てみます。
        </p>
        <MessageParts />
      </Section>

      <FixLab fix={FIXES.move} />

      <Section title="関数に渡すときも同じ">
        <p>
          引数に渡すと、持ち主は関数の中へ移ります。読ませるだけなら、
          <Code>&</Code>を付けて貸します。
        </p>
        <OwnershipStepper scene={SCENES.callMove} />
        <p>
          貸すときは、受け取る側の型も変わります。<Code>&str</Code>
          は、文字列を借りて読む型です。
        </p>
        <OwnershipStepper scene={SCENES.callBorrow} />
        <p>次の演習では、いくつもの金額を並べて、関数に渡します。</p>
        <Compare pairs={LIST_CODE} />
        <Bullets>
          <li>
            <Code>i64</Code>は整数の型です。<Code>&[i64]</Code>は、
            <Code>Vec&lt;i64&gt;</Code>を借りて読む型です。
          </li>
          <li>
            関数の最後に、<Code>;</Code>を付けずに書いた値が、戻り値になります。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.call} />

      <Section title="アプリではこう使う">
        <p>
          明細アプリの本体から抜き出したコードです。<Code>self</Code>
          は、TypeScriptの<Code>this</Code>にあたります。
          <Code>rows</Code>
          は明細を借りたもので、どの集計にも同じものを渡せます。明細の持ち主が移ってしまうと、2つ目の集計でコンパイルが止まります。
        </p>
        <ReadCode
          title="src/lib.rs（抜粋）"
          code={excerpt(libSource, "let rows", "shops:")}
        />
      </Section>

      <Quiz
        question="明細rowsを、画面に出す関数へ渡したあと、件数の表示でも使いたい。画面に出す関数は読むだけ。どう渡す？"
        options={[
          { label: "show(rows)" },
          { label: "show(&rows)", correct: true },
          { label: "show(rows.clone())" },
        ]}
        explanation="読むだけの関数には貸します。show(rows)では持ち主が移り、あとでrowsを使えません。show(rows.clone())でも動きますが、読むためだけに明細を丸ごと複製します。"
      />
    </RustPage>
  );
}
