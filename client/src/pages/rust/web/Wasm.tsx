import Quiz from "@/components/Quiz";
import { excerpt, rustItem } from "@/features/rust/core/rust-source";
import Compare from "@/features/rust/ui/Compare";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/rust/ui/Terminal";
import Troubles from "@/features/rust/ui/Troubles";
import { Code, Section, WriteCode } from "@/features/rust/ui/parts";
import Entrances from "@/features/rust/wasm/Entrances";
import WasmBridge from "@/features/rust/wasm/WasmBridge";
import { METHODS } from "@/features/rust/wasm/bridge";
import { FILES, RUNS } from "@/features/rust/wasm/data";
import cargoToml from "@tutorials/rust/step-13-wasm/Cargo.toml?raw";
import libSource from "@tutorials/rust/step-13-wasm/src/lib.rs?raw";
import mainSource from "@tutorials/rust/step-13-wasm/src/main.rs?raw";
import summarySource from "@tutorials/rust/step-13-wasm/src/summary.rs?raw";

const PKG_FILES = [
  { name: "meisai_bg.wasm", text: "Rustをコンパイルしたもの" },
  {
    name: "meisai.js",
    text: "wasmを読み込み、JavaScriptとRustの間で値を渡す",
  },
  { name: "meisai.d.ts", text: "TypeScriptの型。meisai_bg.wasm.d.tsも同じ" },
  { name: "package.json", text: "npmのパッケージとして使うときの説明" },
];

const TROUBLES = [
  {
    symptom: (
      <>
        <Code>npm install -g</Code>で<Code>EACCES</Code>と出る
      </>
    ),
    fix: (
      <p>
        npmがファイルを置く場所に、書き込む権限がありません。代わりに
        <Code>cargo install wasm-pack</Code>
        で入れます。ソースからビルドするので、数分かかることがあります。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>npm install -g</Code>で<Code>npm warn install-scripts</Code>と出る
      </>
    ),
    fix: (
      <p>
        npmのバージョンによって出る注意です。そのまま進めて大丈夫です。足りないファイルは、
        <Code>wasm-pack</Code>
        をはじめて動かしたときに取り込みます。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>unexpected argument '--no-gitignore' found</Code>と出る
      </>
    ),
    fix: (
      <p>
        前に入れた、古い<Code>wasm-pack</Code>が動いています。
        <Code>npm install -g wasm-pack</Code>か
        <Code>cargo install wasm-pack</Code>
        のうち、前に入れたときと同じほうを、もう一度打ちます。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>wasm32-unknown-unknown target not found in sysroot</Code>と出る
      </>
    ),
    fix: (
      <p>
        rustupを使わずに入れたRustが動いています。rustupで入れたRustなら、
        <Code>wasm-pack</Code>
        が足りないものを自動で足します。STEP
        4の手順でRustを入れ、ターミナルを開き直します。
      </p>
    ),
  },
];

export default function Wasm() {
  return (
    <RustPage
      path="/rust/web/wasm"
      title="ブラウザで動く形にする"
      lead="ここまでのアプリは、ターミナルで使うものでした。集計の部分はそのままに、ブラウザのJavaScriptから呼べる形（WebAssembly）でも出せるようにします。"
      goal={{
        before: "ターミナルで集計を見る",
        after: "同じ集計を、ブラウザのJavaScriptから呼べる",
      }}
    >
      <Section title="集計を、2つの場所から使う">
        <p>
          WebAssemblyは、ブラウザが動かせる、コンパイル済みのプログラムの形式です。Rustのライブラリをこの形式で出すと、JavaScriptから呼べます。
        </p>
        <Entrances />
        <p>
          1つのプロジェクトに、プログラム（<Code>main.rs</Code>
          ）とライブラリ（<Code>lib.rs</Code>
          ）の両方を置けます。集計をライブラリに移し、
          <Code>main.rs</Code>は、それを使う側に回ります。
        </p>
      </Section>

      <Section title="ライブラリの設定を足す">
        <WriteCode
          file="Cargo.toml"
          action="全体を書き換える"
          code={cargoToml}
        />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>crate-type</Code>は、ライブラリを出す形です。
            <Code>cdylib</Code>はブラウザ用、<Code>rlib</Code>は
            <Code>main.rs</Code>から使うためのものです。
          </li>
          <li>
            <Code>[[bin]]</Code>
            は、ターミナル用のプログラムの名前と、元になるファイルです。
          </li>
          <li>
            <Code>serde</Code>
            は、Rustの値をほかの形式に変えるクレートです。JSONは
            <Code>serde_json</Code>が受け持ちます。
          </li>
          <li>
            <Code>wasm-bindgen</Code>
            は、JavaScriptとRustの間の受け渡しを作るクレートです。
          </li>
        </ul>
      </Section>

      <Section title="集計の結果を、JSONにできる型にする">
        <p>
          JavaScriptには、結果をJSONの文字列で渡します。<Code>derive</Code>に
          <Code>Serialize</Code>
          を足した型は、JSONに変えられます。先頭から<Code>Recurring</Code>
          の終わりまでを、次のコードに置き換えます。
        </p>
        <WriteCode
          file="src/summary.rs"
          action="先頭を置き換える"
          code={[
            excerpt(summarySource, "use std::cmp", "use crate::csv"),
            rustItem(summarySource, "pub struct Total"),
            rustItem(summarySource, "pub struct Recurring"),
          ].join("\n\n")}
        />
      </Section>

      <Section title="JavaScriptから見えるクラスを作る">
        <p>
          <Code>#[wasm_bindgen]</Code>
          を付けた型と関数だけが、JavaScriptから見えます。
        </p>
        <WriteCode file="src/lib.rs" action="新しいファイル" code={libSource} />
        <p>JavaScriptからは、次の形のクラスに見えます。</p>
        <Compare pairs={METHODS} />
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>pub mod</Code>は、ファイルの中身を、ライブラリの外（
            <Code>main.rs</Code>）からも使えるようにします。
          </li>
          <li>
            <Code>#[wasm_bindgen(constructor)]</Code>を付けた関数は、
            <Code>new Meisai()</Code>で呼ばれます。
          </li>
          <li>
            <Code>#[derive(Default)]</Code>は、空の<Code>rows</Code>
            を持つ値を作る<Code>Meisai::default()</Code>を用意します。
          </li>
          <li>
            <Code>add</Code>は明細を足すので<Code>&mut self</Code>、
            <Code>report</Code>は読むだけなので<Code>&self</Code>
            で借ります。
          </li>
          <li>
            <Code>Vec&lt;usize&gt;</Code>は、JavaScriptでは数の配列（
            <Code>Uint32Array</Code>）になります。
          </li>
          <li>
            <Code>Err</Code>を返すと、JavaScriptでは例外になります。
            <Code>?</Code>が、<Code>ParseError</Code>を<Code>JsError</Code>
            に変えて返します。
          </li>
        </ul>
      </Section>

      <Section title="ターミナルでも、同じ結果が出るか確かめる">
        <p>
          <Code>csv</Code>と<Code>summary</Code>は、ライブラリの
          <Code>meisai</Code>から取り込みます。<Code>mod csv;</Code>と
          <Code>mod summary;</Code>は消します。<Code>fn main</Code>
          より上を、次のコードに置き換えます。
        </p>
        <WriteCode
          file="src/main.rs"
          action="先頭を置き換える"
          code={excerpt(mainSource, "use std::error", "use meisai::")}
        />
        <Terminal run={RUNS.terminal} />
        <p>
          前のページまでと同じ結果です。集計を置く場所が変わっても、計算は変わっていません。
        </p>
      </Section>

      <Section title="WebAssemblyにする">
        <p>
          <Code>wasm-pack</Code>
          は、ライブラリをWebAssemblyにして、JavaScriptから読み込むファイルも一緒に作る道具です。1回だけ入れます。
        </p>
        <Terminal run={{ cmd: "npm install -g wasm-pack" }} />
        <p>
          <Code>meisai</Code>
          のフォルダでビルドします。最初の1回は、道具を取り込む行も出ます。行の頭の絵文字は、ターミナルによっては出ません。
        </p>
        <Terminal run={RUNS.build} />
        <p>
          <Code>Your wasm pkg is ready</Code>と出れば、できあがりです。
          <Code>Optional fields missing</Code>
          は、ほかの人に配るときの説明文が無いという案内で、このアプリには要りません。
          <Code>docs/pkg</Code>に、次のファイルができます。
        </p>
        <div className="not-prose overflow-hidden rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 pt-2 font-medium">
                  ファイル
                </th>
                <th scope="col" className="px-3 pt-2 font-medium">
                  役割
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {PKG_FILES.map(({ name, text }) => (
                <tr key={name} className="align-top">
                  <td className="px-3 py-2 text-foreground">
                    <code className="break-words text-xs">{name}</code>
                  </td>
                  <td className="px-3 py-2">{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Code>--target web</Code>
            は、ブラウザがそのまま読み込める形で出す指定です。
          </li>
          <li>
            <Code>--no-gitignore</Code>
            を付けないと、できたファイルはGitの対象から外れます。STEP
            15で一緒に公開するので付けます。
          </li>
        </ul>
        <Troubles items={TROUBLES} />
      </Section>

      <Section title="JavaScriptから呼ぶ">
        <p>
          できたファイルを読み込むと、<Code>Meisai</Code>
          はJavaScriptのクラスとして使えます。
        </p>
        <WasmBridge />
        <p>
          ターミナルと同じ集計が、JavaScriptから呼べました。次のページで、このコードを使って画面を作ります。
        </p>
      </Section>

      <Quiz
        question="明細を3回addしたあと、reportを呼びました。reportに明細を渡さなくてよいのは、なぜ？"
        options={[
          { label: "読んだ明細が、ブラウザに保存されているから" },
          {
            label: "読んだ行が、Rustの側のrowsに残っているから",
            correct: true,
          },
          { label: "JavaScriptが、明細を自動で渡し直すから" },
        ]}
        explanation="addは、読んだ行をRustの側のrowsに足します。reportはそのrowsを読むだけなので、引数は要りません。JavaScriptへは、集計した結果だけが返ります。"
      />

      <StepFiles step="step-13-wasm" files={FILES} />
    </RustPage>
  );
}
