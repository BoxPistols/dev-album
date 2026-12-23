import Quiz from "@/components/Quiz";
import { rustItem } from "@/features/rust/core/rust-source";
import TestBoard from "@/features/rust/tests/TestBoard";
import YearWalk from "@/features/rust/tests/YearWalk";
import { FILES, FIXES, PAIRS, RUNS } from "@/features/rust/tests/data";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/rust/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/rust/ui/Terminal";
import { Code, Section, WriteCode } from "@/features/rust/ui/parts";
import csvSource from "@tutorials/rust/step-12-tests/src/csv.rs?raw";
import summarySource from "@tutorials/rust/step-12-tests/src/summary.rs?raw";

const items = (source: string, starts: string[]) =>
  starts.map((start) => rustItem(source, start)).join("\n\n");

/** 年をまたぐテストだけを入れた、はじめのmod tests */
const FIRST_TEST = `#[cfg(test)]
mod tests {
    use super::*;

${items(summarySource, ["fn row(", "年をまたいで続く支払いを見つける("]).replace(/^(?=.)/gm, "    ")}
}`;

export default function Tests() {
  return (
    <RustPage
      path="/rust/summary/tests"
      title="テストで見落としを直す"
      lead="前のページのコードには、見落としが1つあります。先にテストを書いて確かめ、直してから、もう一度確かめます。"
      goal={{
        before: "毎月続いている支払いを見つける",
        after:
          "年をまたいで続く支払いも見つける。直したことを、いつでも確かめられる",
      }}
    >
      <Section title="先に、テストを1つ書く">
        <p>
          テストは、短い明細をコードの中に作り、結果が期待どおりかを比べる関数です。まず、結果を比べて表示できるように、
          <Code>Total</Code>と<Code>Recurring</Code>に<Code>derive</Code>
          を付けます。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="2つの型を置き換える"
          code={items(summarySource, [
            "pub struct Total",
            "pub struct Recurring",
          ])}
        />
        <p>
          次に、確かめたいことを1つ、テストにします。11月から翌年の1月まで続く支払いは、3か月と数えるはずです。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="末尾に足す"
          code={FIRST_TEST}
        />
        <Compare pairs={PAIRS} />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>#[cfg(test)]</Code>
            を付けた部分は、テストのときだけコンパイルします。アプリには入りません。
          </li>
          <li>
            <Code>mod tests</Code>は、テストを入れる囲みです。
            <Code>use super::*</Code>
            で、1つ外側の関数と型を使えるようにします。
          </li>
          <li>
            <Code>#[test]</Code>
            を付けた関数が、1つのテストになります。関数の名前は、日本語でも書けます。
          </li>
          <li>
            <Code>assert_eq!</Code>
            は、2つの値を比べます。違うと、両方を表示して失敗します。
          </li>
          <li>
            <Code>unwrap()</Code>
            で止まったときも、そのテストは失敗になります。テストの中では、使ってかまいません。
          </li>
        </ul>
      </Section>

      <Section title="動かすと、失敗する">
        <p>
          <Code>cargo test</Code>
          で動かします。かっこの中の番号と、かかった時間は、載せたものと違うことがあります。
        </p>
        <Terminal run={RUNS.failing} />
        <p>
          <Code>left</Code>が実際の結果、<Code>right</Code>
          がテストに書いた期待の結果です。3か月続いている支払いが、1件も見つかっていません。これが見落としです。
        </p>
      </Section>

      <Section title="年をまたぐと、途切れる">
        <p>
          続いた月は、<Code>previous</Code>
          で1か月ずつさかのぼって数えます。いまの<Code>previous</Code>
          は、月から1を引くだけです。1月の前は、0月になります。
        </p>
        <YearWalk />
        <p>
          年が明けて、1月や2月の明細まで渡すと、続いている支払いが結果から消えてしまいます。サンプルの明細は11月までなので、表に出ませんでした。
        </p>
      </Section>

      <Section title="1月の前を、前の年の12月にする">
        <p>
          <Code>previous</Code>
          を、1月のときだけ、前の年の12月を返すように直します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="previousを置き換える"
          code={rustItem(csvSource, "pub fn previous")}
        />
        <p>
          <Code>if</Code>は、選んだほうの値を返します。TypeScriptの
          <Code>条件 ? a : b</Code>にあたります。もう一度、テストを動かします。
        </p>
        <Terminal run={RUNS.fixed} />
        <p>2027-01の前が2026-12になり、3か月をたどれるようになりました。</p>
      </Section>

      <FixLab fix={FIXES.compare} />

      <Section title="ほかの決まりもテストにする">
        <p>
          これまでに決めたことも、テストにしておきます。まず、合計・間が空いた支払い・終わった支払いの3つを、
          <Code>mod tests</Code>の最後の<Code>{"}"}</Code>の前に足します。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="mod testsの中に足す"
          code={items(summarySource, [
            "月と店ごとに合計する(",
            "間が空いた支払いは数えない(",
            "終わった支払いは出さない(",
          ])}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>names</Code>
            は、合計の並びを、名前と金額の組の並びに直す関数です。アロー関数と同じように、引数と返す値の型を書けます。
          </li>
          <li>
            <Code>assert!</Code>は、中が<Code>true</Code>でないと失敗します。
          </li>
        </ul>
        <p>
          続けて、明細の読み方も確かめます。読んだ結果を比べられるように、
          <Code>csv.rs</Code>の<Code>Row</Code>・<Code>ParseError</Code>・
          <Code>Statement</Code>に<Code>PartialEq</Code>を足します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="3つの型を置き換える"
          code={items(csvSource, [
            "pub struct Row",
            "pub enum ParseError",
            "pub struct Statement",
          ])}
        />
        <p>
          カードごとに違う見出し、読めない行、読めなかった理由を、1つずつ確かめます。1つ目の明細には、先頭に付くことがある見えない文字（
          <Code>{"\\u{feff}"}</Code>）と、Windowsの改行（<Code>\r\n</Code>
          ）を入れました。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="末尾に足す"
          code={rustItem(csvSource, "mod tests")}
        />
        <p>
          テストは同時に動くので、結果の並ぶ順は、動かすたびに変わることがあります。
        </p>
        <Terminal run={RUNS.all} />
      </Section>

      <Section title="決まりが壊れたら、テストで分かる">
        <TestBoard />
        <p>
          コードを変えたら、<Code>cargo test</Code>
          を動かします。前に決めたことが壊れると、どの決まりかが、テストの名前で分かります。STEP
          16で値上げを見つける機能を足すときにも使います。
        </p>
      </Section>

      <Quiz
        question="明細アプリに、新しい機能を足した。前からの機能が壊れていないことを、どう確かめる？"
        options={[
          { label: "足した機能のテストだけを動かす" },
          { label: "前に書いたテストも、全部動かす", correct: true },
          { label: "サンプルの明細で、画面を見比べる" },
        ]}
        explanation="新しいコードが、前の決まりを壊すことがあります。テストを残しておけば、cargo testだけで全部を確かめられます。サンプルの明細では、年をまたぐ支払いのように、表に出ないものがあります。"
      />

      <StepFiles step="step-12-tests" files={FILES} />
    </RustPage>
  );
}
