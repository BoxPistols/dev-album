import Quiz from "@/components/Quiz";
import { FIXES } from "@/features/rust/move/data";
import { SCENES } from "@/features/rust/move/scenes";
import { excerpt } from "@/features/rust/core/rust-source";
import FixLab from "@/features/rust/ui/FixLab";
import OwnershipStepper from "@/features/rust/ui/OwnershipStepper";
import RustPage from "@/features/rust/ui/RustPage";
import { Code, ReadCode, Section } from "@/features/rust/ui/parts";
import libSource from "@tutorials/rust/meisai/src/lib.rs?raw";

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
          Rustの値は、どれか1つの変数が持ち主（所有者）になります。持ち主の範囲が終わると、値は自動で片付きます。
        </p>
        <OwnershipStepper scene={SCENES.scope} />
      </Section>

      <Section title="代入すると持ち主が移る">
        <p>
          <Code>String</Code>
          のような値を別の変数に入れると、持ち主が移ります。これを移動（ムーブ）と呼びます。持ち主が2人いると、同じ場所を2回片付けてしまうためです。
        </p>
        <OwnershipStepper scene={SCENES.move} />
      </Section>

      <Section title="移動しない値もある">
        <p>
          整数や真偽値のように小さく大きさの決まった値は、移動ではなくコピーされます。
        </p>
        <OwnershipStepper scene={SCENES.copy} />
        <p>
          文字列を2つに増やしたいときは、<Code>clone()</Code>
          と書いて複製します。
        </p>
        <OwnershipStepper scene={SCENES.clone} />
      </Section>

      <FixLab fix={FIXES.move} />

      <Section title="関数に渡すときも同じ">
        <p>
          引数に渡すと、持ち主は関数の中へ移ります。読ませるだけなら、
          <Code>&</Code>を付けて貸します（借用）。
        </p>
        <OwnershipStepper scene={SCENES.callMove} />
        <OwnershipStepper scene={SCENES.callBorrow} />
      </Section>

      <FixLab fix={FIXES.call} />

      <Section title="アプリではこう使う">
        <p>
          明細アプリの本体から抜き出したコードです。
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
