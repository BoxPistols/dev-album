import { Ban, FileText, FolderOpen, Server, UserX } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { pathTraversal } from "@/features/security/labs/pathTraversal";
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

// 素朴な対策が見落とす入力。演習のテストと対応させる
const PITFALLS = [
  {
    input: "..%2f",
    naive: "デコード前の生のURLから ../ を探して断る",
    why: "検査のあとでクエリがデコードされ、../ になる。デコード後の値で検査すれば止まる",
  },
  {
    input: "....//",
    naive: "../ を1回だけ取り除く",
    why: "取り除いた残りがつながり、../ に戻る",
  },
  {
    input: "/etc/passwd",
    naive: "path.resolveに変えて検査を省く",
    why: "resolveは絶対パスを渡されると基準を無視する",
  },
  {
    input: "../manuals-internal/…",
    naive: "startsWith(MANUAL_DIR) で比べる",
    why: "名前の先頭が同じ隣のディレクトリが通る。末尾に / を付けて比べる",
  },
];

export default function PathTraversal() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={10}
            title="パストラバーサル"
            lead={
              <p>
                利用者の入力をファイルのパスにつなぐと、<Code>../</Code>{" "}
                がディレクトリの移動として解決され、公開するつもりのないファイルまで読めます。
                このページでは説明書のダウンロードから設定ファイルの秘密が見える様子を観察し、解決した後のパスで確かめる形に直します。
              </p>
            }
          />

          <WhyNowBox
            tags={["A01:2025 Broken Access Control", "CWE-22", "パスの正規化"]}
          >
            <p>
              パストラバーサルは、OWASP Top
              10:2025ではアクセス制御の不備（A01）に含まれています。どのファイルを読んでよいかという「対象の範囲」の確認が欠けている点で、前のページのIDORと同じ構造です。
              CISAの悪用済み脆弱性の一覧（KEV）でも、2026年に登録されたものの上位に入っています。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="何が起きるのか">
              <AttackFlow
                caption="パストラバーサルの流れ"
                vulnerable={[
                  {
                    icon: UserX,
                    actor: "攻撃者",
                    text: (
                      <>
                        ファイル名に <Code>../</Code> を入れて送る
                      </>
                    ),
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "ファイル名を公開ディレクトリのパスにつなぐ",
                    mark: "danger",
                  },
                  {
                    icon: FolderOpen,
                    actor: "ファイル",
                    text: "公開ディレクトリの外の設定ファイルを読む",
                  },
                  {
                    icon: FileText,
                    actor: "結果",
                    text: "データベースのパスワードがダウンロードされる",
                  },
                ]}
                fixed={[
                  { icon: UserX, actor: "攻撃者", text: "同じ値を送る" },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "パスを解決したあとで、公開ディレクトリの中かを確かめる",
                    mark: "safe",
                  },
                  {
                    icon: FolderOpen,
                    actor: "ファイル",
                    text: "外を指すので読まない",
                  },
                  {
                    icon: Ban,
                    actor: "結果",
                    text: "エラーを返し、設定ファイルは出ない",
                  },
                ]}
              />
              <ExampleCode
                code={`const MANUAL_DIR = '/srv/app/public/manuals';
app.get('/download', (req, res) => {
  const file = path.join(MANUAL_DIR, req.query.file);
  res.send(fs.readFileSync(file));
});`}
                language="js"
                title="入力をパスにつないでいる"
              />
              <p>
                <Code>file=notebook-a5.txt</Code> なら{" "}
                <Code>/srv/app/public/manuals/notebook-a5.txt</Code>{" "}
                を読みます。<Code>file=../../.env</Code> なら、
                <Code>path.join</Code> が <Code>..</Code>{" "}
                を「1つ上のディレクトリ」として解決し、
                <Code>
                  /srv/app/.env
                </Code> を読みます。ファイルシステムにとって <Code>../</Code>{" "}
                は正しいパスの書き方なので、どこにもエラーは出ません。
              </p>
              <p>
                <Code>..</Code> はルートより上には行けないため、
                <Code>../</Code>{" "}
                を多めに重ねれば段数を正確に数えなくてもルートに届きます。
              </p>
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="パストラバーサルの5W1H"
                row={{
                  who: "ファイル名を指定できる人。この演習ではログイン不要の訪問者",
                  what: "基準ディレクトリの外にあるファイル。設定ファイルの秘密、アプリのソース、OSのファイル",
                  when: "ファイル名やパスを利用者の入力から受け取って、読み書きするとき",
                  where:
                    "ダウンロード、画像の表示、テンプレートの選択、アップロードの保存先など",
                  why: "../ や絶対パスがファイルシステム上で解決され、基準ディレクトリの外を指せるから",
                  how: "入力をパスに入れず、IDとの対応表で引く。入力を使う場合は、解決した後のパスが基準の中にあるかを確かめる",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              ファイルは仮想のファイルシステムにあり、パスワードや秘密の値はすべて架空のものです。
            </InfoBox>
          </div>

          <section aria-labelledby="lab-path">
            <h2
              id="lab-path"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習: 説明書のダウンロードから設定ファイルを読む
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                「サーバーの中」のファイルの行には、要求したパスと、実際に読んだ（解決した）パスが並びます。
                入力の文字列ではなく、解決した後のパスがどこを指しているかを見てください。
              </p>
            </div>
            <SecurityLab scenario={pathTraversal} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="文字列で探す対策が漏れる理由">
              <p>
                入力の中の <Code>../</Code>{" "}
                を探して取り除く方法は、表記の違いに弱く、取り除いた結果が新しい{" "}
                <Code>../</Code>{" "}
                を作ることもあります。演習のテストは、次の入力で素朴な対策を落とします。
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">
                    素朴な対策が見落とす入力
                  </caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        入力
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        すり抜ける対策
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        理由
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {PITFALLS.map((row) => (
                      <tr key={row.input}>
                        <th scope="row" className={TH_CLASS}>
                          <Code>{row.input}</Code>
                        </th>
                        <td className={TD_CLASS}>{row.naive}</td>
                        <td className={TD_CLASS}>{row.why}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                入力の形を調べるのではなく、ファイルシステムと同じ規則で解決した結果を調べます。
              </p>
              <ExampleCode
                code={`const resolved = path.resolve(MANUAL_DIR, req.query.file);
if (!resolved.startsWith(MANUAL_DIR + '/')) {
  return res.status(404).send('説明書が見つかりません');
}`}
                language="js"
                title="解決した後のパスで確かめる"
              />
            </Section>

            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      入力をパスに使わない。
                    </strong>
                    説明書にIDを振り、IDとファイル名の対応表から引きます。対応表にないIDは存在しない扱いにします。
                  </>,
                  <>
                    <strong className="text-foreground">
                      使う場合は、解決した後に基準の中か確かめる。
                    </strong>
                    基準ディレクトリの末尾に <Code>/</Code>{" "}
                    を付けて比べます。シンボリックリンクがある環境では、実体のパス（realpath）で比べます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      デコードは1回だけにする。
                    </strong>
                    検査の後でもう一度デコードすると、<Code>%252e</Code>{" "}
                    のような二重に符号化した入力が検査を通った後に{" "}
                    <Code>../</Code> に戻ります。
                  </>,
                  <>
                    <strong className="text-foreground">
                      公開するファイルと秘密を同じ場所に置かない。
                    </strong>
                    アプリの実行ユーザーが読めるファイルを絞れば、成立したときの被害が小さくなります。
                  </>,
                ]}
              />
              <InfoBox
                type="info"
                title="アップロードの保存先にも同じ問題がある"
              >
                書き込みの側では、アップロードされたファイル名をそのまま保存先に使うと、基準の外に書き込まれます。
                保存するときのファイル名はサーバーが決め（ランダムな名前など）、元のファイル名は表示用にデータベースへ残します。
              </InfoBox>
            </Section>

            <Quiz
              question="画像を返す /img?name= で、nameに含まれる '../' を空文字に置き換えてからpath.joinしている。この対策について正しいものはどれか"
              options={[
                { label: "../ がなくなるので、基準の外は指せない" },
                {
                  label:
                    "....// のような入力は置き換えの後に ../ に戻るため、基準の外を指せる",
                  correct: true,
                },
                { label: "画像のファイルなら、外を指されても問題はない" },
                { label: "path.joinを使っているので安全" },
              ]}
              explanation="置き換えを1回だけ行うと、取り除いた残りがつながって ../ になります。繰り返し置き換えても、絶対パスや別の表記が残ります。入力の文字列ではなく、解決した後のパスが基準の中にあるかを確かめます。"
            />

            <PageSources path="/security/access/path-traversal" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
