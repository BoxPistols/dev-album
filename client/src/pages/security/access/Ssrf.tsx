import { Ban, FileText, Network, Server, UserX } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { ssrf } from "@/features/security/labs/ssrf";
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

// 同じ宛先を指す別の書き方。演習のテストと対応させる
const SPELLINGS = [
  { input: "http://169.254.169.254/", note: "そのままの表記" },
  {
    input: "http://2852039166/",
    note: "10進数の1つの数。URLの解釈で169.254.169.254に直る",
  },
  { input: "http://0xa9fea9fe/", note: "16進数。同じく直る" },
  {
    input: "http://metadata.evil.example/",
    note: "攻撃者のDNSが内部のIPを返す名前",
  },
  {
    input: "https://images.example/go?to=…",
    note: "許可したサイトのリダイレクトを経由する",
  },
];

export default function Ssrf() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={12}
            title="サーバーサイドリクエストフォージェリ（SSRF）"
            lead={
              <p>
                利用者が指定したURLをサーバーが取得する機能では、リクエストを送るのはサーバー自身です。
                宛先を確かめなければ、外からは届かない社内の管理画面やクラウドのメタデータに、サーバーを経由して届きます。
                このページでは画像の取り込みから内部の資源が見える様子を観察し、宛先を解決した後のIPで確かめます。
              </p>
            }
          />

          <WhyNowBox
            tags={["A01:2025 Broken Access Control", "CWE-918", "許可リスト"]}
          >
            <p>
              SSRFは、OWASP Top
              10:2021では単独の項目でしたが、2025年版ではアクセス制御の不備（A01）に統合されました。
              URLのプレビュー、Webhook、PDFの生成、AIのエージェントがWebを読む道具など、サーバーがURLを取りに行く機能は増え続けています。MCPの仕様のセキュリティの手引きにもSSRFが挙がっています。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="何が起きるのか">
              <AttackFlow
                caption="SSRFの流れ"
                vulnerable={[
                  {
                    icon: UserX,
                    actor: "出品者（攻撃者）",
                    text: "画像のURLに、内部ネットワークのアドレスを書く",
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "指定されたURLをそのまま取りに行く",
                    mark: "danger",
                  },
                  {
                    icon: Network,
                    actor: "内部のサービス",
                    text: "外からは届かない応答を、サーバーには返す",
                  },
                  {
                    icon: FileText,
                    actor: "結果",
                    text: "内部の情報が確認用の表示に出る",
                  },
                ]}
                fixed={[
                  {
                    icon: UserX,
                    actor: "出品者（攻撃者）",
                    text: "同じURLを送る",
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "名前を解決したIPを確かめ、内部の宛先なら取りに行かない",
                    mark: "safe",
                  },
                  {
                    icon: Network,
                    actor: "内部のサービス",
                    text: "リクエストが届かない",
                  },
                  {
                    icon: Ban,
                    actor: "結果",
                    text: "エラーを返し、内部の情報は出ない",
                  },
                ]}
              />
              <ExampleCode
                code={`app.post('/import', async (req, res) => {
  const image = await http.get(req.body.url);
  res.send(preview(image));
});`}
                language="js"
                title="指定されたURLをそのまま取得している"
              />
              <p>
                通販サイトのサーバーは、インターネットと社内ネットワークの両方に面しています。社内の管理画面や、クラウドが仮想マシンに用意するメタデータサービス（
                <Code>169.254.169.254</Code>
                ）は、外からは届かず、内側からの通信だけを受け付ける作りが多くあります。
              </p>
              <p>
                URLに <Code>http://169.254.169.254/...</Code>{" "}
                を入れると、サーバーは内側からそこへ取りに行き、結果を画面に返します。メタデータサービスが一時的な認証情報を返す設定なら、それがそのまま攻撃者の画面に出ます。
              </p>
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="SSRFの5W1H"
                row={{
                  who: "URLを指定できる人。実際にリクエストを送るのは標的のサーバー",
                  what: "サーバーにしか届かない内部の資源（クラウドの一時認証情報、社内の管理画面、localhostの管理用ポート）",
                  when: "サーバーが、利用者の指定したURLを取得するとき",
                  where:
                    "画像の取り込み、Webhook、URLのプレビュー、PDFの生成、AIの道具のWeb取得",
                  why: "宛先を確かめないまま取得し、内部のサービスが「内側からの通信は信頼する」作りになっているから",
                  how: "スキームとホストを許可リストで絞り、解決後のIPが内部でないことを確かめ、リダイレクトをたどらない。基盤の側でも守る",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              内部のネットワーク、メタデータサービス、認証情報はすべて模擬のものです（アクセスキーは架空の値）。
            </InfoBox>
          </div>

          <section aria-labelledby="lab-ssrf">
            <h2
              id="lab-ssrf"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習: 画像の取り込みから社内の資源に届く
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                「サーバーの中」のhttpの行には、サーバーが取りに行った宛先のIPと、それが内部かどうかの印が出ます。
                まず正規の画像を取り込み、次に同じ欄へ社内の管理画面のURLを入れて比べてください。
              </p>
            </div>
            <SecurityLab scenario={ssrf} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="文字列で確かめる対策が漏れる理由">
              <p>
                入力に <Code>169.254</Code> や <Code>localhost</Code>{" "}
                が含まれていたら断る、という対策は、同じ宛先の別の書き方で迂回されます。
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">
                    同じ宛先を指す別の書き方
                  </caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        入力
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        仕組み
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {SPELLINGS.map((row) => (
                      <tr key={row.input}>
                        <th scope="row" className={TH_CLASS}>
                          <Code>{row.input}</Code>
                        </th>
                        <td className={TD_CLASS}>{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                確かめるのは入力の文字列ではなく、URLとして解釈した後のホストと、DNSで解決した後のIPです。
                さらにリダイレクトをたどると、最初の宛先を確かめても次の宛先で内部へ移れるため、3xxの応答はたどらずに断ります。
              </p>
              <ExampleCode
                code={`const url = new URL(req.body.url);
if (url.protocol !== 'https:' || !ALLOWED_HOSTS.includes(url.hostname)) {
  return res.status(400).send('取り込めないURLです');
}
const ip = net.lookup(url.hostname);
if (!ip || net.isPrivate(ip)) {
  return res.status(400).send('取り込めないURLです');
}
const image = await http.get(url.href, { followRedirects: false });`}
                language="js"
                title="解釈と解決の後で確かめる"
              />
              <InfoBox type="info" title="確かめた後に宛先が変わる問題">
                確かめるときと取得するときで別々にDNSを引くと、その間に答えが変わる（DNSリバインディング）ことがあります。
                実際の実装では、確かめたIPに対して接続するか、内部への接続を拒否するプロキシを通します。
              </InfoBox>
            </Section>

            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      取得先を許可リストで決める。
                    </strong>
                    任意のURLを取る必要が無ければ、許可したホストだけにします。スキームも
                    httpsだけにします。
                  </>,
                  <>
                    <strong className="text-foreground">
                      解決後のIPで内部を断る。
                    </strong>
                    プライベートアドレス、ループバック、リンクローカル（
                    <Code>169.254.0.0/16</Code>）を断ります。
                  </>,
                  <>
                    <strong className="text-foreground">
                      リダイレクトをたどらない。
                    </strong>
                    たどる必要があるなら、移動先ごとに同じ確認をやり直します。
                  </>,
                  <>
                    <strong className="text-foreground">
                      取得した内容をそのまま返さない。
                    </strong>
                    画像なら画像として検証し、エラーの詳細（内部のホスト名や応答の本文）を画面に出しません。
                  </>,
                  <>
                    <strong className="text-foreground">
                      基盤の側でも守る。
                    </strong>
                    メタデータサービスにトークンを要求する方式（AWSのIMDSv2など）を使い、サーバーの権限を必要最小限にします。アプリの確認が漏れたときの被害を小さくします。
                  </>,
                ]}
              />
            </Section>

            <Quiz
              question="Webhookの送信先URLを利用者が登録できる。登録時に、ホスト名をDNSで引いて内部のIPでないことを確かめている。残るリスクとして最も適切なものはどれか"
              options={[
                { label: "残るリスクは無い" },
                {
                  label:
                    "送信するときにDNSの答えが内部のIPに変わっている、または送信先がリダイレクトで内部へ移す",
                  correct: true,
                },
                { label: "利用者がURLを長くしすぎる" },
                { label: "httpsのURLが登録できない" },
              ]}
              explanation="確認と送信の時刻が離れているほど、DNSの答えは変えやすくなります。送信のたびに解決したIPを確かめ、そのIPに接続し、リダイレクトはたどらない（たどるなら移動先も確かめる）形にします。"
            />

            <PageSources path="/security/access/ssrf" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
