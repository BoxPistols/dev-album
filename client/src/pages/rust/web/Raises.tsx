import type { ReactNode } from "react";
import {
  CalendarSync,
  CircleDollarSign,
  Store,
  type LucideIcon,
} from "lucide-react";
import Quiz from "@/components/Quiz";
import { excerpt, rustItem, rustItems } from "@/features/rust/core/rust-source";
import RaiseLab from "@/features/rust/raises/RaiseLab";
import { FIXES, RUNS } from "@/features/rust/raises/data";
import FinishedApp from "@/features/rust/ui/FinishedApp";
import FixLab from "@/features/rust/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/rust/ui/Terminal";
import {
  Bullets,
  Code,
  PageLink,
  Section,
  WriteCode,
} from "@/features/rust/ui/parts";
import { BUILD } from "@/features/rust/wasm/runs";
import htmlSource from "@tutorials/rust/meisai/docs/index.html?raw";
import jsSource from "@tutorials/rust/meisai/docs/main.js?raw";
import csvSource from "@tutorials/rust/meisai/src/csv.rs?raw";
import libSource from "@tutorials/rust/meisai/src/lib.rs?raw";
import mainSource from "@tutorials/rust/meisai/src/main.rs?raw";
import summarySource from "@tutorials/rust/meisai/src/summary.rs?raw";

/** docs/index.htmlのうち、値上げの一覧が入る<section> */
function raisesSection() {
  const at = htmlSource.lastIndexOf(
    "<section>",
    htmlSource.indexOf('id="raises"'),
  );
  const line = htmlSource.lastIndexOf("\n", at) + 1;
  return excerpt(htmlSource.slice(line), "<section>", "</section>");
}

const TRY = `${BUILD}
npx serve docs`;

const PUBLISH = `git add .
git commit -m "値上げを見つける"
git push`;

const UPDATE = `${BUILD}
git add .
git commit -m "数字だけの日付を読む"
git push`;

/** 見つけないものや、合わない数になるもの */
const LIMITS: { row: ReactNode; result: ReactNode }[] = [
  {
    row: "金額が毎月変わる支払い（電気代など）や、年に1回の支払い",
    result:
      "毎月の支払いにも、値上げにも出ません。金額が大きければ、使った額が多い店に出ます。",
  },
  {
    row: "値上げの月に、前の金額も払っている",
    result: "値上げに出ません。次の月から始まったものだけを探すためです。",
  },
  {
    row: (
      <>
        日付が数字だけ（<Code>20261005</Code>）
      </>
    ),
    result:
      "その行を飛ばし、行の番号を出します。下の「数字だけの日付も読む」で、読めるようにします。",
  },
  {
    row: (
      <>
        年が2桁（<Code>26/10/05</Code>）、行の途中に改行がある
      </>
    ),
    result: "その行を飛ばし、行の番号を出します。",
  },
  {
    row: "1つのファイルに、表が2つある（分割払いの内訳など）",
    result:
      "2つ目の表も、1つ目の見出しの順番で読みます。形が合う行は、合計に入ってしまいます。2つ目の表を消した写しを作って選びます。",
  },
  {
    row: "同じ月の明細を、2つ選んだ",
    result:
      "その月の分が、合計に2回入ります。毎月の支払いと値上げは、変わりません。",
  },
];

const IDEAS: { icon: LucideIcon; title: string; text: ReactNode }[] = [
  {
    icon: CircleDollarSign,
    title: "似た金額も、同じ支払いとみなす",
    text: (
      <>
        外貨で払うサービスは、毎月の金額が少し変わります。
        <Code>group_months</Code>
        で、金額を四捨五入して100円単位にしてから箱に分けます。出る金額も、丸めた数になります。1540円は1500円、1560円は1600円になるので、この2つは別の支払いになります。
      </>
    ),
  },
  {
    icon: Store,
    title: "店名をまとめる",
    text: (
      <>
        店名の終わりに、日付や番号が付く明細があります。<Code>read_row</Code>
        で、終わりの数字を取り除いてから<Code>Row</Code>に入れます。
      </>
    ),
  },
  {
    icon: CalendarSync,
    title: "年払いを見つける",
    text: (
      <>
        <Code>previous</Code>のように、12か月前の月を返すメソッドを
        <Code>Month</Code>に足し、去年の同じ月と比べます。
      </>
    ),
  },
];

export default function Raises() {
  return (
    <RustPage
      path="/rust/web/raises"
      title="値上げを見つける"
      lead="毎月の支払いは、知らないうちに値上がりしていることがあります。金額が上がった支払いを見つけて、アプリを完成させます。"
      goal={{
        before: "公開したアプリで、毎月の支払いと合計を見る",
        after: "値上げした支払いも分かる。アプリが完成する",
      }}
    >
      <Section title="値上げの決まり">
        <p>
          値上げがあると、明細では、前の金額の支払いが終わり、次の月から新しい金額の支払いが始まります。次の3つがそろったものを、値上げとみなします。
        </p>
        <RaiseLab />
        <p>
          「毎月続いている支払い」に出るのは、新しい金額が3か月続いてからです。値上げとしてなら、上がった最初の月から分かります。前の金額を「4か月」にすると、図で確かめられます。
        </p>
      </Section>

      <Section title="値上げを探す関数を書く">
        <p>
          <Code>Recurring</Code>のあとに結果の型を、
          <Code>find_recurring</Code>
          のあとに探す関数を足します。月を集める<Code>group_months</Code>
          と、続いた月を数える<Code>count_run</Code>
          は、前に書いたものをそのまま使います。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="Recurringのあとに足す"
          code={rustItem(summarySource, "pub struct Raise")}
        />
        <WriteCode
          file="src/summary.rs"
          action="find_recurringのあとに足す"
          code={rustItem(summarySource, "pub fn find_raises")}
        />
        <Bullets>
          <li>
            外側の<Code>for</Code>
            で、前の金額を1つずつ選びます。3か月続いていないものは、
            <Code>continue</Code>で飛ばします。
          </li>
          <li>
            内側の<Code>for</Code>
            で、そのすぐ次の月から始まった、同じ店の高い金額を探します。
          </li>
          <li>
            <Code>in &groups</Code>は、<Code>groups</Code>
            を借りて回します。2つの<Code>for</Code>
            で、同じものを見るためです。
          </li>
          <li>
            借りて回すと、<Code>before</Code>は借りた金額になります。
            <Code>*before</Code>で、金額そのものを取り出します。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.raise} />

      <Section title="決まりを、テストにする">
        <p>
          見つけるものと、見つけないものを、1つずつテストにします。1つ目は、年をまたいだ値上げです。
          <Code>mod tests</Code>の最後の<Code>{"}"}</Code>の前に足します。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="mod testsの中に足す"
          code={rustItems(
            summarySource,
            "値上げを見つける()",
            "値下げと続いていない",
          )}
        />
        <p>
          <Code>--lib</Code>
          を付けると、ライブラリのテストだけを動かします。明細アプリのテストは、どれもライブラリの側にあります。
        </p>
        <Terminal run={RUNS.test} />
        <p>
          前に書いたテストも通りました。毎月の支払いと合計は、これまでと同じように出ます。
        </p>
      </Section>

      <Section title="ターミナルと画面に出す">
        <p>
          結果をまとめる<Code>Report</Code>に、<Code>raises</Code>
          を足します。<Code>use summary</Code>の行から<Code>Report</Code>
          の終わりまでを、次のコードに置き換えます。
        </p>
        <WriteCode
          file="src/lib.rs"
          action="Reportまでを置き換える"
          code={[
            excerpt(libSource, "use summary", "use summary"),
            rustItem(libSource, "struct Report"),
          ].join("\n\n")}
        />
        <p>
          <Code>report</Code>では、<Code>find_raises</Code>を呼びます。
        </p>
        <WriteCode
          file="src/lib.rs"
          action="reportを置き換える"
          code={rustItem(libSource, "pub fn report")}
        />
        <p>
          <Code>run</Code>に、値上げの表示を足します。
        </p>
        <WriteCode
          file="src/main.rs"
          action="runを置き換える"
          code={rustItem(mainSource, "fn run")}
          scroll
        />
        <Terminal run={RUNS.sample} />
        <p>
          動画見放題が、9月に990円から1290円へ上がったことが分かりました。画面にも、値上げの欄を足します。場所は、「毎月続いている支払い」が入っている
          <Code>&lt;section&gt;</Code>の、すぐあとです。
        </p>
        <WriteCode
          file="docs/index.html"
          action="sectionを足す"
          code={raisesSection()}
        />
        <WriteCode
          file="docs/main.js"
          action="showを置き換える"
          code={rustItem(jsSource, "function show(files)")}
          scroll
        />
        <p>
          ブラウザで動く形を作り直し、表示されたURLを開きます。「値上げ」の欄に、動画見放題が出ます。見終わったら、
          <Code>Ctrl</Code>+<Code>C</Code>で止めます。
        </p>
        <Terminal run={{ cmd: TRY }} />
      </Section>

      <Section title="もう一度公開して、完成">
        <p>
          GitHubへ送ります。公開した画面に反映するまで、10分ほどかかることがあります。
        </p>
        <Terminal run={{ cmd: PUBLISH }} />
        <p>
          これで、明細アプリは完成です。次の明細が届いたら、前の月までのファイルと一緒に選びます。
        </p>
        <FinishedApp
          title="完成した明細アプリ"
          hint="サンプルの結果は、あなたのURLで開くものと同じです。ここでも、自分の明細を選べます。明細は、このブラウザの外へ出ません。"
        />
      </Section>

      <Section title="見つけるもの・見つけないもの">
        <p>
          見つけるのは、同じ店に、同じ金額を3か月以上払い続けているものと、その金額が上がったものです。次の明細では、出ないものや、合わない数があります。
        </p>
        <table className="not-prose w-full table-fixed border-separate border-spacing-0 rounded-xl border border-border bg-card text-left text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th scope="col" className="w-1/2 p-3 font-medium">
                明細
              </th>
              <th scope="col" className="w-1/2 p-3 font-medium">
                このアプリでは
              </th>
            </tr>
          </thead>
          <tbody>
            {LIMITS.map(({ row, result }, i) => (
              <tr key={i} className="align-top">
                <th
                  scope="row"
                  className="border-t border-border p-3 font-bold text-foreground"
                >
                  {row}
                </th>
                <td className="border-t border-border p-3 text-muted-foreground">
                  {result}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          見つかった支払いを解約するかどうかは、店の画面で契約を確かめてから決めます。
        </p>
      </Section>

      <Section title="数字だけの日付も読む">
        <p>
          ここから先は、要るものだけを足します。日付が<Code>261005</Code>や
          <Code>20261005</Code>
          のように、数字だけの明細があれば、読めるようにします。先に、テストを足します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="mod testsの中に足す"
          code={rustItem(csvSource, "数字だけの日付も読める(")}
        />
        <p>
          <Code>read_month</Code>
          で、年と月の間に区切りを入れてから、これまでと同じように読みます。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="read_monthを置き換える"
          code={rustItem(csvSource, "fn read_month")}
        />
        <Bullets>
          <li>
            <Code>8 if digits_only</Code>
            は、長さが8で、しかも数字だけのときに当てはまります。
          </li>
          <li>
            <Code>&cell[..4]</Code>
            は、先頭の4バイトを借ります。数字は1文字が1バイトなので、4文字と同じです。漢字の途中で切ると止まるため、先に数字だけかを調べています。
          </li>
        </Bullets>
        <p>
          <Code>cargo test</Code>
          に文字を付けると、名前にその文字があるテストだけを動かせます。
          <Code>csv</Code>を付けて、<Code>csv.rs</Code>のテストを動かします。
        </p>
        <Terminal run={RUNS.dates} />
        <p>
          ほかのテストも<Code>cargo test --lib</Code>
          で確かめたら、ビルドし直して送ります。
        </p>
        <Terminal run={{ cmd: UPDATE }} />
      </Section>

      <Section title="自分の明細に合わせて広げる">
        <p>
          同じように、自分の明細に合わせて変えられます。変えたら
          <Code>cargo test</Code>
          を動かします。通らないテストがあり、思ったとおりの変わり方なら、テストのほうを書き直します。
        </p>
        <ul className="not-prose grid grid-cols-1 gap-3 lg:grid-cols-3">
          {IDEAS.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="rounded-xl border border-border bg-card p-4 text-sm leading-relaxed"
            >
              <Icon
                size={20}
                aria-hidden="true"
                className="mb-2 text-primary"
              />
              <p className="mb-1 font-bold text-foreground">{title}</p>
              <p className="text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
        <p>
          サーバーの側もRustで書くなら、
          <PageLink href="/laravel-rust">Laravel Rust入門</PageLink>
          があります。書き方を見返すときは、
          <PageLink href="/rust">はじめのページ</PageLink>
          の目次から選べます。
        </p>
      </Section>

      <Quiz
        question="集計の関数は、どれも明細を借りて受け取る。もし借りずに受け取る形にすると、どうなる？"
        options={[
          { label: "1つ目の集計のあと、明細を使えなくなる", correct: true },
          { label: "1つ目の集計のあと、明細が書き換わる" },
          { label: "集計のたびに、明細が自動で複製される" },
        ]}
        explanation="借りずに受け取ると、明細の持ち主が1つ目の関数へ移り、その関数の終わりに片づけられます。借りて受け取れば、1つの明細を、複製せずにいくつもの集計で使い回せます。"
      />

      <StepFiles step="meisai" />
    </RustPage>
  );
}
