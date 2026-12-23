import Quiz from "@/components/Quiz";
import PairTable from "@/features/course/ui/PairTable";
import RowTable from "@/features/course/ui/RowTable";
import Terminal from "@/features/course/ui/Terminal";
import Troubles from "@/features/course/ui/Troubles";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import InstallSteps from "@/features/go/setup/InstallSteps";
import { RUNS } from "@/features/go/setup/data";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import mainSource from "@tutorials/go/step-02-setup/main.go?raw";

const TROUBLES = [
  {
    symptom: (
      <>
        <Code>command not found: go</Code>
        のように、goが見つからないと出る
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
        <Code>go.mod file not found in current directory</Code>と出る
      </>
    ),
    fix: (
      <p>
        <Code>go.mod</Code>の無いフォルダで打っています。
        <Code>cd koshin</Code>で移ってから、もう一度打ちます。
      </p>
    ),
  },
  {
    symptom: (
      <>
        <Code>no Go files in</Code>と出る
      </>
    ),
    fix: (
      <p>
        <Code>main.go</Code>が、まだ保存されていないか、別のフォルダにあります。
        <Code>go.mod</Code>と同じ場所に置きます。
      </p>
    ),
  },
];

const COMMANDS = [
  ["npm init", "go mod init <name>"],
  ["node main.js", "go run ."],
  ["prettier --write .", "gofmt -w ."],
  ["eslint .", "go vet"],
  ["vitest run", "go test"],
  ["npm run build", "go build"],
] as const;

export default function Setup() {
  return (
    <GoPage
      path="/go/basics/setup"
      title="自分のPCで動かす"
      lead="Goを自分のPCに入れ、更新チェッカーのプロジェクトを作って、最初の1行を動かします。"
      goal={{
        before: "このサイトの中で、完成形を触る",
        after: "自分のPCで、自分の書いたGoが動く",
      }}
    >
      <Section title="Goを入れる">
        <p>使っているOSを選び、番号の順に進めます。</p>
        <InstallSteps />
      </Section>

      <Section title="プロジェクトを作る">
        <p>
          アプリを置きたい場所で、<Code>koshin</Code>
          というフォルダを作って移ります。名前は「更新」の読みです。
        </p>
        <Terminal run={{ cmd: "mkdir koshin\ncd koshin" }} />
        <p>
          <Code>go mod init</Code>は、<Code>npm init</Code>
          のように、プロジェクトの設定ファイルを作ります。Goでは、このひとまとまりをモジュールと呼びます。
        </p>
        <Terminal run={RUNS.init} />
        <p>
          VS Codeで<Code>koshin</Code>フォルダを開き、<Code>main.go</Code>
          というファイルを作ります。
        </p>
        <WriteCode
          file="main.go"
          action="新しいファイル"
          code={mainSource.trimEnd()}
        />
        <p>
          行の始まりの空白は、タブです。空白の数が違っていても動きますが、VS
          Codeで保存すると、決まった形に整います。整え方の設定は無く、どのプロジェクトも同じ見た目になります。
        </p>
      </Section>

      <Section title="動かす">
        <p>
          <Code>go run .</Code>の<Code>.</Code>
          は、いまのフォルダのことです。コンパイルしてから、続けて動かします。
        </p>
        <Terminal run={RUNS.hello} />
        <p>1行出たら、準備は終わりです。</p>
        <Troubles items={TROUBLES} />
      </Section>

      <Section title="コードの読み方">
        <Bullets>
          <li>
            <Code>package main</Code>
            は、このフォルダのコードが、そのまま動かせるプログラムだという印です。
          </li>
          <li>
            <Code>import "fmt"</Code>は、標準ライブラリの<Code>fmt</Code>
            を使う宣言です。読み込んだものは、<Code>fmt.Println</Code>
            のように、いつも名前を付けて呼びます。
          </li>
          <li>
            <Code>func main()</Code>が、動かしたときに最初に呼ばれます。
          </li>
          <li>行の終わりに、セミコロンは書きません。</li>
        </Bullets>
        <p>フォルダには、2つのファイルがあります。</p>
        <RowTable
          heads={["ファイル", "役割"]}
          rows={[
            [
              <Code key="mod">go.mod</Code>,
              "プロジェクトの名前と、使うGoのバージョン。package.jsonにあたる",
            ],
            [
              <Code key="main">main.go</Code>,
              "アプリのコード。同じフォルダに.goのファイルを足すと、importしなくても、互いの関数を呼べる",
            ],
          ]}
        />
        <p>
          整形も、よくある間違いの検査も、テストも、Goに初めから入っています。
        </p>
        <PairTable
          heads={["Node.jsでのコマンド", "Goのコマンド"]}
          pairs={COMMANDS}
        />
      </Section>

      <Quiz
        question='importに"os"を足して、使わないままgo run .を打つと、どうなる？'
        options={[
          { label: "使っていないという注意を出して、動く" },
          { label: "コンパイルエラーになり、動かない", correct: true },
          { label: "何も言わずに動く" },
        ]}
        explanation="使っていないimportと、使っていない変数は、コンパイルエラーになります。TypeScriptのnoUnusedLocalsを、いつも有効にした状態です。VS Codeで保存すると、使っていないimportは自動で消えます。"
      />

      <StepFiles step="step-02-setup" />
    </GoPage>
  );
}
