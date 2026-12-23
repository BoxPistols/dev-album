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
import { LIMITS } from "@/features/rust/raises/limits";
import FinishedApp from "@/features/rust/ui/FinishedApp";
import FixLab from "@/features/course/ui/FixLab";
import RowTable from "@/features/course/ui/RowTable";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/course/ui/Terminal";
import {
  Bullets,
  Code,
  IconItem,
  PageLink,
  Section,
  WriteCode,
} from "@/features/course/ui/parts";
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
        店名の終わりに、番号が付く明細があります。<Code>read_row</Code>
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
        <Code>Month</Code>
        に足し、去年の同じ月と比べます。毎月続いているものは除きます。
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
          2つ目の決まりに「1つだけ」と付けるのは、コンビニのように、何度も買う店があるためです。付けないと、次の月の高い買い物が、どれも値上げに出ます。前の月にもある金額は、同じ店の別の契約とみなし、新しい金額に数えません。同じ店の支払いが、同じ月に2つ終わり、どちらも3つの決まりに合うときは、高いほうを、前の金額とみなします。
        </p>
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
            <Code>for</Code>
            で、前の金額を1つずつ選びます。3か月続いていないものは、
            <Code>continue</Code>で飛ばします。
          </li>
          <li>
            <Code>groups</Code>は中でもう一度使うので、借りて回します。
            <Code>&(shop, before)</Code>の<Code>&</Code>
            は、借りた組から、値を取り出します。
          </li>
          <li>
            <Code>find</Code>
            で、次の月を明細から探します。まだ無ければ、値上げかどうかは分からないので飛ばします。見つかれば、その月を、同じ名前の新しい変数
            <Code>next</Code>に入れます。
          </li>
          <li>
            <Code>key</Code>は店と金額の組で、<Code>key.0</Code>が店名、
            <Code>key.1</Code>が金額です。<Code>paid</Code>
            は、その金額を払った月の集まりです。
          </li>
          <li>
            <Code>let [after] = prices[..]</Code>
            は、金額がちょうど1つのときだけ当てはまります。
          </li>
          <li>
            <Code>found</Code>のキーは、店と月の組です。同じキーで
            <Code>insert</Code>すると、TypeScriptの<Code>Map</Code>の
            <Code>set</Code>と同じように、中身が入れ替わります。
            <Code>groups</Code>
            は金額の小さい順に並ぶので、高いほうが残ります。
          </li>
          <li>
            <Code>into_values()</Code>は、キーを外して、中身だけを取り出します。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.collect} />

      <Section title="決まりを、テストにする">
        <p>
          見つけるものを1つ、見つけないものを2つ、テストにします。1つ目は、年をまたいだ値上げです。同じ月に終わった、別の契約も混ぜてあります。3つ目は、何度も買う店と、契約が2つある店です。
          <Code>mod tests</Code>の最後の<Code>{"}"}</Code>の前に足します。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="mod testsの中に足す"
          code={rustItems(
            summarySource,
            "値上げを見つける()",
            "値下げと続いていない",
            "買い物や別の契約を",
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
          <Code>run</Code>
          に、値上げの表示を足します。「毎月続いている支払い」と「月ごとの合計」の間に入ります。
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
        <p>
          <Code>show</Code>では、<Code>report</Code>から
          <Code>raises</Code>も取り出し、<Code>"recurring"</Code>の
          <Code>fill</Code>のすぐあとで、この欄に並べます。
        </p>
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
          GitHubへ送ります。公開した画面に反映するまで、10分ほどかかることがあります。まだ公開していなければ、先に
          <PageLink href="/rust/web/publish">STEP 15</PageLink>
          のとおりに公開します。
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
          見つけるのは、同じ店に、同じ金額を3か月以上払い続けているものと、その金額が上がったものです。次の明細では、出ないものや、余分に出るもの、合わない数があります。
        </p>
        <RowTable heads={["明細", "このアプリでは"]} rows={LIMITS} />
        <p>
          見つかった支払いを解約するかどうかは、店の画面で契約を確かめてから決めます。
        </p>
      </Section>

      <Section id="digits-only" title="数字だけの日付も読む">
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
        <ul className="not-prose grid gap-2">
          {IDEAS.map(({ icon, title, text }) => (
            <IconItem key={title} icon={icon} title={title}>
              <p>{text}</p>
            </IconItem>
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
        explanation="借りずに受け取ると、明細の持ち主が1つ目の関数へ移り、その関数の終わりに片付きます。借りて受け取れば、1つの明細を、複製せずにいくつもの集計で使い回せます。"
      />

      <StepFiles step="meisai" />
    </RustPage>
  );
}
