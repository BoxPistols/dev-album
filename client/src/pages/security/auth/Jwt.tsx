import { Ban, DoorOpen, Server, UserX } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { jwt } from "@/features/security/labs/jwt";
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

// JWTの3つの部分
const PARTS = [
  {
    part: "ヘッダー",
    content: '{"alg":"HS256","typ":"JWT"}',
    note: "署名の方式。利用者が書き換えられる",
  },
  {
    part: "ペイロード",
    content: '{"sub":3,"role":"member","exp":…}',
    note: "主張（クレーム）。Base64URLにしただけで、誰でも読める",
  },
  {
    part: "署名",
    content: "HMAC-SHA256(ヘッダー.ペイロード, 秘密)",
    note: "秘密を知る発行元だけが作れる。これを確かめて初めて中身を信じられる",
  },
];

export default function Jwt() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={14}
            title="JWTの検証"
            lead={
              <p>
                JWTは、サーバーが発行した主張（誰か、どの役割か、いつまで有効か）に署名を付けて、利用者に持たせる形式です。
                署名を確かめずに中身を読むと、利用者が書き換えた役割をそのまま信じることになります。
                このページでは、一般会員のトークンを書き換えて管理者のAPIが開く様子を観察し、方式を固定した検証に直します。
              </p>
            }
          />

          <WhyNowBox
            tags={["A07:2025 Authentication Failures", "CWE-347", "署名の検証"]}
          >
            <p>
              セッションIDはサーバーの記録を指す「番号」でしたが、JWTは中身そのものを利用者に渡します。サーバーに状態を持たずに済む代わりに、受け取るたびに「本当に自分が発行したものか」を確かめる責任が、受け取る側のコードに移ります。
              APIやSPA、マイクロサービスの間の認証で広く使われているため、検証の1行の違いが影響する範囲も広くなります。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="JWTの中身">
              <AttackFlow
                caption="JWTの検証漏れの流れ"
                vulnerable={[
                  {
                    icon: UserX,
                    actor: "攻撃者",
                    text: (
                      <>
                        roleをadminにし、algを <Code>none</Code>{" "}
                        にした署名なしのトークンを作る
                      </>
                    ),
                  },
                  {
                    icon: Server,
                    actor: "API",
                    text: "中身を読むだけで、署名を確かめない",
                    mark: "danger",
                  },
                  {
                    icon: DoorOpen,
                    actor: "結果",
                    text: "管理者だけの売上が返る",
                  },
                ]}
                fixed={[
                  { icon: UserX, actor: "攻撃者", text: "同じトークンを送る" },
                  {
                    icon: Server,
                    actor: "API",
                    text: "方式をHS256に固定し、署名と期限を確かめる",
                    mark: "safe",
                  },
                  { icon: Ban, actor: "結果", text: "401。売上は返らない" },
                ]}
              />
              <p>
                JWTは <Code>.</Code> で区切った3つの部分からできています。
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">JWTの3つの部分</caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        部分
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        例
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        性質
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {PARTS.map((row) => (
                      <tr key={row.part}>
                        <th scope="row" className={TH_CLASS}>
                          {row.part}
                        </th>
                        <td className={TD_CLASS}>
                          <Code>{row.content}</Code>
                        </td>
                        <td className={TD_CLASS}>{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                ペイロードは暗号化されていません。トークンを持っている人は誰でも中身を読み、書き換えたトークンを作れます。作れないのは、正しい署名だけです。
              </p>
              <ExampleCode
                code={`function readClaims(token) {
  return jwt.decode(token).payload;   // 署名を見ずに中身を読む
}`}
                language="js"
                title="署名を確かめずに中身を使っている"
              />
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="JWTの検証の不備の5W1H"
                row={{
                  who: "一般会員として正規のトークンを持つ利用者",
                  what: "管理者用のAPI、他の会員の情報。トークンの主張を書き換えた分だけ広がる",
                  when: "APIがトークンを受け取って認可するたび",
                  where:
                    "トークンを読む処理（ミドルウェア、APIの入口、内部の別サービス）",
                  why: "中身を読むだけで発行元を確かめていない。またはヘッダーのalgを信じて、方式を利用者に選ばせているから",
                  how: "受け付ける方式をサーバー側で固定して署名を検証し、有効期限も確かめる。失敗したら401にする",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              トークンの秘密、会員、売上はすべて架空のものです。演習のトークンは模擬環境の中でだけ通用します。
            </InfoBox>
          </div>

          <section aria-labelledby="lab-jwt">
            <h2
              id="lab-jwt"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習: 一般会員のトークンで管理者のAPIを開く
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                開発用に残った画面に、トークンとAPIのパスを入れて送ります。「サーバーの中」には、受け取ったトークンのヘッダーとペイロードが読める形で出ます。
                正規のトークンで管理者のAPIが403になることを確かめてから、役割だけを書き換えた例を送ってみてください。
              </p>
            </div>
            <SecurityLab scenario={jwt} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="algを信じない">
              <p>
                JWTの仕様には、署名をしない方式 <Code>none</Code>{" "}
                があります。ヘッダーの <Code>alg</Code>{" "}
                を見て検証の方法を選ぶ実装は、
                <Code>alg: none</Code>{" "}
                と書かれたトークンを「署名の確認が要らないもの」として通してしまいます。
              </p>
              <p>
                <Code>none</Code> を拒否リストに入れる対策は、<Code>None</Code>{" "}
                のような表記の揺れや、方式は <Code>HS256</Code>{" "}
                のまま署名を空にしたトークンを見落とします。演習のテストは、この3つをすべて試します。
                受け付ける方式はトークンではなく、サーバーのコードで決めます。
              </p>
              <ExampleCode
                code={`function readClaims(token) {
  try {
    // 方式をサーバー側で固定し、署名と有効期限を確かめる
    return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (error) {
    log('トークンを拒否: ' + error.message);
    return null;   // 呼び出し側で401にする
  }
}`}
                language="js"
                title="方式を固定して検証する"
              />
            </Section>

            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      必ず署名を検証してから中身を使う。
                    </strong>
                    <Code>decode</Code>{" "}
                    は表示やデバッグのためのもので、認可の判断には使いません。
                  </>,
                  <>
                    <strong className="text-foreground">
                      受け付ける方式をサーバー側で固定する。
                    </strong>
                    ヘッダーの <Code>alg</Code> は利用者が書き換えられます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      有効期限と発行元・宛先を確かめる。
                    </strong>
                    <Code>exp</Code> に加えて、<Code>iss</Code>（発行元）と{" "}
                    <Code>aud</Code>
                    （宛先）も確かめると、別のサービス向けのトークンの流用を防げます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      HMACの秘密は長い乱数にする。
                    </strong>
                    パスワードのような短い文字列は、手元のトークンから総当たりで割り出せます。256ビット以上の乱数を、コードではなく環境変数や秘密の管理に置きます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      取り消しの仕組みを用意する。
                    </strong>
                    JWTは発行後にサーバーから無効にしにくい形式です。有効期限を短くし、ログアウトや漏えいに備えて取り消しの一覧を持つか、更新用のトークンと組み合わせます。
                  </>,
                ]}
              />
              <InfoBox type="info" title="JWTをどこに保存するか">
                <Code>localStorage</Code>{" "}
                に保存すると、XSSが成立したときにスクリプトから読まれます。この演習ではHttpOnlyのCookieに入れています。
                Cookieに入れる場合は、前のページまでのCSRFとセッションの対策もそのまま必要になります。
              </InfoBox>
            </Section>

            <Quiz
              question="APIのゲートウェイがJWTを検証し、その後ろの内部サービスは受け取ったJWTのペイロードをdecodeして使っている。この設計の問題として最も適切なものはどれか"
              options={[
                { label: "問題はない。ゲートウェイで検証済み" },
                {
                  label:
                    "ゲートウェイを経由しない経路で内部サービスに届くと、書き換えたトークンがそのまま信じられる",
                  correct: true,
                },
                { label: "decodeは遅いので性能が落ちる" },
                { label: "JWTはサイズが大きいので通信量が増える" },
              ]}
              explanation="入口の1か所だけで確かめる設計は、入口を迂回された場合に何も残りません。IDORのページで見たミドルウェアのすり抜けと同じ構造です。トークンを使う側でも検証するか、内部サービスへの経路をゲートウェイだけに限ります。"
            />

            <PageSources path="/security/auth/jwt" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
