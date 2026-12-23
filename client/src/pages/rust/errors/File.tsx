import Quiz from "@/components/Quiz";
import { excerpt, rustItem, rustItems } from "@/features/rust/core/rust-source";
import EmbedOrRead from "@/features/rust/file/EmbedOrRead";
import EncodingLab from "@/features/rust/file/EncodingLab";
import FailureMap from "@/features/rust/file/FailureMap";
import OwnFileSteps from "@/features/rust/file/OwnFileSteps";
import PracticeFile from "@/features/rust/file/PracticeFile";
import { FIXES, RUNS } from "@/features/rust/file/data";
import Compare from "@/features/rust/ui/Compare";
import FixLab from "@/features/course/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/course/ui/Terminal";
import Troubles from "@/features/course/ui/Troubles";
import {
  Bullets,
  Code,
  PageLink,
  Section,
  WriteCode,
} from "@/features/course/ui/parts";
import cargoToml from "@tutorials/rust/step-09-file/Cargo.toml?raw";
import csvSource from "@tutorials/rust/step-09-file/src/csv.rs?raw";
import mainSource from "@tutorials/rust/step-09-file/src/main.rs?raw";

const NODE = [
  { ts: "process.argv", rust: "env::args()" },
  { ts: "readFileSync(path)", rust: "fs::read(path)" },
  { ts: "console.error(…)", rust: "eprintln!(…)" },
  { ts: "process.exit(1)", rust: "process::exit(1)" },
];

const TROUBLES = [
  {
    symptom: "ファイルはあるのに、os error 2と出る",
    fix: (
      <p>
        ファイルの場所や名前に空白があると、そこで2つに分かれます。
        <Code>
          cargo run -- <span className="inline-block">"カード 明細.csv"</span>
        </Code>
        のように、<Code>"</Code>で囲みます。
      </p>
    ),
  },
  {
    symptom: "「日付」の列が見つかりません",
    fix: (
      <>
        <p>
          明細をVS
          Codeで開き、上のほうの行を見ます。見出しの行が無ければ、明細の写しを作り、1行目に
          <Code>日付,店名,金額</Code>
          のような見出しを足します。列の順番は、明細に合わせます。文字が化けて見えるときは、書き足す前に、下の「明細をVS
          Codeで開くと、文字が化けて見える」のとおりに開き直します。
        </p>
        <p>
          日付の列に別の名前が付いていれば、<Code>src/csv.rs</Code>の
          <Code>DATE</Code>に、その名前を足します。
        </p>
        <p>
          見出しがあるのに見つからないときは、UTF-8でもShift_JISでもないことがあります。表計算ソフトで開き、「CSV
          UTF-8」の形で保存し直します。
        </p>
      </>
    ),
  },
  {
    symptom: "「店名」や「金額」の列が見つかりません",
    fix: (
      <p>
        見出しに書いてある名前を、<Code>src/csv.rs</Code>の<Code>SHOP</Code>か
        <Code>YEN</Code>に足します。
      </p>
    ),
  },
  {
    symptom: "ほとんどの行が「読めずに飛ばした行」に入る",
    fix: (
      <p>
        日付が、<Code>261005</Code>や<Code>20261005</Code>
        のように、数字だけになっていないかを見ます。STEP 16の
        <PageLink href="/rust/web/raises#digits-only">
          「数字だけの日付も読む」
        </PageLink>
        にある<Code>read_month</Code>
        に置き換えると、読めるようになります。先に置き換えても、次のページからのコードはそのまま使えます。
      </p>
    ),
  },
  {
    symptom: "明細をVS Codeで開くと、文字が化けて見える",
    fix: (
      <p>
        画面の右下の「UTF-8」を押し、「エンコード付きで再度開く」（Reopen with
        Encoding）から「Japanese (Shift
        JIS)」を選びます。見るだけなら、アプリの結果は変わりません。化けたまま書き足して保存すると、店名が元に戻らなくなります。
      </p>
    ),
  },
];

export default function File() {
  return (
    <RustPage
      path="/rust/errors/file"
      title="自分の明細を読む"
      lead="ここまでは、サンプルの明細をプログラムに埋め込んでいました。ファイルの名前を渡して読むようにし、自分の明細で動かします。"
      goal={{
        before: "プログラムに埋め込んだサンプルを読む",
        after: "自分の明細のファイルを読む。Shift_JISでも文字化けしない",
      }}
    >
      <Section title="動かすときに、ファイルを読む">
        <p>
          <Code>include_str!</Code>
          では、明細を替えるたびにコードを書き換えます。<Code>fs::read</Code>
          なら、同じプログラムのまま、渡したファイルを読めます。
        </p>
        <EmbedOrRead />
      </Section>

      <Section title="文字コードを見分ける">
        <p>
          カードの明細には、Shift_JISという文字コードで保存したものがあります。保存したときと違う文字コードで読むと、別の文字になります。
        </p>
        <EncodingLab />
        <p>
          UTF-8には並び方の決まりがあり、合わないバイトがあれば失敗になります。Shift_JISとして読むと、合わなくても別の文字にして進みます。そこで、先にUTF-8として読み、失敗したらShift_JISとして読みます。
        </p>
      </Section>

      <Section title="ファイルを読むコードを書く">
        <p>
          Shift_JISを読むところは、<Code>encoding_rs</Code>
          というライブラリに任せます。Rustでは、ライブラリをクレートと呼びます。
        </p>
        <WriteCode
          file="Cargo.toml"
          action="[dependencies]の下に足す"
          code={excerpt(cargoToml, "encoding_rs", "encoding_rs")}
        />
        <p>
          次に<Code>cargo run</Code>したとき、自動でダウンロードされます。
          <Code>npm install</Code>にあたる<Code>cargo add encoding_rs</Code>
          でも足せます。
        </p>
        <WriteCode
          file="src/main.rs"
          action="mod csv;の下に足す"
          code={excerpt(mainSource, "use std::error", "use encoding_rs")}
        />
        <WriteCode
          file="src/main.rs"
          action="showの前に足す"
          code={rustItem(mainSource, "fn read_text")}
        />
        <Bullets>
          <li>
            <Code>{"use std::{env, fs, io, process};"}</Code>のように、
            <Code>{"{}"}</Code>に並べると、まとめて書けます。
          </li>
          <li>
            <Code>fs::read</Code>は、ファイルの中身を、バイトの並び（
            <Code>Vec&lt;u8&gt;</Code>）で返します。
          </li>
          <li>
            <Code>if let Ok(text) = …</Code>は、<Code>Ok</Code>
            のときだけ中身を取り出し、<Code>{"{}"}</Code>の中へ進みます。
            <Code>match</Code>の1つの場合だけを書く形です。
          </li>
          <li>
            <Code>decode</Code>は、3つの値を返します。使わない2つは、
            <Code>_</Code>と書いて受け取りません。
          </li>
          <li>
            <Code>to_string()</Code>と<Code>into_owned()</Code>
            は、どちらも、持ち主のある<Code>String</Code>にして返します。
          </li>
        </Bullets>
      </Section>

      <Section title="失敗を、1か所で受ける">
        <p>
          読む処理を<Code>run</Code>にまとめます。どの失敗も、<Code>?</Code>か
          <Code>return Err(…)</Code>で<Code>run</Code>の外へ返し、
          <Code>main</Code>が理由を表示します。
        </p>
        <FailureMap />
        <p>
          失敗ごとに型が違うので、<Code>run</Code>の戻り値には
          <Code>Box&lt;dyn Error&gt;</Code>と書きます。<Code>Error</Code>
          を実装した型なら、どれでも入る箱です。<Code>ParseError</Code>にも、
          <Code>Error</Code>を実装します。
        </p>
        <WriteCode
          file="src/csv.rs"
          action="先頭に足す"
          code={excerpt(csvSource, "use std::error", "use std::error")}
        />
        <WriteCode
          file="src/csv.rs"
          action="Displayの実装のあとに足す"
          code={excerpt(csvSource, "impl Error for", "impl Error for")}
        />
        <p>
          <Code>Error</Code>
          のように、型が持つ機能を決めるものを、トレイト（trait）と呼びます。
          <Code>impl … for …</Code>は、TypeScriptの<Code>implements</Code>
          にあたります。<Code>Error</Code>に要る<Code>Debug</Code>と
          <Code>Display</Code>は、もう付いているので、中身は空で足ります。
        </p>
        <WriteCode
          file="src/main.rs"
          action="mainを置き換える"
          code={rustItems(mainSource, "fn main", "fn run")}
        />
        <p>Node.jsの書き方と並べると、こうなります。</p>
        <Compare pairs={NODE} />
        <Bullets>
          <li>
            <Code>env::args()</Code>の1つ目は、プログラムの名前です。
            <Code>process.argv</Code>と違い、飛ばすのは1つだけなので、
            <Code>skip(1)</Code>と書きます。
          </li>
          <li>
            <Code>csv::parse(&read_text(path)?)?</Code>の<Code>?</Code>
            は、内側がファイルを開けない失敗を、外側が列の無い失敗を返します。
          </li>
          <li>
            <Code>.into()</Code>は、文字列を、戻り値の型に合わせて箱に入れます。
          </li>
          <li>
            <Code>Ok(())</Code>は、返す値が無い成功です。<Code>()</Code>
            は、TypeScriptの<Code>void</Code>にあたります。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.errors} />

      <Section title="ファイルを渡して動かす">
        <p>
          <Code>--</Code>の後ろに書いたものが、プログラムに渡ります。
        </p>
        <Terminal run={RUNS.sample} />
        <p>
          前と同じ30件が、ファイルから読めました。名前を渡さないときや、ファイルが無いときは、理由が出ます。
        </p>
        <Terminal run={RUNS.noArgs} />
        <Terminal run={RUNS.noFile} />
        <p>
          <Code>No such file or directory</Code>
          の行は、OSが返す理由です。Windowsでは、違う文になります。
        </p>
      </Section>

      <Section title="Shift_JISの明細を読む">
        <p>練習用の明細で、文字が化けないことを確かめます。</p>
        <PracticeFile />
        <p>
          保存したファイルを、<Code>sample.csv</Code>
          と同じ場所へ移して動かします。
        </p>
        <Terminal run={RUNS.shiftJis} />
        <p>
          Shift_JISのファイルから、店名を読めました。同じファイルをVS
          Codeで開くと、UTF-8として読むので、文字が化けて見えます。
        </p>
      </Section>

      <Section id="own-file" title="自分の明細で動かす">
        <p>
          手元に自分の明細があれば、読んでみましょう。無ければ、サンプルのまま次のページへ進めます。
        </p>
        <OwnFileSteps />
        <p>
          このプログラムは、自分のPCの中でファイルを読むだけです。明細をどこにも送りません。
        </p>
        <Troubles items={TROUBLES} />
      </Section>

      <Quiz
        question="read_textを、先にShift_JISとして読む順番に変えました。UTF-8で保存した明細を渡すと、どうなる？"
        options={[
          { label: "読めずに失敗となり、次にUTF-8として読む" },
          { label: "別の文字になったまま、最後まで読む", correct: true },
          { label: "文字コードが違うと分かり、そこで止まる" },
        ]}
        explanation="Shift_JISとして読むと、合わないバイトも別の文字にして進みます。失敗にならないので、UTF-8として読むところまで進みません。見出しも別の文字になるので、アプリは「日付」の列が見つからないと出して終わります。合わないことが分かるUTF-8を、先に試します。"
      />

      <StepFiles step="step-09-file" />
    </RustPage>
  );
}
