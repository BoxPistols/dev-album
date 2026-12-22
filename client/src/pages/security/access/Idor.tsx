import { Ban, Database, FileText, Server, UserX } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { idor } from "@/features/security/labs/idor";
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

export default function Idor() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={9}
            title="認可の欠落（IDOR）"
            lead={
              <p>
                ログインしているかを確かめても、「その人がそのデータを見てよいか」を確かめなければ、URLの番号を変えるだけで他人のデータが開きます。
                このページでは注文履歴の番号を書き換えて他の会員の住所が見える様子を観察し、持ち主の確認をサーバー側の1か所にまとめます。
              </p>
            }
          />

          <WhyNowBox
            tags={["A01:2025 Broken Access Control", "CWE-639", "認可"]}
          >
            <p>
              OWASP Top
              10:2025で1位になっているのがアクセス制御の不備（A01）です。APIを対象にしたOWASP
              API Security Top 10
              2023でも、オブジェクト単位の認可の不備（BOLA）が1位です。特別な道具も知識も要らず、番号を1つ変えるだけで成立するため、見つかりやすく悪用もされやすい欠陥です。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="認証と認可は別の確認">
              <AttackFlow
                caption="IDORの流れ"
                vulnerable={[
                  {
                    icon: UserX,
                    actor: "ログイン済みの会員bob",
                    text: "URLの注文番号を他人の番号に変える",
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "ログインだけ確かめ、注文の持ち主は確かめない",
                    mark: "danger",
                  },
                  {
                    icon: Database,
                    actor: "データベース",
                    text: "番号に一致する注文を返す",
                  },
                  {
                    icon: FileText,
                    actor: "結果",
                    text: "他人の注文の住所や明細が見える",
                  },
                ]}
                fixed={[
                  {
                    icon: UserX,
                    actor: "ログイン済みの会員bob",
                    text: "同じURLを開く",
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "持ち主（ログイン中の会員）を検索の条件に入れる",
                    mark: "safe",
                  },
                  {
                    icon: Database,
                    actor: "データベース",
                    text: "bobの注文の中に該当なし",
                  },
                  {
                    icon: Ban,
                    actor: "結果",
                    text: "404。他人の注文があるかどうかも分からない",
                  },
                ]}
              />
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">認証と認可の違い</caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        確認
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        問い
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        この演習での例
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={TH_CLASS}>
                        認証（authentication）
                      </th>
                      <td className={TD_CLASS}>あなたは誰か</td>
                      <td className={TD_CLASS}>セッションに会員のIDがあるか</td>
                    </tr>
                    <tr>
                      <th scope="row" className={TH_CLASS}>
                        認可（authorization）
                      </th>
                      <td className={TD_CLASS}>あなたはそれをしてよいか</td>
                      <td className={TD_CLASS}>
                        注文の <Code>user_id</Code>{" "}
                        がログイン中の会員と一致するか
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>
                次のコードは、ログインしていることは確かめていますが、注文が誰のものかは確かめていません。
              </p>
              <ExampleCode
                code={`app.get('/orders/:id', requireLogin, (req, res) => {
  const order = db.query('SELECT * FROM orders WHERE id = ?', [req.params.id])[0];
  res.send(render(order));
});`}
                language="js"
                title="認証だけで、認可がない"
              />
              <p>
                SQLはプレースホルダで書かれていて、SQLインジェクションは起きません。欠けているのは条件の1つです。
                一覧の画面は自分の注文だけに絞ってあり、他人の注文へのリンクは表示されませんが、URLは利用者が自由に書き換えられます。
              </p>
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="IDORの5W1H"
                row={{
                  who: "ログイン済みの正規の会員。外部の人ではなく、アカウントを持つ利用者が起点になる",
                  what: "他の会員の注文・住所・購入品。書き換えや削除の操作なら、他人のデータの変更",
                  when: "ログインしていれば、いつでも1リクエストで",
                  where:
                    "IDを受け取って1件を返す画面とAPI。一覧が正しくても、詳細の入口に欠落があれば成立する",
                  why: "ログインしているか（認証）と、その対象を扱ってよいか（認可）を別に確かめていないから",
                  how: "持ち主を検索条件に入れ、確認をサーバー側の1か所にまとめて、画面とAPIの両方から使う",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              会員・住所・注文はすべて架空のものです。実在のサービスでURLの番号を変えて他人のデータを開くことは、たとえ技術的に開けても不正アクセスにあたるおそれがあります。
            </InfoBox>
          </div>

          <section aria-labelledby="lab-idor">
            <h2
              id="lab-idor"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習: 注文番号を書き換えて他人の住所を見る
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                攻撃者はbobとしてログインしています。自分の注文1002を開いた後、隣の番号1001を開き、「サーバーの中」のSQL文の条件を見比べてください。
                存在しない番号9999の応答（404）と、他人の注文の応答も比べます。
              </p>
            </div>
            <SecurityLab scenario={idor} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="403と404のどちらを返すか">
              <p>
                他人の注文に「権限がありません」（403）を返すと、「その番号の注文は存在する」ことが伝わります。存在しない番号には404を返しているなら、応答の違いから注文の有無と件数を数えられます。
              </p>
              <p>
                この演習のテストには、他人の注文と存在しない番号の応答が、画面とAPIの両方で同じになることを確かめるものがあります。
                持ち主を確かめる条件をSQLに入れれば、他人の注文は「見つからない」と同じ扱いになり、自然に同じ応答になります。
              </p>
              <ExampleCode
                code={`function findOwnOrder(id, userId) {
  return db.query(
    'SELECT * FROM orders WHERE id = ? AND user_id = ?',
    [id, userId],
  )[0];
}`}
                language="js"
                title="持ち主を検索条件に入れる"
              />
            </Section>

            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      リクエストのたびに、サーバー側で認可を確かめる。
                    </strong>
                    リンクを隠す、ボタンを無効にする、といった画面側の制御は認可になりません。
                  </>,
                  <>
                    <strong className="text-foreground">
                      確認を1か所にまとめ、既定は拒否にする。
                    </strong>
                    画面とAPIで別々に書くと、片方だけ漏れます。この演習でも、画面を直してもAPIが残る形を用意しています。
                  </>,
                  <>
                    <strong className="text-foreground">
                      推測しにくいIDは補助にとどめる。
                    </strong>
                    UUIDにすると番号を順に試すことは難しくなりますが、URLが共有やログから漏れれば開けます。持ち主の確認の代わりにはなりません。
                  </>,
                  <>
                    <strong className="text-foreground">
                      更新の項目も絞る。
                    </strong>
                    リクエストの本文をそのままモデルに入れると、
                    <Code>role</Code> や <Code>user_id</Code>{" "}
                    のような書き換えてはいけない項目まで更新されます（マスアサインメント）。受け付ける項目を明示します。
                  </>,
                ]}
              />
              <InfoBox type="info" title="ミドルウェアだけに認可を任せない">
                Next.jsでは2025年3月に、外部から内部用のヘッダーを送るとミドルウェアが実行されずに通過できる欠陥（CVE-2025-29927）が公開されました。
                2026年にも同じ種類のすり抜けが複数公開され、どのアドバイザリも回避策として「ページやデータを取得する側でも認可を確かめる」ことを挙げています。
                入口の1か所だけで守る設計は、その入口を迂回されたときに何も残りません。
              </InfoBox>
            </Section>

            <Quiz
              question="会員が自分のプロフィールを更新するPUT /api/users/:idがある。ログインの確認は入っている。最も適切な直し方はどれか"
              options={[
                {
                  label:
                    "URLの :idを使わず、セッションの会員IDを更新の対象にする",
                  correct: true,
                },
                { label: "会員IDを連番からUUIDに変える" },
                { label: "画面から他人のプロフィールへのリンクを消す" },
                { label: "リクエストの頻度を制限する" },
              ]}
              explanation="自分のデータしか扱わない操作なら、対象をリクエストから受け取る必要がありません。セッションから決めれば、他人を指定する経路そのものがなくなります。UUIDやリンクの非表示は推測を難しくするだけで、頻度の制限は件数を減らすだけです。"
            />

            <PageSources path="/security/access/idor" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
