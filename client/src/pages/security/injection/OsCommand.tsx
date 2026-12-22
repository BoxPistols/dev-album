import { Ban, FileText, Server, Terminal, UserX } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { osCommand } from "@/features/security/labs/osCommand";
import {
  AttackFlow,
  Code,
  DefenseList,
  ExampleCode,
  FiveW1H,
  PageHeader,
  Section,
  TD_CLASS,
  TH_CLASS,
} from "@/features/security/ui/PageParts";

// シェルが特別に読む記号。演習の入力例と対応させる
const SHELL_SYNTAX = [
  { mark: ";", meaning: "前のコマンドの後に、次のコマンドを実行する" },
  { mark: "&&", meaning: "前のコマンドが成功したら、次を実行する" },
  { mark: "|", meaning: "前のコマンドの出力を、次のコマンドに渡す" },
  { mark: "改行", meaning: "; と同じく、コマンドの区切りになる" },
  {
    mark: "$( ) と ` `",
    meaning: "中のコマンドを先に実行し、その出力で置き換える",
  },
];

export default function OsCommand() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={8}
            title="OSコマンドインジェクション"
            lead={
              <p>
                サーバーのプログラムがOSのコマンドを呼ぶとき、利用者の入力をコマンドの文字列につなぐと、入力の中の記号をシェルが区切りや置換として読みます。
                このページでは、管理画面の疎通確認から別のコマンドが動く様子を観察し、シェルを通さない呼び方に直します。
              </p>
            }
          />

          <WhyNowBox tags={["A05:2025 Injection", "CWE-78", "execFile"]}>
            <p>
              米国CISAが「実際に悪用された脆弱性」として登録する一覧（KEV）を弱点の種類で数えると、2026年に登録されたものではOSコマンドインジェクション（CWE-78）が最も多くなっています。
              対象の多くはネットワーク機器や管理用のWeb画面で、入力をコマンドにつなぐ形は今も繰り返し見つかっています。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="何が起きるのか">
              <AttackFlow
                caption="OSコマンドインジェクションの流れ"
                vulnerable={[
                  {
                    icon: UserX,
                    actor: "運用担当者（許可の範囲を超えようとしている）",
                    text: (
                      <>
                        宛先の後ろに <Code>;</Code> で別のコマンドを足して送る
                      </>
                    ),
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "宛先をコマンドの文字列につなぎ、シェルに渡す",
                    mark: "danger",
                  },
                  {
                    icon: Terminal,
                    actor: "シェル",
                    text: (
                      <>
                        <Code>;</Code> の後ろも別のコマンドとして実行する
                      </>
                    ),
                  },
                  {
                    icon: FileText,
                    actor: "結果",
                    text: "サーバーの中のファイルの内容が画面に出る",
                  },
                ]}
                fixed={[
                  { icon: UserX, actor: "運用担当者", text: "同じ値を送る" },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "宛先の形を確かめ、ホスト名の文字以外を含むので断る",
                    mark: "safe",
                  },
                  {
                    icon: Terminal,
                    actor: "ping",
                    text: "起動しない。形が正しい宛先だけを、シェルを通さず引数の配列で渡す",
                  },
                  {
                    icon: Ban,
                    actor: "結果",
                    text: "エラーを返し、コマンドは足されない",
                  },
                ]}
              />
              <p>
                次のコードは、管理画面で入力された宛先に <Code>ping</Code>{" "}
                を送ります。
              </p>
              <ExampleCode
                code={`shell.exec('ping -c 1 ' + host);`}
                language="js"
                title="入力をコマンドの文字列につないでいる"
              />
              <p>
                この呼び方では、できあがった文字列全体をシェルが読みます。シェルにとって、次の記号は文字ではなく構文です。
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">
                    シェルが構文として読む記号
                  </caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        記号
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        シェルの解釈
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {SHELL_SYNTAX.map((row) => (
                      <tr key={row.mark}>
                        <th scope="row" className={TH_CLASS}>
                          <Code>{row.mark}</Code>
                        </th>
                        <td className={TD_CLASS}>{row.meaning}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                宛先に <Code>example.com; whoami</Code> を入れると、シェルは{" "}
                <Code>ping</Code> と <Code>whoami</Code>{" "}
                の2つのコマンドとして実行します。コマンドはWebサーバーの実行ユーザーの権限で動くので、そのユーザーが読めるファイル（設定ファイルの秘密など）はすべて読めます。
              </p>
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="OSコマンドインジェクションの5W1H"
                row={{
                  who: "コマンドにつながる入力を送れる人。この演習では管理画面に入れる運用担当者で、許された範囲を超えた操作になる",
                  what: "サーバー上での任意のコマンドの実行。ファイルの読み書き、秘密の持ち出し、ほかのサーバーへの足がかり",
                  when: "入力を含む文字列を、シェルを通して実行したとき",
                  where:
                    "画像の変換、疎通確認、圧縮、メールの送信など、外部のコマンドを呼ぶ処理",
                  why: "入力とコマンドの構文が同じ文字列に混ざり、シェルが記号を構文として解釈するから",
                  how: "コマンドを呼ばずに言語の機能で済ませる。呼ぶ場合はシェルを通さず、引数を配列で渡し、入力を許可リストで検証する",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              コマンドは模擬のシェルと仮想のファイルシステムで動き、実在のサーバーには何も届きません。設定ファイルの値もすべて架空のものです。
            </InfoBox>
          </div>

          <section aria-labelledby="lab-os">
            <h2
              id="lab-os"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習: 疎通確認から別のコマンドを動かす
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                「サーバーの中」には、シェルが文字列をいくつのコマンドに分けて実行したかが表示されます。
                区切りの記号がない <Code>$(whoami).example.com</Code>{" "}
                でも、置換によってコマンドが先に動くことを確かめてください。
              </p>
            </div>
            <SecurityLab scenario={osCommand} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="記号を取り除く対策が続かない理由">
              <p>
                <Code>;</Code>{" "}
                を取り除けば止まりそうに見えますが、区切りの記号は上の表のとおり複数あり、置換の書き方もあります。
                シェルの種類によって特別な記号は変わり、どれかを忘れれば成立します。テストには、
                <Code>;</Code> 以外の記号を使うものを入れてあります。
              </p>
              <p>
                確実な方法は、入力をシェルに読ませないことです。Node.jsの{" "}
                <Code>execFile</Code>{" "}
                は、プログラムの名前と引数の配列を受け取り、シェルを通さずに起動します。入力は配列の1つの要素として渡るので、
                <Code>;</Code>{" "}
                が入っていても、それを含む1つの宛先として扱われます。
              </p>
              <ExampleCode
                code={`// 宛先の文字種を制限し、先頭のハイフンを拒否する
if (!/^[a-zA-Z0-9.-]+$/.test(host) || host.startsWith('-')) {
  return res.status(400).send('宛先の形式が正しくありません');
}
// シェルを通さず、引数を配列で渡す
execFile('ping', ['-c', '1', host]);`}
                language="js"
                title="シェルを通さない呼び方"
              />
              <InfoBox type="info" title="先頭の - に注意する">
                シェルを通さなくても、<Code>-</Code>{" "}
                で始まる値はコマンドがオプションとして読むことがあります。宛先の位置に{" "}
                <Code>-c</Code>{" "}
                のような値が入ると、宛先ではなく設定として解釈されます。許可リストの検証と組み合わせ、多くのコマンドが受け付ける{" "}
                <Code>--</Code>（ここから後ろはオプションではない）も使えます。
              </InfoBox>
            </Section>

            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      OSのコマンドを呼ばない。
                    </strong>
                    ファイルの操作、圧縮、画像の変換、DNSの問い合わせなどは、言語の標準機能やライブラリで済ませます。OWASPのチートシートも最初にこれを挙げています。
                  </>,
                  <>
                    <strong className="text-foreground">
                      呼ぶ場合はシェルを通さない。
                    </strong>
                    <Code>exec</Code> ではなく <Code>execFile</Code> や{" "}
                    <Code>spawn</Code> を使い、引数を配列で渡します。
                  </>,
                  <>
                    <strong className="text-foreground">
                      入力は許可リストで検証する。
                    </strong>
                    「危険な記号を拒否する」のではなく、「許す形に合うものだけを通す」形にします。
                  </>,
                  <>
                    <strong className="text-foreground">
                      実行ユーザーの権限を絞る。
                    </strong>
                    Webサーバーのユーザーが秘密のファイルを読めなければ、成立したときの被害が小さくなります。
                  </>,
                ]}
              />
              <InfoBox type="info" title="形を変えて現れる注入">
                入力を別の解釈器に渡す形は、OSのコマンドに限りません。テンプレートエンジンに利用者の文字列をテンプレートとして渡すサーバーサイドテンプレートインジェクション（SSTI）も同じ構造です。
                AIの道具をつなぐMCPのクライアントでも、接続先が返したURLがOSのコマンドに渡る欠陥が報告されています（mcp-remote、GHSA-6xpm-ggf7-wc3p）。
              </InfoBox>
            </Section>

            <Quiz
              question="ファイル名を受け取り、convertコマンドで画像を縮小する処理がある。最も根本的な対策はどれか"
              options={[
                { label: "ファイル名から ; と | を取り除いてからexecに渡す" },
                {
                  label:
                    "画像処理のライブラリを使い、コマンドを呼ばない形に変える",
                  correct: true,
                },
                { label: "ファイル名を大文字に変換する" },
                { label: "コマンドの実行結果を画面に出さないようにする" },
              ]}
              explanation="コマンドを呼ばなければ、シェルの解釈そのものが起きません。記号を取り除く方法は別の記号や置換で回避されます。結果を画面に出さなくても、コマンドは実行されています（結果を見ずに副作用だけを狙う攻撃もあります）。"
            />

            <PageSources path="/security/injection/os-command" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
