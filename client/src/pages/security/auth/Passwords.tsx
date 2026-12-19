import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import PasswordExplorer from "@/features/security/ui/PasswordExplorer";
import {
  Code,
  DefenseList,
  FiveW1H,
  PageHeader,
  Section,
  TD_CLASS,
  TH_CLASS,
} from "@/features/security/ui/PageParts";

export default function Passwords() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <PageHeader
          step={15}
          title="パスワードの保存"
          lead={
            <p>
              SQLインジェクションの演習2では、会員の表からパスワードが平文のまま読み出されました。データベースの中身は、いつか漏れる前提で保存の仕方を決めます。
              このページでは、保存の方法による違いを確かめ、パスワードそのものに頼らない認証（パスキー）までを整理します。
            </p>
          }
        />

        <WhyNowBox
          tags={[
            "Argon2id",
            "ソルト",
            "クレデンシャルスタッフィング",
            "パスキー",
          ]}
        >
          <p>
            漏れたパスワードは、そのサイトだけでなく、同じパスワードを使い回している別のサイトへのログインにも使われます（クレデンシャルスタッフィング）。
            保存の方法は自分のサイトの利用者を、受け付けるパスワードの規則とログインの仕組みは他のサイトから漏れたパスワードによる被害を、それぞれ左右します。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <Section title="保存の方法を比べる">
            <p>
              同じパスワードを使う会員（aliceとcarol）と、長いランダムなパスワードの会員（dave）を、4つの方法で保存したときにデータベースに残る値を比べます。
            </p>
            <PasswordExplorer />
            <p>
              ハッシュ関数は元に戻せない計算ですが、攻撃者は候補のパスワードを同じ関数に通して一致するものを探せます。
              SHA-256のような汎用のハッシュ関数は速く計算できるように作られているため、専用の機器を使えば1秒あたりに膨大な数の候補を試せます。
              パスワードの保存には、わざと計算に時間とメモリを使うように作られた関数を使います。
            </p>
          </Section>

          <Section title="推奨される関数と設定">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-sm text-muted-foreground mb-2">
                  OWASP Password Storage Cheat
                  Sheetの最小の設定（2026年12月時点）
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      関数
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      設定
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      位置づけ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={TD_CLASS}>Argon2id</td>
                    <td className={TD_CLASS}>メモリ19MiB、反復2、並列度1</td>
                    <td className={TD_CLASS}>第一の選択肢</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>scrypt</td>
                    <td className={TD_CLASS}>N=2^17、r=8、p=1</td>
                    <td className={TD_CLASS}>Argon2idが使えない場合</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>bcrypt</td>
                    <td className={TD_CLASS}>
                      ワークファクター10以上。入力は72バイトまで
                    </td>
                    <td className={TD_CLASS}>既存のシステム向け</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>PBKDF2-HMAC-SHA-256</td>
                    <td className={TD_CLASS}>600,000回以上</td>
                    <td className={TD_CLASS}>FIPS-140への準拠が必要な場合</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <InfoBox type="info" title="推奨値は上がっていく">
              表の値は規格ではなく、OWASPがその時点の計算機の性能から示している最小値です。計算機が速くなるにつれて引き上げられてきました。
              保存する値に関数の種類と設定を含めておき（多くのライブラリが{" "}
              <Code>$argon2id$v=19$m=19456,t=2,p=1$…</Code>{" "}
              の形で含める）、ログインの成功時に新しい設定で計算し直せるようにしておきます。
            </InfoBox>
            <CodeBlock
              code={`import { hash, verify } from '@node-rs/argon2';

// 登録: ソルトはライブラリが生成し、結果の文字列に含める
const stored = await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });

// ログイン: 保存した文字列から設定とソルトを読み、同じ計算をして比べる
const ok = await verify(stored, password);`}
              language="ts"
              title="Node.jsでArgon2idを使う例"
            />
          </Section>

          <Section title="漏れたパスワードによるログインを防ぐ">
            <FiveW1H
              caption="クレデンシャルスタッフィングの5W1H"
              row={{
                who: "他のサイトから漏れたIDとパスワードの組を入手した攻撃者",
                what: "利用者のアカウントへのログイン。ポイントの不正利用、個人情報の閲覧、なりすまし",
                when: "大規模な漏えいの後。組の一覧は長く出回り続ける",
                where: "ログイン画面とAPI",
                why: "利用者が複数のサイトで同じパスワードを使い回し、ログインがパスワードだけで成立するから",
                how: "多要素認証やパスキー、漏えい済みのパスワードの拒否、試行の検知と制限、ログインの失敗理由を区別しないエラーメッセージ",
              }}
            />
            <DefenseList
              items={[
                <>
                  長さを重視する。多要素認証がない場合は15文字未満を、ある場合は8文字未満を弱いとみなし、最大長は64文字以上を許す
                </>,
                <>
                  大文字・記号を必ず混ぜる、といった文字種の規則は課さない。定期的な変更も求めない
                </>,
                <>
                  過去の漏えいに含まれるパスワードを、登録と変更の時点で拒否する
                </>,
                <>
                  「IDが違います」「パスワードが違います」を区別せず、同じメッセージを返す（登録済みのIDを調べられないようにする）
                </>,
                <>
                  同じIDや同じ送信元からの失敗が続いたら、遅延・追加の確認・通知で対応する
                </>,
              ]}
            />
          </Section>

          <Section title="パスワードに頼らない: パスキー">
            <p>
              パスキー（WebAuthn）は、端末の中の秘密鍵で署名してログインする仕組みです。サーバーに保存するのは公開鍵だけなので、漏れてもログインには使えません。
              さらに、パスキーは作成したサイト（RP
              ID）に結び付けられ、ブラウザは見た目をまねた別のドメインではそのパスキーを使わせません。
              パスワードやワンタイムパスワードを入力させるフィッシングは、仕組みの上で成立しなくなります。
            </p>
            <p>
              WebAuthn Level
              3は2026年8月25日にW3Cの勧告になりました。一方で、パスキーを選べないサイトはまだ多く、アカウントの復旧の経路（メールでのリセットなど）が新しい弱点として残ります。
            </p>
          </Section>

          <Quiz
            question="既存のシステムで、パスワードがソルトなしのMD5で保存されていた。最も適切な移行の方法はどれか"
            options={[
              { label: "全員のMD5の値を、そのままSHA-256に計算し直す" },
              {
                label:
                  "MD5の値をArgon2idで包んで保存し直し、次のログインの成功時に平文からArgon2idで計算し直す",
                correct: true,
              },
              {
                label:
                  "全員にパスワードの変更を求めるメールを送り、リンクから変更させる",
              },
              { label: "MD5の値にソルトを足す" },
            ]}
            explanation="ログインを待つと、ログインしない利用者の弱い値が残り続けます。既存の値をそのまま強い関数で包めば、すぐに全員を守れます。照合のときは、入力をMD5に通してからArgon2idで照合し、成功した時点で平文から計算し直します。一斉のメールは、それ自体がフィッシングと区別しにくくなります。"
          />

          <PageSources path="/security/auth/passwords" />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
