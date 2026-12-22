import { Ban, DoorOpen, Server, User, UserX } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { sessionFixation } from "@/features/security/labs/sessionFixation";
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

// セッションIDが他人の手に渡る経路と、それぞれに効く対策
const ROUTES = [
  {
    route: "固定（fixation）",
    how: "攻撃者が知っているIDを、ログイン前の被害者に使わせる",
    defense: "ログイン時にIDを作り直す。URLのIDと未発行のIDを受け付けない",
  },
  {
    route: "盗用（hijacking）",
    how: "XSS、通信の盗聴、端末のマルウェアなどでIDを読み取る",
    defense: "HttpOnly・Secure、XSSを残さない、有効期限を短くする",
  },
  {
    route: "推測（prediction）",
    how: "連番や時刻から作ったIDを当てる",
    defense: "暗号論的な乱数で64ビット以上のIDを作る",
  },
];

export default function Session() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={13}
            title="セッション管理とセッション固定"
            lead={
              <p>
                ログインした後の利用者は、セッションIDというCookieの値1つで識別されます。このIDを知っている人は、パスワードを知らなくても本人として扱われます。
                このページでは、攻撃者が用意したIDを被害者に使わせる「セッション固定」を観察し、ログインのたびにIDを作り直す形に直します。
              </p>
            }
          />

          <WhyNowBox
            tags={["A07:2025 Authentication Failures", "CWE-384", "regenerate"]}
          >
            <p>
              パスワードを強くしても、多要素認証を入れても、ログインの後に渡すセッションIDが漏れれば同じ結果になります。
              OWASPのCookieの盗用のチートシートは、セッションのCookieを盗まれることは、期限が切れるまで認証情報を盗まれることと同じ影響を持つ、と書いています。
              「HTTPとセッション」のページで見たCookieの仕組みを、守る側から見直します。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="セッションIDが渡る3つの経路">
              <AttackFlow
                caption="セッション固定の流れ"
                vulnerable={[
                  {
                    icon: UserX,
                    actor: "攻撃者",
                    text: "サイトを開き、ログイン前のセッションIDを受け取る",
                  },
                  {
                    icon: User,
                    actor: "被害者",
                    text: "そのIDを持たされた状態でログインする",
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "ログインの後も同じIDを使い続ける",
                    mark: "danger",
                  },
                  {
                    icon: DoorOpen,
                    actor: "結果",
                    text: "攻撃者が同じIDで被害者のマイページを開ける",
                  },
                ]}
                fixed={[
                  { icon: UserX, actor: "攻撃者", text: "同じ手順でIDを渡す" },
                  { icon: User, actor: "被害者", text: "ログインする" },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "ログインの成功時にIDを作り直す",
                    mark: "safe",
                  },
                  {
                    icon: Ban,
                    actor: "結果",
                    text: "攻撃者のIDはログイン前のまま",
                  },
                ]}
              />
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">
                    セッションIDが他人に渡る経路と対策
                  </caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        経路
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        どうやって
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        効く対策
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ROUTES.map((row) => (
                      <tr key={row.route}>
                        <th scope="row" className={TH_CLASS}>
                          {row.route}
                        </th>
                        <td className={TD_CLASS}>{row.how}</td>
                        <td className={TD_CLASS}>{row.defense}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                盗用と推測は「IDを後から手に入れる」攻撃です。固定は順序が逆で、攻撃者は先にIDを手に入れ、被害者がそのIDのままログインするのを待ちます。
                サーバーがログインの成功時にIDを変えなければ、攻撃者の手元のIDが、被害者のログイン後の権限を持つことになります。
              </p>
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="セッション固定の5W1H"
                row={{
                  who: "サイトの一般の訪問者として自分のセッションIDを持つ攻撃者。被害者は本物のログイン画面で正しいパスワードを入れるだけ",
                  what: "被害者のログイン後のセッション。マイページ、購入、設定の変更",
                  when: "被害者がログインした瞬間。IDが作り直されないため、ログイン前に知られたIDがそのまま有効になる",
                  where:
                    "URLでIDを受け付ける仕組み（?sid=）、サブドメインやXSSからCookieを仕込める環境",
                  why: "ログインで権限が変わったのに、同じIDを使い続けているから",
                  how: "権限が変わるたびにIDを作り直す。URLのIDと、サーバーが発行していないIDを受け付けない",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              会員とパスワードは架空のものです。他人のセッションIDを使ってサービスにログインすることは、不正アクセス禁止法の禁止行為にあたります。
            </InfoBox>
          </div>

          <section aria-labelledby="lab-session">
            <h2
              id="lab-session"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習: 用意したセッションIDで被害者にログインさせる
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                最初に攻撃者のブラウザでログインし、「Cookie」タブで{" "}
                <Code>sid</Code>{" "}
                の値がログインの前後で変わらないことを確かめます。
                確かめたら、防御コードの欄の「このコードでサーバーを動かして試す」で模擬環境を作り直し、ログインしていない状態で攻撃者のブラウザからログイン画面を開いて、新しい{" "}
                <Code>sid</Code> を受け取ります。そのログイン前の{" "}
                <Code>sid</Code>{" "}
                を付けたログイン画面のURLを、被害者の行動に入れます（ログイン済みの{" "}
                <Code>sid</Code>{" "}
                を渡すと、被害者はログイン画面を経ずにマイページへ移ります）。
              </p>
            </div>
            <SecurityLab scenario={sessionFixation} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="直し方は3つの設定と1行">
              <ExampleCode
                code={`app.session({
  name: '__Host-sid',
  idFromQuery: false,     // URLのIDを読まない
  adoptUnknownId: false,  // 発行していないIDを採用しない
  httpOnly: true, secure: true, sameSite: 'Lax',
});

app.post('/login', (req, res) => {
  // パスワードの照合に成功した後
  req.session.regenerate();   // 新しいIDに作り直す
  req.session.userId = user.id;
});`}
                language="js"
                title="IDを受け付ける経路を閉じ、ログインで作り直す"
              />
              <p>
                URLのIDを止めるだけでは、Cookieを別の経路で仕込まれたときに残ります。演習のテストには、Cookieを直接仕込む経路があり、ログイン時の作り直しを入れないと落ちます。
                逆に作り直しだけを入れて設定を残すと、URLに載ったIDが履歴やログに残る問題が残ります。
              </p>
              <InfoBox type="info" title="__Host- 接頭辞">
                Cookieの名前を <Code>__Host-</Code> で始めると、ブラウザは{" "}
                <Code>Secure</Code> 付き、
                <Code>Path=/</Code>、<Code>Domain</Code>{" "}
                なしの場合にだけ保存します。サブドメインから同じ名前のCookieを上書きして仕込むことが難しくなります。
              </InfoBox>
            </Section>

            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      権限が変わるたびにIDを作り直す。
                    </strong>
                    ログイン、権限の昇格、パスワードの変更のときに作り直します。どの経路で仕込まれたIDにも効きます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      IDはCookieだけで受け渡す。
                    </strong>
                    URLのIDは、履歴、<Code>Referer</Code>
                    、アクセスログに残り、リンクとして他人に渡ります。
                  </>,
                  <>
                    <strong className="text-foreground">
                      十分に長い乱数で作る。
                    </strong>
                    OWASPのチートシートは、暗号論的な乱数で64ビット以上のエントロピーを持たせることを求めています。フレームワークのセッション機能を使えば満たされます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      ログアウトでサーバー側のセッションを消す。
                    </strong>
                    Cookieを消すだけでは、控えられたIDがサーバーで有効なまま残ります。
                  </>,
                  <>
                    <strong className="text-foreground">
                      有効期限を2種類持つ。
                    </strong>
                    操作が無い時間で切れる期限と、ログインからの絶対的な期限を両方設けます。
                  </>,
                ]}
              />
            </Section>

            <Quiz
              question="ログインに成功したとき、セッションにuserIdを入れるだけで、IDは変えていない。HttpOnlyとSecureは付いている。この状態で成立しうる攻撃はどれか"
              options={[
                {
                  label:
                    "攻撃者が事前に知っているIDを被害者のブラウザに仕込めれば、被害者のログイン後にそのIDで本人として振る舞える",
                  correct: true,
                },
                { label: "HttpOnlyが付いているので、成立する攻撃は無い" },
                { label: "パスワードが平文で通信に流れる" },
                { label: "SQLインジェクション" },
              ]}
              explanation="HttpOnlyはスクリプトから読まれることを防ぎますが、IDを仕込まれることは防ぎません。ログインの時点でIDを作り直せば、仕込まれたIDはログイン後の権限を持ちません。"
            />

            <PageSources path="/security/auth/session" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
