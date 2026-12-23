import Quiz from "@/components/Quiz";
import FolderMap from "@/features/rust/setup/FolderMap";
import InstallSteps from "@/features/rust/setup/InstallSteps";
import RunStatus from "@/features/rust/setup/RunStatus";
import { FIXES, RUNS } from "@/features/rust/setup/data";
import Compare from "@/features/rust/ui/Compare";
import PairTable from "@/features/course/ui/PairTable";
import FixLab from "@/features/course/ui/FixLab";
import RustPage from "@/features/rust/ui/RustPage";
import StepFiles from "@/features/rust/ui/StepFiles";
import Terminal from "@/features/course/ui/Terminal";
import Troubles from "@/features/course/ui/Troubles";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import mainSource from "@tutorials/rust/step-04-setup/src/main.rs?raw";

const INSTALL_TROUBLES = [
  {
    symptom: (
      <>
        <Code>command not found: cargo</Code>
        のように、cargoが見つからないと出る
      </>
    ),
    fix: (
      <p>
        ターミナルを開き直します。VS Codeの中のターミナルなら、VS
        Codeごと開き直します。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>existing installation of Rust</Code>のあとに
        <Code>Continue? (y/N)</Code>と聞かれる
      </>
    ),
    fix: (
      <p>
        Rustが、もうPCに入っています。続けるときは<Code>y</Code>
        を入れます。Enterだけを押すと、中止になります。
      </p>
    ),
  },
  {
    symptom: (
      <>
        Windowsで、<Code>Rust Visual C++ prerequisites</Code>のあとに
        <Code>Continue? (y/N)</Code>と聞かれる
      </>
    ),
    fix: (
      <p>
        C++のツールが足りません。Visual
        Studioのインストーラーで「C++によるデスクトップ開発」を選び、言語パックに英語を足して入れてから、
        <Code>y</Code>を入れます。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>rustup update</Code>のあとも、番号が古い
      </>
    ),
    fix: (
      <p>
        OSのパッケージなどで入れた古いRustが、先に使われています。要らなければ消します。残すなら、
        <Code>PATH</Code>で<Code>~/.cargo/bin</Code>を前に置きます。
      </p>
    ),
  },
];

const RUN_TROUBLES = [
  {
    symptom: (
      <>
        <Code>could not find `Cargo.toml`</Code>と出る
      </>
    ),
    fix: (
      <p>
        <Code>meisai</Code>フォルダの外で打っています。
        <Code>cd meisai</Code>で移ってから、もう一度打ちます。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>linker `cc` not found</Code>や
        <Code>linking with `cc` failed</Code>と出る
      </>
    ),
    fix: (
      <p>
        リンカーが使えない状態です。Macは「リンカーを入れる」のコマンドを打ち、Linuxは
        <Code>build-essential</Code>を入れてから、もう一度動かします。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>linker `link.exe` not found</Code>と出る
      </>
    ),
    fix: (
      <p>
        WindowsでC++のツールが足りないときに出ます。Visual
        Studioのインストーラーで「C++によるデスクトップ開発」を選び、言語パックに英語を足して入れます。VS
        Codeとは別のソフトです。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>feature `edition2024` is required</Code>と出る
      </>
    ),
    fix: (
      <p>
        Rustが古いときに出ます。<Code>cargo --version</Code>で番号を確かめ、
        <Code>rustup update</Code>で新しくします。
      </p>
    ),
  },
];

const SYNTAX = [
  { ts: 'const shop = "動画見放題";', rust: 'let shop = "動画見放題";' },
  { ts: "let yen = 990;", rust: "let mut yen = 990;" },
  {
    ts: "console.log(`${shop}は1年で${yen * 12}円`);",
    rust: 'println!("{shop}は1年で{}円", yen * 12);',
  },
];

const COMMANDS = [
  ["npm create", "cargo new"],
  ["npm install <name>", "cargo add <name>"],
  ["tsc --noEmit", "cargo check"],
  ["prettier --write .", "cargo fmt"],
  ["eslint .", "cargo clippy"],
  ["vitest run", "cargo test"],
] as const;

export default function Setup() {
  return (
    <RustPage
      path="/rust/model/setup"
      title="自分のPCで動かす"
      lead="ここからは、自分のPCにRustを入れて作ります。最初に、1つの支払いを1年続けたときの額を計算します。"
      goal={{
        before: "図と演習を、ブラウザの中で動かす",
        after: "自分のPCでRustを動かし、1つの支払いの1年分の額を計算する",
      }}
    >
      <Section title="Rustを入れる">
        <p>
          使っているOSを選び、番号の順に進めます。LinuxやWSLで使うときは、Macを選びます。
        </p>
        <InstallSteps />
        <p>途中で止まったら、出た文と同じものを開いてください。</p>
        <Troubles items={INSTALL_TROUBLES} />
      </Section>

      <Section title="プロジェクトを作る">
        <p>
          <Code>cargo new</Code>は、<Code>npm create</Code>
          のように、フォルダと最初のファイルを作ります。Gitの準備もするので、ほかのGitリポジトリの中ではなく、アプリを置きたい場所で打ちます。名前の
          <Code>meisai</Code>は、あとのページでも使います。
        </p>
        <Terminal run={RUNS.create} />
        <p>
          できたフォルダに移ります。VS Codeでも、この<Code>meisai</Code>
          フォルダを開いておきます。
        </p>
        <Terminal run={{ cmd: "cd meisai" }} />
        <FolderMap />
      </Section>

      <Section title="動かす">
        <p>
          <Code>meisai</Code>フォルダの中で、<Code>cargo run</Code>
          を打ちます。作ったばかりの<Code>src/main.rs</Code>
          には、文字を1行出すコードが入っています。結果の中のフォルダの場所と時間は、PCによって違います。
        </p>
        <Terminal run={RUNS.hello} />
        <p>
          最後の行が、プログラムの出した文字です。その上の3行は進み具合で、以後のページの結果では省きます。
        </p>
        <RunStatus />
        <p>同じ結果にならないときは、出た文と同じものを開いてください。</p>
        <Troubles items={RUN_TROUBLES} />
      </Section>

      <Section title="1年分の額を計算する">
        <p>
          <Code>src/main.rs</Code>を書き換えて、もう一度動かします。
        </p>
        <WriteCode
          file="src/main.rs"
          action="全体を書き換える"
          code={mainSource}
        />
        <Terminal run={RUNS.year} />
        <p>
          1か月1290円の支払いは、1年で15480円になりました。TypeScriptの書き方と並べると、こうなります。
        </p>
        <Compare pairs={SYNTAX} />
        <Bullets>
          <li>
            <Code>println!</Code>や<Code>vec!</Code>の<Code>!</Code>
            は、コンパイルするときにコードへ置き換わる「マクロ」の印です。
          </li>
          <li>
            <Code>{"{}"}</Code>の中に計算は書けないので、
            <Code>yen * 12</Code>は後ろに書きます。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.raise} />

      <Section title="よく使うコマンド">
        <p>
          <Code>cargo</Code>
          は、npmのほかに、型チェック・整形・テストの役割も持っています。
          <Code>cargo add</Code>はSTEP 9、<Code>cargo test</Code>はSTEP
          12で使います。<Code>cargo check</Code>・<Code>cargo fmt</Code>・
          <Code>cargo clippy</Code>
          は、自分でコードを書き足すときに使えます。
        </p>
        <PairTable
          heads={["npmなどのコマンド", "cargoのコマンド"]}
          pairs={COMMANDS}
        />
      </Section>

      <Quiz
        question="2つ並んだprintln!の、2つ目の行に型の間違いがある。cargo runを打つと、どうなる？"
        options={[
          { label: "1つ目の行だけ表示して、2つ目で止まる" },
          { label: "間違いの行を飛ばして、最後まで動く" },
          { label: "何も表示せず、間違いの場所を知らせる", correct: true },
        ]}
        explanation="cargo runは、動かす前にコード全体を調べます。間違いが1つでもあるとプログラムができないので、1つ目の行も動きません。TypeScriptは、型を調べずに動かす設定なら、1つ目の行が表示されます。"
      />

      <StepFiles step="step-04-setup" />
    </RustPage>
  );
}
