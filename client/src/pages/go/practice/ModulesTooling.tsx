import Quiz from "@/components/Quiz";
import PairTable from "@/features/course/ui/PairTable";
import RowTable from "@/features/course/ui/RowTable";
import Terminal from "@/features/course/ui/Terminal";
import Troubles from "@/features/course/ui/Troubles";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import AutoStart from "@/features/go/modules-tooling/AutoStart";
import BuildLab from "@/features/go/modules-tooling/BuildLab";
import { RUNS } from "@/features/go/modules-tooling/data";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import mainSource from "@tutorials/go/step-16-modules-tooling/main.go?raw";

const TROUBLES = [
  {
    symptom: "お気に入りのサイトが、消えたように見える",
    fix: (
      <p>
        一覧の場所が変わったためです。いままでの<Code>sites.txt</Code>と
        <Code>history.json</Code>
        を、起動したときに出る「一覧の場所」のフォルダに写します。
      </p>
    ),
  },
  {
    symptom: "「ポート8321を使えません」と出る",
    fix: (
      <p>
        更新チェッカーが、もう1つ動いていないかを確かめます。動いていれば、そのまま
        http://localhost:8321 を開けます。ほかのプログラムが使っているときは、
        <Code>-port 8322</Code>のように、別の番号で動かします。
      </p>
    ),
  },
  {
    symptom: "渡したファイルを開くと、確認できないアプリだと警告が出る",
    fix: (
      <p>
        MacやWindowsは、作った人の署名が無いアプリをインターネットから受け取ると、警告を出します。渡す相手がGoを使えるなら、コードを渡して、相手のPCで
        <Code>go install</Code>してもらうほうが簡単です。
      </p>
    ),
  },
];

export default function ModulesTooling() {
  return (
    <GoPage
      path="/go/practice/modules-tooling"
      title="1つのファイルにして、毎日使う"
      lead="画面のファイルも入れて、アプリを1つの実行ファイルにします。Goを入れていないPCでも動き、サインインしたときに自動で始められます。"
      goal={{
        before: "プロジェクトのフォルダで、go run .と打つ",
        after: "PCを開くと、更新チェッカーがもう動いている",
      }}
    >
      <Section title="画面のファイルを、中に入れる">
        <p>
          <Code>go build</Code>
          が作るのは、1つの実行ファイルです。いまのままでは、画面を開くのに
          <Code>web</Code>フォルダも要ります。<Code>embed</Code>
          を使って、画面のファイルも中に入れます。
        </p>
        <WriteCode
          file="main.go"
          action="全体を書き換える"
          code={mainSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>//go:embed web</Code>は、コンパイルのときに
            <Code>web</Code>フォルダを読み、すぐ下の変数に入れる印です。
            <Code>//</Code>の後ろに、空白は入れません。
          </li>
          <li>
            どこから動かしても同じ一覧を使えるように、お気に入りは、OSの決めた場所に置きます。
          </li>
          <li>
            先に<Code>net.Listen</Code>
            でポートを開くので、もう動いているときは、画面を開く前に理由を出して終わります。
          </li>
        </Bullets>
        <RowTable
          heads={["OS", "一覧の場所"]}
          rows={[
            [
              "Mac",
              <Code key="mac">~/Library/Application Support/koshin</Code>,
            ],
            ["Windows", <Code key="win">%AppData%\koshin</Code>],
            ["Linux", <Code key="linux">~/.config/koshin</Code>],
          ]}
        />
      </Section>

      <Section title="動かす">
        <p>
          <Code>-dir .</Code>
          を付けると、いままでと同じ、いまのフォルダの一覧を使います。
        </p>
        <Terminal run={RUNS.here} />
        <p>
          ブラウザが開き、画面が出ます。使える設定は、<Code>-help</Code>
          で一覧になります。
        </p>
        <Terminal run={RUNS.help} />
        <Troubles items={TROUBLES} />
      </Section>

      <Section title="仕上げに確かめる">
        <p>配る前に、いつもの3つを動かします。</p>
        <RowTable
          heads={["コマンド", "すること"]}
          rows={[
            [<Code>gofmt -w .</Code>, "全部のファイルの形を整える"],
            [
              <Code>go vet</Code>,
              "コンパイルは通るが、間違いらしい書き方を知らせる。何も出なければ問題なし",
            ],
            [<Code>go test</Code>, "決めたことが守られているかを確かめる"],
          ]}
        />
        <Terminal run={RUNS.test} />
      </Section>

      <Section title="別のPC用のファイルを作る">
        <BuildLab />
        <p>
          このアプリは標準ライブラリだけで書いてあるので、相手のOS用の道具を別に入れなくても作れます。
        </p>
      </Section>

      <Section title="サインインしたときに、自動で動かす">
        <AutoStart />
        <p>
          コードを直したら、動いているものを止めてから、
          <Code>go install</Code>をやり直します。
        </p>
      </Section>

      <Section title="ほかの人の部品を使うとき">
        <p>
          このアプリでは使いませんが、公開されている部品は、
          <Code>go get</Code>で足せます。
        </p>
        <PairTable
          heads={["Node.jsでの書き方", "Goでの書き方"]}
          pairs={[
            ["npm install <name>", "go get <module>"],
            ["package.json", "go.mod"],
            ["package-lock.json", "go.sum"],
            ["npm ci", "go mod download"],
            ["npm audit", "govulncheck ./..."],
          ]}
        />
        <p>
          <Code>go mod tidy</Code>
          は、使っていない部品の記録を消し、足りないものを足します。
          <Code>govulncheck</Code>は、
          <Code>go install golang.org/x/vuln/cmd/govulncheck@latest</Code>
          で入れます。
        </p>
      </Section>

      <Quiz
        question="できあがったkoshinだけを、Goの入っていない、同じ種類のPCへ写した。動く？"
        options={[
          { label: "動く。画面も出る", correct: true },
          { label: "Goを入れれば動く" },
          { label: "webフォルダも写せば動く" },
        ]}
        explanation="Goのコードも、使った標準ライブラリも、画面のファイルも、1つの実行ファイルに入っています。お気に入りの一覧は入っていないので、写した先では、空の一覧から始まります。"
      />

      <StepFiles step="step-16-modules-tooling" />
    </GoPage>
  );
}
