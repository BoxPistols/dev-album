import type { ReactNode } from "react";
import CodeBlock from "@/components/CodeBlock";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import FixLab from "@/features/rust/FixLab";
import OwnershipStepper from "@/features/rust/OwnershipStepper";
import { FIXES } from "@/features/rust/fixes";
import { SCENES } from "@/features/rust/scenes";

function Code({ children }: { children: ReactNode }) {
  return (
    <code className="bg-muted px-1 py-0.5 rounded text-xs">{children}</code>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
        {title}
      </h2>
      <div className="space-y-4 text-muted-foreground leading-relaxed">
        {children}
      </div>
    </section>
  );
}

const APP_CODE = `let months = total_by_month(&rows);
let shops = total_by_shop(&rows);
let recurring = find_recurring(&rows);`;

export default function Move() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <span className="step-badge">STEP 2</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-4">
          所有権と移動
        </h1>
        <p className="text-lg text-muted-foreground mb-10 leading-relaxed">
          明細アプリは、読み込んだ明細を3つの集計で使い回します。
          JavaScriptなら配列を渡すだけですが、Rustでは「誰が値の持ち主か」を決めて渡します。
          その決まりを、図を1行ずつ進めながら確かめます。
        </p>

        <div className="space-y-14">
          <Section title="値には持ち主が1人いる">
            <p>
              Rustの値は、どれか1つの変数が持ち主（所有者）になります。持ち主の範囲が終わると、値は自動で片付きます。
            </p>
            <OwnershipStepper scene={SCENES.scope} />
          </Section>

          <Section title="代入すると持ち主が移る">
            <p>
              <Code>String</Code>
              のような値を別の変数に入れると、持ち主が移ります。これを移動（ムーブ）と呼びます。
              持ち主が2人いると、同じ場所を2回片付けてしまうためです。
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
              <Code>&</Code> を付けて貸します（借用）。
            </p>
            <OwnershipStepper scene={SCENES.callMove} />
            <OwnershipStepper scene={SCENES.callBorrow} />
          </Section>

          <FixLab fix={FIXES.call} />

          <Section title="アプリではこう使う">
            <p>
              明細アプリの本体から抜き出したコードです。どの集計も<Code>rows</Code>
              を借りるだけなので、同じ明細を続けて3回使えます。1つ目で渡してしまうと、2つ目の行でコンパイルが止まります。
            </p>
            <CodeBlock
              code={APP_CODE}
              language="rust"
              title="tutorials/rust/meisai/src/lib.rs（抜粋）"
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

          <PageSources path="/rust/ownership/move" />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
