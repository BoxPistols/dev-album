import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import LineReview from "@/features/security/ui/LineReview";
import {
  Code,
  DefenseList,
  PageHeader,
  Section,
  TD_CLASS,
  TH_CLASS,
} from "@/features/security/ui/PageParts";

export default function LoggingErrors() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <PageHeader
          step={18}
          title="ログと例外処理"
          lead={
            <p>
              攻撃を完全に防ぐことはできないので、起きたことに気づき、調べられる状態にしておく必要があります。同時に、エラーの扱いを誤ると、それ自体が攻撃の手がかりや入口になります。
              このページではOWASP Top
              10:2025のA09（ログと警告の失敗）とA10（例外的な状況の不適切な処理）を扱います。
            </p>
          }
        />

        <WhyNowBox
          tags={["A09:2025", "A10:2025", "fail closed", "ログインジェクション"]}
        >
          <p>
            SQLインジェクションの演習では、詳細なエラーの表示が攻撃者に表の名前を教えました。逆に、ログに何も残っていなければ、攻撃を受けたことにも、どのデータが読まれたかにも気づけません。
            エラーは「画面には少なく、ログには十分に、ただし秘密は書かない」が基本です。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <Section title="何をログに残すか">
            <p>
              OWASPのLogging Cheat
              Sheetは、イベントごとに「いつ・どこで・誰が・何を」を記録するよう求めています。セキュリティの観点で特に残すのは次のものです。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      イベント
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      気づけること
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={TD_CLASS}>
                      ログインの成功と失敗、パスワードの変更、多要素認証の設定変更
                    </td>
                    <td className={TD_CLASS}>
                      クレデンシャルスタッフィング、アカウントの乗っ取り
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      認可の失敗（403、他人のデータへのアクセスの拒否）
                    </td>
                    <td className={TD_CLASS}>
                      IDORの探索。番号を順に試すアクセスの並び
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      入力の検証の失敗、SQLやテンプレートのエラー
                    </td>
                    <td className={TD_CLASS}>インジェクションの探索</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      管理者の操作、大量のデータの出力、金額の大きい取引
                    </td>
                    <td className={TD_CLASS}>
                      内部の不正、乗っ取られた管理者のアカウント
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              記録するだけでは足りません。2025年版のTop
              10は、警告のない記録はインシデントに気づく役にほとんど立たない、と書いています。
              失敗の急増のような兆候で、人が動ける形の警告を出すところまでを設計します。
            </p>
          </Section>

          <Section title="ログの行をレビューする">
            <LineReview
              title="アプリのログ出力（架空）"
              intro="ログに残すべきでない値、または攻撃者がログを偽装できる書き方の行を選んでください。"
              lines={[
                {
                  text: "logger.info('login ok', { userId: user.id, ip: req.ip });",
                },
                {
                  text: "logger.info('login failed', { name, password });",
                  risk: "パスワードを記録している。ログを読める人すべてに漏れる。入力の取り違え（IDの欄にパスワードを入れる）も起きるので、認証の入力は記録しない",
                },
                {
                  text: "logger.debug('session', { sid: req.cookies.sid });",
                  risk: "セッションIDはそれだけでなりすましに使える。記録するならハッシュ化するか、一部だけにする",
                },
                {
                  text: "fs.appendFileSync('app.log', 'search: ' + req.query.q + '\\n');",
                  risk: "入力の改行がそのまま書き込まれ、偽のログの行を差し込める（ログインジェクション）。構造化したログに値として渡すか、CRとLFを無害化する",
                },
                {
                  text: "logger.warn('authz denied', { userId, orderId, path: req.path });",
                },
                {
                  text: "logger.info('api call', { headers: req.headers });",
                  risk: "AuthorizationヘッダーやCookieがまるごと残る。記録するヘッダーを列挙する",
                },
                {
                  text: "logger.error('db error', { requestId, code: err.code });",
                },
              ]}
            />
          </Section>

          <Section title="例外の扱い: 失敗したら閉じる">
            <p>
              2025年版で新設されたA10は、想定外の状況での振る舞いの誤りを扱います。典型は、検証の途中で例外が起きたときに、許可した状態のまま処理が進んでしまう
              <strong className="text-foreground">フェイルオープン</strong>
              です。
            </p>
            <CodeBlock
              code={`// 例外が起きるとallowedがtrueのまま残る（フェイルオープン）
let allowed = true;
try {
  const order = db.query('SELECT user_id FROM orders WHERE id = ?', [id])[0];
  if (order.user_id !== user.id) allowed = false;  // orderがないと例外になる
} catch (e) {
  logger.warn('check failed', { id });
}
if (allowed) showOrder(id);`}
              language="js"
              title="避ける書き方"
            />
            <CodeBlock
              code={`// 既定は拒否。確かめられたときだけ許可する（フェイルクローズ）
function canView(user, id) {
  try {
    const order = db.query('SELECT user_id FROM orders WHERE id = ?', [id])[0];
    return order !== undefined && order.user_id === user.id;
  } catch (e) {
    logger.error('authz check error', { id, code: e.code });
    return false;
  }
}`}
              language="js"
              title="直した書き方"
            />
          </Section>

          <Section title="画面に出すエラー">
            <DefenseList
              items={[
                <>
                  画面には一般的なメッセージと、問い合わせに使える識別子（
                  <Code>requestId</Code>
                  ）だけを出す。スタックトレース・SQL文・ファイルのパスは出さない
                </>,
                <>
                  本番では開発用の設定（デバッグ表示、詳細なエラーページ）を必ず切る。演習のサーバーの{" "}
                  <Code>app.set('debug', true)</Code> はこの欠陥を再現している
                </>,
                <>
                  認証のエラーは理由を区別しない。「そのIDはありません」は、登録済みのIDを調べる手がかりになる
                </>,
                <>
                  想定外の入力（巨大なJSON、深い入れ子、極端に長い文字列）に上限を設け、処理を打ち切る。上限のない処理はサービス停止の入口になる
                </>,
              ]}
            />
            <InfoBox type="info" title="ログも漏れる前提で">
              ログは開発者・運用者・外部の監視サービスなど、多くの人と仕組みが読みます。個人情報や秘密情報は書かないか、マスクしてから書き、ログの保存期間と閲覧できる人を決めておきます。
            </InfoBox>
          </Section>

          <Quiz
            question="本番環境のログイン画面で、存在しない会員名を入れると「その会員は登録されていません」、パスワードを誤ると「パスワードが違います」と表示される。何が問題か"
            options={[
              { label: "問題はない。利用者にとって親切な表示である" },
              {
                label:
                  "登録済みの会員名を一覧で調べられ、その会員名に絞ったパスワードの試行や、標的を定めたフィッシングに使われる",
                correct: true,
              },
              { label: "表示の言葉づかいが統一されていない" },
              { label: "エラーメッセージを多言語に対応させていない" },
            ]}
            explanation="理由を区別すると、登録済みかどうかが分かります（ユーザー列挙）。「会員名かパスワードが違います」のように同じメッセージを返し、処理時間の差でも区別できないようにします。"
          />

          <PageSources path="/security/ops/logging-errors" />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
