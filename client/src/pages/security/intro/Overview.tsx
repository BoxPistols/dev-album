import { Link } from "wouter";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import {
  Code,
  DefenseList,
  FiveW1H,
  PageHeader,
  Section,
  TD_CLASS,
  TH_CLASS,
} from "@/features/security/ui/PageParts";

const TOP10: {
  id: string;
  name: string;
  ja: string;
  pages: { href: string; label: string }[];
  note: string;
}[] = [
  {
    id: "A01",
    name: "Broken Access Control",
    ja: "アクセス制御の不備",
    pages: [
      { href: "/security/access/idor", label: "IDOR" },
      { href: "/security/access/path-traversal", label: "パストラバーサル" },
      { href: "/security/access/csrf", label: "CSRF" },
      { href: "/security/access/ssrf", label: "SSRF" },
    ],
    note: "2021年版のA10だったSSRFを取り込んだ",
  },
  {
    id: "A02",
    name: "Security Misconfiguration",
    ja: "セキュリティ設定の不備",
    pages: [{ href: "/security/ops/lifecycle", label: "設計から運用まで" }],
    note: "5位から2位へ。詳細すぎるエラー表示、既定のアカウント、ヘッダーの未設定など",
  },
  {
    id: "A03",
    name: "Software Supply Chain Failures",
    ja: "ソフトウェアサプライチェーンの失敗",
    pages: [{ href: "/security/ops/supply-chain", label: "サプライチェーン" }],
    note: "既知の脆弱性を持つ部品から、依存・ビルド・配布の全体へ範囲を広げた",
  },
  {
    id: "A04",
    name: "Cryptographic Failures",
    ja: "暗号の失敗",
    pages: [{ href: "/security/auth/passwords", label: "パスワードの保存" }],
    note: "平文の通信や保存、弱いハッシュ、鍵の管理",
  },
  {
    id: "A05",
    name: "Injection",
    ja: "インジェクション",
    pages: [
      { href: "/security/injection/sql-injection", label: "SQL" },
      { href: "/security/injection/xss", label: "XSS" },
      { href: "/security/injection/os-command", label: "OSコマンド" },
    ],
    note: "XSSもここに入る。ブラウザも解釈器の1つとして扱う",
  },
  {
    id: "A06",
    name: "Insecure Design",
    ja: "安全でない設計",
    pages: [{ href: "/security/ops/lifecycle", label: "設計から運用まで" }],
    note: "実装を完璧にしても直らない、設計段階の欠落",
  },
  {
    id: "A07",
    name: "Authentication Failures",
    ja: "認証の失敗",
    pages: [
      { href: "/security/auth/session", label: "セッション固定" },
      { href: "/security/auth/jwt", label: "JWT" },
      { href: "/security/auth/passwords", label: "パスワード" },
    ],
    note: "ログイン前のセッションIDを、ログイン後も更新せずに使い続けることもここに入る",
  },
  {
    id: "A08",
    name: "Software or Data Integrity Failures",
    ja: "ソフトウェアやデータの完全性の失敗",
    pages: [{ href: "/security/ops/supply-chain", label: "サプライチェーン" }],
    note: "信頼できないコードやデータを、検証せずに信頼して使う",
  },
  {
    id: "A09",
    name: "Security Logging & Alerting Failures",
    ja: "ログと警告の失敗",
    pages: [{ href: "/security/ops/logging-errors", label: "ログと例外処理" }],
    note: "記録しても、気づいて動ける警告がなければ役に立たない",
  },
  {
    id: "A10",
    name: "Mishandling of Exceptional Conditions",
    ja: "例外的な状況の不適切な処理",
    pages: [{ href: "/security/ops/logging-errors", label: "ログと例外処理" }],
    note: "2025年版の新設。失敗したときに開いたままになる（fail open）など",
  },
];

export default function Overview() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <PageHeader
          step={2}
          title="概論: 脆弱性はどこで生まれるか"
          lead={
            <p>
              個々の攻撃の名前を覚える前に、脆弱性が生まれる場所の共通点と、このマニュアル全体の地図を押さえます。
              地図にはOWASP Top
              10:2025を使い、各演習がどこに当たるかを示します。
            </p>
          }
        />

        <WhyNowBox tags={["OWASP Top 10:2025", "信頼の境界", "多層防御"]}>
          <p>
            このマニュアルの演習は、どれも「信頼してはいけないものを信頼した」箇所で成立します。入力を命令として読んだ、他人のデータの持ち主を確かめなかった、別のサイトからの依頼を本人の操作と取り違えた、などです。
            共通点を先に知っておくと、名前の付いていない新しい欠陥に出会ったときにも、どこを疑えばよいかが分かります。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <Section title="信頼の境界という見方">
            <p>
              Webアプリは、性質の違う領域をつないで動いています。利用者のブラウザ、アプリのサーバー、データベース、OSのシェル、社内のネットワーク、外部のライブラリ。
              領域と領域の継ぎ目を
              <strong className="text-foreground">信頼の境界</strong>
              と呼びます。
              境界を越えて入ってくるものは、相手が意図した形をしているとは限りません。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-sm text-muted-foreground mb-2">
                  境界と、そこで取り違えられやすいもの
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      境界
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      取り違え
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      このマニュアルの演習
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={TD_CLASS}>
                      アプリ → データベース・シェル・ブラウザ
                    </td>
                    <td className={TD_CLASS}>値を、命令の一部として渡す</td>
                    <td className={TD_CLASS}>
                      SQLインジェクション、OSコマンドインジェクション、XSS
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>利用者 → アプリ</td>
                    <td className={TD_CLASS}>
                      ログインしていることと、そのデータに触れてよいことを同じに扱う
                    </td>
                    <td className={TD_CLASS}>IDOR、パストラバーサル</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>別のサイト → ブラウザ → アプリ</td>
                    <td className={TD_CLASS}>
                      Cookieが付いて届いた依頼を、本人の操作とみなす
                    </td>
                    <td className={TD_CLASS}>CSRF</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>アプリ → 社内ネットワーク</td>
                    <td className={TD_CLASS}>
                      サーバーからなら届く場所へ、利用者の指定どおりに通信する
                    </td>
                    <td className={TD_CLASS}>SSRF</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>クライアント → 認証</td>
                    <td className={TD_CLASS}>
                      クライアントが示した身元（ID・トークン）を、検証せずに受け入れる
                    </td>
                    <td className={TD_CLASS}>セッション固定、JWT</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      外部のコード・データ → 自分のアプリ
                    </td>
                    <td className={TD_CLASS}>
                      依存やAIが読んだ文書を、自分のコードと同じだけ信頼する
                    </td>
                    <td className={TD_CLASS}>
                      サプライチェーン、プロンプトインジェクション
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="5W1Hで全体を見る">
            <FiveW1H
              caption="Webアプリへの攻撃の全体像"
              row={{
                who: "金銭や情報を目的にする外部の攻撃者が多い。公開されたサイトには、脆弱性を自動で探すプログラムからの通信が日常的に届く。権限を持つ内部の人や、乗っ取られた正規の利用者のアカウントも入る",
                what: "個人情報や認証情報、決済、サーバーの計算資源、サイトの信用。直接の標的が自分のサイトでなく、その利用者や、自分のサイトを経由した別の組織であることもある",
                when: "脆弱性が公開された直後が最も危ない。修正が出るまでの期間と、修正が出てから適用するまでの期間の両方が攻撃の機会になる",
                where:
                  "入力を受け取るすべての場所、信頼の境界、依存しているライブラリとCI、運用の設定",
                why: "境界の内側と外側を取り違えた設計や実装。個別の不注意より、取り違えが起きやすい書き方（文字列の連結、既定で許可、検証の省略）が原因になることが多い",
                how: "データと命令を分ける、既定で拒否する、サーバー側で毎回確かめる、破られた後の被害を小さくする層を重ねる",
              }}
            />
          </Section>

          <Section title="OWASP Top 10:2025の地図">
            <p>
              OWASP Top
              10はWebアプリの重大なリスクを10の分類にまとめた資料で、2025年版が確定版として公開されています。
              順位は発生の多さと影響から決まり、10のうち8つはデータから、2つは実務者への調査から選ばれています。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-sm text-muted-foreground mb-2">
                  分類と、このマニュアルで扱う場所
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      番号
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      分類
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      扱うページ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {TOP10.map((row) => (
                    <tr key={row.id}>
                      <th
                        scope="row"
                        className={`${TD_CLASS} font-semibold whitespace-nowrap`}
                      >
                        {row.id}
                      </th>
                      <td className={TD_CLASS}>
                        <span className="block font-medium">{row.ja}</span>
                        <span className="block text-xs text-muted-foreground">
                          {row.name}
                        </span>
                        <span className="block text-xs text-muted-foreground mt-1">
                          {row.note}
                        </span>
                      </td>
                      <td className={TD_CLASS}>
                        <ul className="flex flex-wrap gap-1.5">
                          {row.pages.map((p) => (
                            <li key={p.href}>
                              <Link
                                href={p.href}
                                className="text-primary underline underline-offset-2 text-xs"
                              >
                                {p.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <InfoBox
              type="info"
              title="分類は「どの演習がどれか」を覚えるためのものではない"
            >
              直感と違う割り当てもあります。たとえばCookieにHttpOnlyが付いていないことはA02（設定の不備）、セッション固定はA07（認証の失敗）、詳細すぎるエラーメッセージはA10です。
              分類は、レビューや診断で抜けがないかを確かめる目次として使います。
            </InfoBox>
            <p>
              AIを組み込んだアプリのリスクは、別の資料としてOWASP Top 10 for LLM
              Applicationsがあり、2026年8月に2026年版が公開されました。 Top
              10:2025のA05は、プロンプトインジェクションをこちらへ案内しています。APIに絞ったOWASP
              API Security Top 10もあります。
            </p>
          </Section>

          <Section title="防御の原則">
            <DefenseList
              items={[
                <>
                  <strong className="text-foreground">
                    データと命令を分ける。
                  </strong>
                  SQLのプレースホルダ、シェルを介さないコマンドの呼び出し、出力時のエスケープ。値が命令として読まれる経路をなくします。
                </>,
                <>
                  <strong className="text-foreground">既定で拒否する。</strong>
                  許可するものを列挙し、それ以外を通さない。拒否するものの一覧（拒否リスト）は、書き方の変形で回避されます。
                </>,
                <>
                  <strong className="text-foreground">
                    サーバー側で毎回確かめる。
                  </strong>
                  画面のボタンを隠す、手前のミドルウェアだけで判定する、といった確認は、データの近くでの確認の代わりになりません。
                </>,
                <>
                  <strong className="text-foreground">
                    失敗したら閉じる。
                  </strong>
                  検証の途中で例外が起きたときに、許可した状態で処理を進めない（fail
                  closed）。
                </>,
                <>
                  <strong className="text-foreground">
                    被害を小さくする層を重ねる。
                  </strong>
                  最小権限、CookieのHttpOnly、Content-Security-Policyなど。1枚が破られても次の層で止める考え方を多層防御と呼びます。ただし、多層防御の層は根本の対策の代わりにはなりません。
                </>,
              ]}
            />
          </Section>

          <Quiz
            question="ログイン済みの利用者だけが開ける注文詳細の画面で、URLの注文番号を書き換えると他人の注文が見えた。この欠陥の説明として最も適切なものはどれか"
            options={[
              { label: "認証の失敗。ログインの仕組みに問題がある" },
              {
                label:
                  "アクセス制御の不備。ログインしていることと、その注文に触れてよいことを同じに扱った",
                correct: true,
              },
              { label: "インジェクション。注文番号がSQLの構文として読まれた" },
              { label: "暗号の失敗。注文番号が推測できる連番だった" },
            ]}
            explanation="本人確認（認証）は正しく働いています。欠けているのは「この注文はこの人のものか」という確認（認可）です。連番であることは発見を容易にしますが、推測しにくいIDに変えても、確認がなければ漏れます。"
          />

          <p>
            次のページでは、演習を始める前に押さえる法律と倫理を確認します。
            演習の画面の使い方は
            <Link
              href="/security/injection/sql-injection"
              className="text-primary underline underline-offset-2 mx-1"
            >
              SQLインジェクション
            </Link>
            のページで説明しています。<Code>.example</Code>{" "}
            のドメインと模擬ブラウザの仕組みもそこで扱います。
          </p>

          <PageSources path="/security/intro/overview" />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
