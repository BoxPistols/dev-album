import { useState } from "react";
import { Link } from "wouter";
import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import {
  Code,
  DefenseList,
  PageHeader,
  Section,
  TD_CLASS,
  TH_CLASS,
} from "@/features/security/ui/PageParts";

interface Threat {
  what: string;
  answer: string;
  href: string;
  page: string;
}

const FEATURES: {
  id: string;
  name: string;
  flow: string;
  threats: Threat[];
}[] = [
  {
    id: "review",
    name: "商品のレビュー投稿",
    flow: "利用者の入力 → サーバーで保存 → 他の利用者のブラウザで表示",
    threats: [
      {
        what: "本文に書いたHTMLが、他の利用者のブラウザでスクリプトとして動く",
        answer: "出力時のエスケープ、CSP",
        href: "/security/injection/xss",
        page: "XSS",
      },
      {
        what: "他人のレビューを書き換え・削除できる",
        answer: "操作のたびに持ち主を確かめる",
        href: "/security/access/idor",
        page: "IDOR",
      },
      {
        what: "別のサイトから、ログイン中の利用者に投稿させる",
        answer: "CSRFトークン、Fetch Metadata",
        href: "/security/access/csrf",
        page: "CSRF",
      },
    ],
  },
  {
    id: "import",
    name: "URLから商品画像を取り込む",
    flow: "出品者の入力（URL） → サーバーから外部へ通信 → 取得した画像を保存",
    threats: [
      {
        what: "社内の管理画面やクラウドのメタデータへ通信させる",
        answer: "宛先の許可リスト、解決後のIPの検査",
        href: "/security/access/ssrf",
        page: "SSRF",
      },
      {
        what: "画像の代わりにHTMLやスクリプトを置き、自分のドメインから配信させる",
        answer: "形式の検証、Content-Typeの固定、nosniff",
        href: "/security/injection/xss",
        page: "XSS",
      },
      {
        what: "巨大なファイルや応答の遅いサーバーで、処理を占有する",
        answer: "サイズと時間の上限",
        href: "/security/ops/logging-errors",
        page: "ログと例外処理",
      },
    ],
  },
  {
    id: "orders",
    name: "注文履歴のAPI",
    flow: "ログイン中の利用者 → APIに注文番号を指定 → 注文の内容を返す",
    threats: [
      {
        what: "番号を変えると他人の注文が見える",
        answer: "データの近くでの認可",
        href: "/security/access/idor",
        page: "IDOR",
      },
      {
        what: "トークンを改ざんして別人になる",
        answer: "署名とアルゴリズムの検証",
        href: "/security/auth/jwt",
        page: "JWT",
      },
      {
        what: "失敗が大量に続いても誰も気づかない",
        answer: "認可の失敗の記録と警告",
        href: "/security/ops/logging-errors",
        page: "ログと例外処理",
      },
    ],
  },
];

function ThreatModelExercise() {
  const [feature, setFeature] = useState(FEATURES[0].id);
  const [opened, setOpened] = useState<Set<number>>(new Set());
  const current = FEATURES.find((f) => f.id === feature)!;
  return (
    <div className="not-prose rounded-xl border border-border bg-card p-4 space-y-4">
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="機能を選ぶ"
      >
        {FEATURES.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={feature === f.id}
            onClick={() => {
              setFeature(f.id);
              setOpened(new Set());
            }}
            className={`rounded-md border px-3 py-1.5 text-sm transition-colors duration-150 ${
              feature === f.id
                ? "border-primary bg-primary/10 text-primary font-medium"
                : "border-border bg-background text-foreground hover:border-primary"
            }`}
          >
            {f.name}
          </button>
        ))}
      </div>
      <p className="text-sm text-foreground">
        <span className="text-muted-foreground">データの流れ: </span>
        {current.flow}
      </p>
      <p className="text-sm text-muted-foreground">
        先に自分で「何がまずくなりうるか」を考えてから、1つずつ開いて比べてください。
      </p>
      <ol className="space-y-2">
        {current.threats.map((t, i) => (
          <li
            key={t.what}
            className="rounded-lg border border-border bg-background p-3"
          >
            {opened.has(i) ? (
              <div className="space-y-1">
                <p className="text-sm text-foreground">{t.what}</p>
                <p className="text-xs text-muted-foreground">
                  どう対処するか: {t.answer}（
                  <Link
                    href={t.href}
                    className="text-primary underline underline-offset-2"
                  >
                    {t.page}
                  </Link>
                  ）
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOpened((prev) => new Set(prev).add(i))}
                className="text-sm text-primary underline underline-offset-2"
              >
                脅威 {i + 1} を開く
              </button>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Lifecycle() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <PageHeader
          step={19}
          title="設計から運用まで"
          lead={
            <p>
              これまでの演習は、できあがったコードの欠陥を直すものでした。最後に、欠陥を作り込まない設計の進め方と、リリース後に守り続ける運用を整理します。
            </p>
          }
        />

        <WhyNowBox
          tags={[
            "脅威モデリング",
            "ASVS 5.0",
            "セキュリティヘッダー",
            "security.txt",
          ]}
        >
          <p>
            OWASP Top
            10:2025のA06（安全でない設計）は、必要な対策がそもそも設計されていなければ、実装を完璧にしても直らないと書いています。
            どの機能に何の対策が要るかを、作り始める前に洗い出すのが脅威モデリングです。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <Section title="脅威モデリングの4つの問い">
            <p>
              OWASPのThreat Modeling Cheat Sheetは、Threat Modeling
              Manifestoの4つの問いを手順の骨組みにしています（訳は筆者）。
            </p>
            <ol className="list-decimal pl-6 space-y-1">
              <li>何を作っているのか（データの流れと信頼の境界を図にする）</li>
              <li>何がまずくなりうるか</li>
              <li>それに対して何をするか</li>
              <li>十分にできたか</li>
            </ol>
            <p>
              演習の舞台の通販サイトの機能で、2つ目と3つ目の問いを試します。
            </p>
            <ThreatModelExercise />
          </Section>

          <Section title="工程ごとにすること">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      工程
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      すること
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={TD_CLASS}>要件</td>
                    <td className={TD_CLASS}>
                      扱うデータの重要度、法令の要件、認証の強さを決める。検証の基準にOWASP
                      ASVS（2025年5月に5.0）を使える
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>設計</td>
                    <td className={TD_CLASS}>
                      脅威モデリング。認可をどの層で確かめるか、秘密情報をどこに置くか、外部への通信をどう絞るかを決める
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>実装</td>
                    <td className={TD_CLASS}>
                      フレームワークの安全な既定を外さない（プレースホルダ、自動エスケープ、CSRF対策）。外す箇所はレビューで理由を残す
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>テスト</td>
                    <td className={TD_CLASS}>
                      攻撃の変形と正規の利用の両方をテストにする（演習のテストと同じ形）。依存の脆弱性の検査と、静的解析をCIで回す
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>リリース</td>
                    <td className={TD_CLASS}>
                      開発用の設定を切る。セキュリティヘッダーを送る。秘密情報をリポジトリに入れない
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>運用</td>
                    <td className={TD_CLASS}>
                      依存の脆弱性を監視して更新する。ログと警告。脆弱性の報告を受け付ける窓口
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>廃止</td>
                    <td className={TD_CLASS}>
                      使わなくなった機能・API・アカウント・DNSのレコードを消す。残ったものは誰も見ていない攻撃面になる
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="リリース前に確かめる応答ヘッダー">
            <CodeBlock
              code={`Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Set-Cookie: __Host-sid=…; Path=/; Secure; HttpOnly; SameSite=Lax`}
              language="http"
              title="基本のヘッダーの例（サイトに合わせて調整する）"
            />
            <p>
              <Code>X-XSS-Protection</Code>{" "}
              は古いブラウザの機能を制御するヘッダーで、現在は有効にしないことが推奨されています。ヘッダーを足すときは、OWASPのHTTP
              Headers Cheat Sheetで現在の推奨を確かめます。
            </p>
          </Section>

          <Section title="運用: 脆弱性の優先順位を付ける">
            <DefenseList
              items={[
                <>
                  依存の脆弱性の通知は、件数が多すぎてすべてに同じ速さでは対応できない。深刻度（CVSS）だけでなく、実際に悪用されているか（CISAのKEVカタログ）と、悪用される見込み（EPSS）を合わせて順位を付ける
                </>,
                <>
                  KEVカタログには、このマニュアルで扱ったReact Server
                  ComponentsやNext.jsの認可の欠陥も載っている。広く使われる依存の欠陥は、公開から短い期間で悪用が始まる
                </>,
                <>
                  サイトに <Code>/.well-known/security.txt</Code>{" "}
                  を置き、脆弱性の報告の連絡先を示す。報告者を法的措置で脅さない方針を書いておく
                </>,
              ]}
            />
            <InfoBox type="info" title="さらに学ぶ">
              このマニュアルで扱わなかった攻撃（XXE、安全でないデシリアライズ、ファイルのアップロード、WebSocketやGraphQLに固有の問題など）は、OWASP
              Cheat Sheet Seriesに防御の観点でまとまっています。
              手を動かして確かめたいときは、自分の端末で動かす練習用のアプリ（OWASP
              Juice Shop）や、テストの観点を体系化したOWASP Web Security Testing
              Guideが使えます。
            </InfoBox>
          </Section>

          <Quiz
            question="新しく「URLから画像を取り込む」機能を作る。設計の段階で最初にすべきことはどれか"
            options={[
              { label: "実装が終わってから、脆弱性診断の会社に依頼する" },
              {
                label:
                  "データの流れを図にし、サーバーがどこへ通信できるかという信頼の境界を確かめ、宛先を絞る方法を決める",
                correct: true,
              },
              { label: "WAFを導入する" },
              { label: "取り込みに失敗したときのエラーメッセージを詳しくする" },
            ]}
            explanation="サーバーから利用者の指定した宛先へ通信する設計は、SSRFが成立する条件にあたります。宛先を許可リストにするのか、どの層でIPを検査するのかは、実装の前に決めておかないと、後から足すのが難しくなります。診断やWAFは、設計の欠落を埋めるものではありません。"
          />

          <PageSources path="/security/ops/lifecycle" />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
