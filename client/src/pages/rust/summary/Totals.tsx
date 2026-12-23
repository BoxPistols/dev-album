import Quiz from "@/components/Quiz";
import { rustItem } from "@/features/rust/core/rust-source";
import TotalsTracer from "@/features/rust/totals/TotalsTracer";
import { FIXES, PAIRS, RUNS } from "@/features/rust/totals/data";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/course/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import mainSource from "@tutorials/rust/step-10-totals/src/main.rs?raw";
import summarySource from "@tutorials/rust/step-10-totals/src/summary.rs?raw";

export default function Totals() {
  return (
    <RustPage
      path="/rust/summary/totals"
      title="月と店で合計する"
      lead="明細を読めるようになりました。いくつもの明細を1つにまとめ、月ごと・店ごとに、いくら使ったかを出します。"
      goal={{
        before: "自分の明細を読み、1件ずつ表示する",
        after: "月ごと・店ごとの合計を、見やすい順に出す",
      }}
    >
      <Section title="名前の付いた箱に足していく">
        <p>
          月ごとの合計なら「2026-10」、店ごとの合計なら「動画見放題」のように、名前の付いた箱を用意します。明細を1行ずつ読み、同じ名前の箱に金額を足します。
        </p>
        <TotalsTracer />
      </Section>

      <Section title="集計のファイルを作る">
        <p>
          図の動きを、新しいファイル<Code>src/summary.rs</Code>
          に書きます。月ごとも店ごとも、足し方は同じで、箱の名前だけが違います。そこで、名前を作る関数を
          <Code>key</Code>で受け取ります。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="新しいファイル"
          code={summarySource}
        />
        <p>
          TypeScriptの<Code>Map</Code>で書いたときと並べると、こうなります。
        </p>
        <Compare pairs={PAIRS} />
        <Bullets>
          <li>
            <Code>crate</Code>は、いま作っているアプリを指します。
            <Code>crate::csv::Row</Code>は、<Code>csv.rs</Code>の
            <Code>Row</Code>です。<Code>csv.rs</Code>は<Code>mod csv;</Code>
            でもう加えてあるので、<Code>summary.rs</Code>では
            <Code>use</Code>だけを書きます。
          </li>
          <li>
            <Code>impl Fn(&Row) -&gt; String</Code>
            は、「行を借りて、文字列を返す関数」なら何でも受け取る型です。
          </li>
          <li>
            <Code>or_insert(0)</Code>は、箱の中の数を<Code>&mut</Code>
            で貸します。数そのものに足すので、前に<Code>*</Code>を付けます。
          </li>
          <li>
            <Code>Map</Code>は入れた順、<Code>BTreeMap</Code>
            は名前の順に並びます。<Code>2026-10</Code>
            の形なら、名前の順が古い月からの順になります。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.key} />

      <Section title="明細をまとめて集計する">
        <p>
          作った関数を<Code>src/main.rs</Code>から呼びます。まず、
          <Code>summary.rs</Code>を使うことを書きます。
        </p>
        <WriteCode
          file="src/main.rs"
          action="mod csv;のあとに足す"
          code="mod summary;"
        />
        <p>
          次に、読んだ明細を<Code>rows</Code>
          に集め、全部を読み終えてから集計します。
          <Code>rows.extend(statement.rows)</Code>は、TypeScriptの
          <Code>rows.push(...statement.rows)</Code>
          にあたります。行は複製せず、<Code>rows</Code>へ移します。
        </p>
        <WriteCode
          file="src/main.rs"
          action="runを置き換える"
          code={rustItem(mainSource, "fn run")}
        />
        <p>
          1件ずつ表示していた<Code>show</Code>と、全体を足していた
          <Code>total</Code>は使わなくなったので、消します。
        </p>
        <Terminal run={RUNS.totals} />
        <p>
          7月が多いのは、家電のひかりの18400円があるためです。明細が1か月ごとに分かれているときは、
          <Code>cargo run -- 10月.csv 11月.csv</Code>
          のように並べると、1つにまとめて集計します。
        </p>
      </Section>

      <Quiz
        question="年ごとの合計も出したくなった。total_byをそのまま使うには、何を渡す？"
        options={[
          { label: "年の数だけ用意した箱" },
          { label: "年ごとに分けておいた明細" },
          { label: "行から年の名前を作る関数", correct: true },
        ]}
        explanation="total_byは、渡した関数が返す名前の箱に足していきます。足し方は変えずに、名前の作り方だけを渡せば、分け方を増やせます。"
      />

      <StepFiles step="step-10-totals" />
    </RustPage>
  );
}
