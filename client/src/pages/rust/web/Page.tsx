import { Link } from "wouter";
import Quiz from "@/components/Quiz";
import { excerpt, rustItem } from "@/features/rust/core/rust-source";
import meisaiSource from "@/features/rust/core/meisai.ts?raw";
import DocsFiles from "@/features/rust/page/DocsFiles";
import PageFlow from "@/features/rust/page/PageFlow";
import ShopText from "@/features/rust/page/ShopText";
import { FILES } from "@/features/rust/page/data";
import FinishedApp from "@/features/rust/ui/FinishedApp";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/rust/ui/Terminal";
import Troubles from "@/features/rust/ui/Troubles";
import { Code, ReadCode, Section, WriteCode } from "@/features/rust/ui/parts";
import htmlSource from "@tutorials/rust/step-14-page/docs/index.html?raw";
import jsSource from "@tutorials/rust/step-14-page/docs/main.js?raw";
import cssSource from "@tutorials/rust/step-14-page/docs/style.css?raw";

const BUILD = "wasm-pack build --target web --out-dir docs/pkg --no-gitignore";

const REACT_CODE = [
  excerpt(meisaiSource, "import init", "import init"),
  rustItem(meisaiSource, "export function useMeisai"),
].join("\n\n");

const TROUBLES = [
  {
    symptom: "「準備しています」のまま変わらない",
    fix: (
      <>
        <p>
          <Code>index.html</Code>をダブルクリックで開くと、URLが
          <Code>file://</Code>で始まります。このとき、ブラウザは
          <Code>main.js</Code>を読み込みません。<Code>npx serve docs</Code>
          で出たURLを開きます。
        </p>
        <p>
          それでも変わらないときは、<Code>docs/pkg</Code>
          があるかを見ます。無ければ、<Code>{BUILD}</Code>
          をもう一度動かします。
        </p>
      </>
    ),
  },
  {
    symptom: "「サンプル: 「日付」の列が見つかりません」と出る",
    fix: (
      <p>
        <Code>docs/sample.csv</Code>がありません。
        <Code>cp sample.csv docs/</Code>を打ってから、再読み込みします。
      </p>
    ),
  },
  {
    symptom: "Rustを直したのに、画面が変わらない",
    fix: (
      <p>
        <Code>docs/pkg</Code>は、前にビルドしたときのものです。
        <Code>{BUILD}</Code>でビルドし直してから、再読み込みします。
      </p>
    ),
  },
];

export default function Page() {
  return (
    <RustPage
      path="/rust/web/page"
      title="画面を作る"
      lead="集計はJavaScriptから呼べるようになりましたが、まだ画面がありません。明細のファイルを選ぶと、毎月続いている支払いと、その1年分の額が出る画面を作ります。"
      goal={{
        before: "集計を、ブラウザのJavaScriptから呼べる",
        after: "ファイルを選ぶと、結果が画面に出る",
      }}
    >
      <Section title="このページで作る画面">
        <FinishedApp
          title="明細アプリの画面"
          hint="はじめは、架空の明細の結果が出ています。自分のCSVを選ぶと、結果が入れ替わります。「値上げ」の欄は、STEP 16で足します。"
        />
      </Section>

      <Section title="画面のファイルを、docsに置く">
        <p>
          <Code>docs</Code>は、前のページで<Code>pkg</Code>
          を作ったフォルダです。画面のファイルも、ここにそろえます。次のページで、このフォルダをそのまま公開します。
        </p>
        <DocsFiles />
      </Section>

      <Section title="画面の部品を並べる">
        <WriteCode
          file="docs/index.html"
          action="新しいファイル"
          code={htmlSource}
          scroll
        />
        <p className="text-sm">
          長いファイルは、枠の中を送って読めます。コピーのボタンを押すと、ファイル全体が写ります。
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>multiple</Code>
            を付けると、1か月ごとの明細を、まとめて選べます。
          </li>
          <li>
            <Code>label</Code>の<Code>for</Code>と<Code>input</Code>の
            <Code>id</Code>に同じ名前を入れると、読み上げソフトが、
            <Code>label</Code>の文字を欄の名前として読みます。
          </li>
          <li>
            <Code>role="status"</Code>
            の中の文字が変わると、読み上げソフトにも伝わります。
          </li>
        </ul>
      </Section>

      <Section title="見た目を整える">
        <p>
          <Code>light-dark()</Code>
          は、PCやスマホの表示の設定に合わせて、左の明るい色か、右の暗い色を使います。
        </p>
        <WriteCode
          file="docs/style.css"
          action="新しいファイル"
          code={cssSource}
          scroll
        />
      </Section>

      <Section title="選んだファイルを、画面に出す">
        <p>
          ファイルを読んで文字にするのは、ターミナルでは<Code>main.rs</Code>
          、画面では<Code>main.js</Code>
          です。集計は、どちらも同じRustがします。どの段階もブラウザの中で動き、明細を外へ送る処理はありません。
        </p>
        <PageFlow />
        <WriteCode
          file="docs/main.js"
          action="新しいファイル"
          code={jsSource}
          scroll
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>await init()</Code>で、<Code>meisai_bg.wasm</Code>
            を読み込みます。<Code>new Meisai()</Code>は、そのあとに使えます。
          </li>
          <li>
            <Code>show</Code>は、明細を選ぶたびに<Code>new Meisai()</Code>
            から始めます。前に選んだ明細は残りません。
          </li>
          <li>
            Rustが返した<Code>Err</Code>は、<Code>catch</Code>
            で受け取ります。読めない明細だけを外し、理由を画面に出します。
          </li>
        </ul>
      </Section>

      <Section title="店名は、文字のまま出す">
        <p>
          明細は、外から来たデータです。店名にタグが混ざっていても働かないように、
          <Code>fill</Code>では<Code>textContent</Code>で入れています。
        </p>
        <ShopText />
        <p>
          タグが働くと何が起きるかは、
          <Link
            href="/security/injection/xss"
            className="rounded-sm text-primary underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            クロスサイトスクリプティング
          </Link>
          のページで扱います。
        </p>
      </Section>

      <Section title="自分のPCで開く">
        <p>
          見本の明細を<Code>docs</Code>に写します。<Code>serve</Code>
          は、フォルダの中のファイルを、ブラウザから開けるようにする道具です。
        </p>
        <Terminal run={{ cmd: "cp sample.csv docs/\nnpx serve docs" }} />
        <p>
          はじめの1回は<Code>Ok to proceed?</Code>と聞かれるので、<Code>y</Code>
          を打ってEnterを押します。<Code>Serving!</Code>と出たら、
          <Code>Local:</Code>のURL（ふつうは<Code>http://localhost:3000</Code>
          ）をブラウザで開きます。止めるときは、<Code>Ctrl</Code>と
          <Code>C</Code>を一緒に押します。
        </p>
        <p>
          <Code>30件を集計しました</Code>
          と出て、ジム駅前・動画見放題・クラウド保存が並べば、できあがりです。自分の明細も選んでみてください。
        </p>
        <Troubles items={TROUBLES} />
      </Section>

      <Section title="ReactやViteから使うとき">
        <p>
          <Code>pkg</Code>を<Code>src</Code>の中に写すと、Reactからも同じように
          <Code>import</Code>できます。<Code>init()</Code>
          は、最初に1回だけ待ちます。はじめのページの明細アプリも、この形で同じRustを呼んでいます。
        </p>
        <ReadCode
          title="はじめのページの明細アプリ"
          code={REACT_CODE}
          language="ts"
        />
      </Section>

      <Quiz
        question="2か月続いた支払いも並べたい。どこを直して、何をする？"
        options={[
          { label: "docs/main.jsを直し、ブラウザで再読み込みする" },
          {
            label: "src/summary.rsを直し、wasm-packでビルドする",
            correct: true,
          },
          { label: "docs/pkg/meisai.jsを直し、再読み込みする" },
        ]}
        explanation="何か月続いたら並べるかは、Rustのsummary.rsが決めています。main.jsは、返ってきた結果を並べるだけです。docs/pkgは、ビルドのたびに作り直されるので、手では直しません。"
      />

      <StepFiles step="step-14-page" files={FILES} />
    </RustPage>
  );
}
