import Quiz from "@/components/Quiz";
import { excerpt, rustItem } from "@/features/rust/core/rust-source";
import GroupMap from "@/features/rust/recurring/GroupMap";
import MonthGrid from "@/features/rust/recurring/MonthGrid";
import { FILES, FIXES, RUNS } from "@/features/rust/recurring/data";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/rust/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/rust/ui/Terminal";
import { Code, Section, WriteCode } from "@/features/rust/ui/parts";
import csvSource from "@tutorials/rust/step-11-recurring/src/csv.rs?raw";
import mainSource from "@tutorials/rust/step-11-recurring/src/main.rs?raw";
import summarySource from "@tutorials/rust/step-11-recurring/src/summary.rs?raw";

const PAIRS = [
  {
    ts: "if (latest === undefined) return [];",
    rust: "let Some(latest) = … else {\n    return Vec::new();\n};",
  },
];

export default function Recurring() {
  return (
    <RustPage
      path="/rust/summary/recurring"
      title="毎月続いている支払いを見つける"
      lead="使っていないのに払い続けている支払いは、合計を見ても気づきにくいものです。同じ店へ、同じ金額を、毎月払っているものを見つけます。"
      goal={{
        before: "月ごと・店ごとの合計を出す",
        after: "毎月続いている支払いを見つける",
      }}
    >
      <Section title="「毎月続いている」を決める">
        <p>
          アプリに探させるには、どんな支払いを「毎月続いている」とみなすかを、先に決めておきます。このアプリでは、次の3つに合うものとします。
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            同じ店・同じ金額であること。金額が変わったら、別の支払いとして数えます。
          </li>
          <li>3か月以上続くこと。1か月でも空いたら、そこで途切れます。</li>
          <li>
            いまも続いていること。明細の最後の月か、その前の月に支払いがあるものです。
          </li>
        </ol>
        <MonthGrid />
        <p>
          3つ目で前の月までを認めるのは、最後の月の分が、まだ明細に載っていないことがあるためです。
        </p>
      </Section>

      <Section title="店と金額の組で、月を集める">
        <p>
          前のページの合計と同じように、名前の付いた箱に分けます。箱の名前は、店と金額の組（タプル）にします。箱の中には、金額ではなく、支払いのあった月を集めます。
        </p>
        <GroupMap />
        <p>
          箱の中の月は、<Code>BTreeSet</Code>に集めます。TypeScriptの
          <Code>Set</Code>
          と同じように、同じ値は1つだけ持ちます。違うのは、入れた順ではなく、小さい順に並ぶところです。
        </p>
      </Section>

      <Section title="月を比べられるようにする">
        <p>
          <Code>BTreeSet</Code>
          に入れる値には、どちらが前かを決める順番が要ります。
          <Code>Month</Code>の<Code>derive</Code>に、比べ方を4つ足します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="Monthを置き換える"
          code={rustItem(csvSource, "pub struct Month")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>PartialEq</Code>と<Code>Eq</Code>は、<Code>==</Code>
            で同じ値かどうかを比べられるようにします。
          </li>
          <li>
            <Code>PartialOrd</Code>と<Code>Ord</Code>は、<Code>&lt;</Code>
            で前後を比べられるようにします。書いた順に、<Code>year</Code>、
            <Code>month</Code>で比べます。
          </li>
          <li>
            <Code>Ord</Code>を付けるには、ほかの3つも要ります。
          </li>
        </ul>
        <p>
          続いているかどうかは、1つ前の月をたどって調べます。前の月を返すメソッドを足します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="impl Monthの中に足す"
          code={rustItem(csvSource, "pub fn previous")}
        />
      </Section>

      <FixLab fix={FIXES.order} />

      <Section title="決まりに合う支払いを探す">
        <p>
          3つの決まりを、<Code>src/summary.rs</Code>
          に書きます。まず、使うものと、結果の形と、3か月という数を用意します。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="useを置き換える"
          code={excerpt(
            summarySource,
            "use std::cmp::Reverse",
            "use crate::csv",
          )}
        />
        <WriteCode
          file="src/summary.rs"
          action="Totalのあとに足す"
          code={excerpt(
            summarySource,
            "/// 毎月続いている支払い",
            "const MIN_MONTHS",
          )}
        />
        <p>次に、箱を1つずつ見て、決まりに合うものを選ぶ関数を書きます。</p>
        <WriteCode
          file="src/summary.rs"
          action="末尾に足す"
          code={rustItem(summarySource, "pub fn find_recurring")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>max()</Code>
            は、いちばん新しい月を返します。明細が空なら<Code>None</Code>です。
          </li>
          <li>
            <Code>let … else</Code>は、<Code>Some</Code>なら中身を取り出し、
            <Code>None</Code>なら<Code>else</Code>の中を動かして抜けます。
          </li>
          <li>
            <Code>Some(&last)</Code>の<Code>&</Code>
            は、借りて渡された月から、値を取り出す書き方です。
          </li>
        </ul>
        <Compare pairs={PAIRS} />
      </Section>

      <Section title="月を集めて、さかのぼって数える">
        <p>
          <Code>find_recurring</Code>
          が呼んでいる、2つの関数を足します。1つ目は、上の図のように月を集めます。2つ目は、最後の月から1か月ずつさかのぼり、支払いのある月を数えます。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="さらに末尾に足す"
          code={[
            rustItem(summarySource, "fn group_months"),
            rustItem(summarySource, "fn count_run"),
          ].join("\n\n")}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>filter</Code>で、返金（0円以下の行）を除きます。
          </li>
          <li>
            <Code>as_str()</Code>
            は、店名を複製せずに借ります。見つかったものだけを、
            <Code>to_string()</Code>で複製して結果に入れます。
          </li>
          <li>
            <Code>or_default()</Code>
            は、箱がまだ無ければ、空の<Code>BTreeSet</Code>を作ります。
          </li>
          <li>
            型の中の<Code>_</Code>は、コンパイラーに決めさせる部分です。
          </li>
          <li>
            Rustの組は中身で比べるので、店と金額をそのままキーにできます。TypeScriptの
            <Code>Map</Code>は、配列のキーを中身では比べません。
          </li>
        </ul>
      </Section>

      <Section title="自分の明細から見つける">
        <p>
          <Code>run</Code>に、見つけた支払いの表示を足します。
        </p>
        <WriteCode
          file="src/main.rs"
          action="runを置き換える"
          code={rustItem(mainSource, "fn run")}
        />
        <Terminal run={RUNS.recurring} />
        <p>
          3件見つかりました。動画見放題は、9月に990円から1290円へ上がったので、1290円になってからの3か月だけを数えています。スーパーみどりは毎月ありますが、金額が違うので出ません。
        </p>
        <p>
          自分の明細を渡すと、いまも払い続けているものが並びます。使っていないものが無いか、見直してみてください。
        </p>
      </Section>

      <Section title="見落としが1つ残っている">
        <p>
          サンプルの明細では、正しく動いています。ただし、明細によっては、続いている支払いが出ないことがあります。どんな明細かは、次のページで、テストを書いて確かめます。
        </p>
      </Section>

      <Quiz
        question="ジムの会費が、11月に7700円から8800円へ上がった。11月までの明細を渡すと、どう出る？"
        options={[
          { label: "8800円の支払いが、6か月続いている" },
          { label: "7700円の支払いが、5か月続いている", correct: true },
          { label: "金額が変わったので、ジムは出ない" },
        ]}
        explanation="金額が違うと、別の支払いとして数えます。7700円は10月まで5か月続き、最後の月の1つ前まであるので出ます。8800円はまだ1か月なので、3か月たつまで出ません。"
      />

      <StepFiles step="step-11-recurring" files={FILES} />
    </RustPage>
  );
}
