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

export default function LawEthics() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <PageHeader
          step={3}
          title="法律と倫理"
          lead={
            <p>
              攻撃の仕組みを知ることは、防御を書くための前提です。同時に、知った手口を他人のシステムで試すことは犯罪になりえます。
              このページでは、手を動かす前に押さえる日本の法律と、脆弱性を見つけたときの振る舞い方を確認します。
            </p>
          }
        />

        <WhyNowBox
          tags={["不正アクセス禁止法", "脆弱性の届出", "許可された環境"]}
        >
          <p>
            「確かめただけ」「被害は出していない」は、法律上の言い訳になりません。また、善意で見つけた脆弱性も、伝え方を誤ると相手にとっては攻撃と区別できません。
            演習を始める前に線を引いておくと、学んだことを安心して仕事に使えます。
          </p>
        </WhyNowBox>

        <InfoBox type="warning" title="このページは法律の解説書ではありません">
          以下は学習の前提として知っておく範囲の整理です。条文と罰則は改正されることがあり、個別の行為が罪に当たるかは事情によって変わります。
          判断が必要な場面では、条文（e-Gov法令検索）と専門家の助言を確かめてください。
        </InfoBox>

        <div className="space-y-12 mt-8">
          <Section title="関わる法律">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-sm text-muted-foreground mb-2">
                  Webのセキュリティを学ぶときに関わる主な法律
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      法律
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      何を禁じるか（要約）
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      罰則の例
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={TD_CLASS}>不正アクセス禁止法</td>
                    <td className={TD_CLASS}>
                      他人のIDとパスワードを使ってログインすること、認証の仕組みの欠陥を突いて、本来は認証が必要な機能を使えるようにすること（不正アクセス行為）
                    </td>
                    <td className={TD_CLASS}>
                      3年以下の拘禁刑又は100万円以下の罰金（11条）
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>同上</td>
                    <td className={TD_CLASS}>
                      他人の識別符号（IDとパスワードなど）を不正に取得すること、保管すること、偽のログイン画面で入力させること。不正アクセスに使うと知って他人に教えること
                    </td>
                    <td className={TD_CLASS}>
                      1年以下の拘禁刑又は50万円以下の罰金（12条各号）
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>同上</td>
                    <td className={TD_CLASS}>
                      上のほかに、正当な理由なく他人の識別符号を教えること
                    </td>
                    <td className={TD_CLASS}>30万円以下の罰金（13条）</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      刑法（不正指令電磁的記録に関する罪）
                    </td>
                    <td className={TD_CLASS}>
                      正当な理由なく、利用者の意図に反して動くプログラムを作る・提供する・保管すること（いわゆるウイルス罪）
                    </td>
                    <td className={TD_CLASS}>
                      類型ごとに定めがある（168条の2・168条の3）
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>個人情報保護法</td>
                    <td className={TD_CLASS}>
                      事業者として、個人データの漏えい等が起きたときの報告と本人への通知を求める（守る側の義務）
                    </td>
                    <td className={TD_CLASS}>
                      報告と通知の義務。命令に従わない場合の罰則がある
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              このマニュアルの演習でいえば、SQLインジェクションでのログインの突破、セッション固定、JWTの改ざんによる管理者機能の利用は、実在のサイトで行えば不正アクセス行為に当たりうる操作です。
              ページの中の模擬環境で行う限り、相手は存在しません。
            </p>
          </Section>

          <Section title="判断が分かれた事例: Coinhive事件">
            <p>
              Webサイトに、閲覧者のCPUで暗号資産の採掘を行うスクリプト（Coinhive）を設置した人が、不正指令電磁的記録保管の罪に問われた事件です。
              一審は無罪、二審は罰金10万円の有罪、2022年1月20日に最高裁判所第1小法廷が二審の判決を破棄し、無罪が確定しました。
            </p>
            <p>
              争点は、閲覧者が想定しない処理をさせるプログラムのうち、どこからが「不正な指令」に当たるかでした。
              この事件は「仕組みが似ていれば罪になる」とも「罪にならない」とも一般化できないことを示しています。
              自分の作るものが利用者の意図に反して動かないか、という問いは、法律より前に設計の問いとして持っておきます。
            </p>
          </Section>

          <Section title="試してよい場所、いけない場所">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      場所
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      扱い
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={TD_CLASS}>このマニュアルの模擬環境</td>
                    <td className={TD_CLASS}>
                      ページの中で完結し、外部へ通信しない。自由に試してよい
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      自分の手元で動かす練習用のアプリ（OWASP Juice Shopなど）
                    </td>
                    <td className={TD_CLASS}>
                      練習のために作られた、わざと脆弱なアプリ。自分の端末か自分が管理する環境で動かす
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      自分が開発している業務システムの検証環境
                    </td>
                    <td className={TD_CLASS}>
                      組織の許可と範囲の取り決めを文書で得てから。本番のデータや共有の環境に影響しないか確かめる
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      他人のサービス（本番も検証用も）
                    </td>
                    <td className={TD_CLASS}>
                      明示の許可（バグバウンティの規約を含む）がない限り試さない。
                      <Code>'</Code>{" "}
                      を1つ入れて反応を見る程度でも、意図を説明できない
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="脆弱性を見つけたら">
            <p>
              利用しているサービスで、偶然おかしな挙動に気づくことがあります。そのときに確かめるために攻撃を重ねるのではなく、運営者に伝える経路を探します。
            </p>
            <DefenseList
              items={[
                <>
                  サイトに <Code>/.well-known/security.txt</Code>{" "}
                  があれば、記載された連絡先へ報告する。security.txtは、セキュリティの問題についてサイトの運営者に連絡したい人のための、決まった場所に置くテキストファイルです
                </>,
                <>
                  日本のソフトウェアやWebサイトであれば、IPAの「情報セキュリティ早期警戒パートナーシップ」の届出窓口を使える
                </>,
                <>
                  報告には、再現に必要な最小限の情報だけを書く。他人の個人情報を取得した場合は、保存せず、取得したことを伝える
                </>,
                <>
                  修正されるまで内容を公開しない。公開の時期は運営者と調整する
                </>,
              ]}
            />
            <p>
              守る側としては、報告を受け取る窓口を用意し、報告者を法的措置で脅さないことが求められます（OWASPのVulnerability
              Disclosure Cheat Sheet）。
              自分のサイトにsecurity.txtを置くことは、このマニュアルの最後の「設計から運用まで」でも扱います。
            </p>
          </Section>

          <Quiz
            question="勤務先と取引のあるECサイトで、検索欄に ' を入れるとSQLのエラーが表示された。最も適切な行動はどれか"
            options={[
              {
                label: "本当に脆弱か確かめるため、マニュアルの入力例を順に試す",
              },
              { label: "SNSで注意喚起する" },
              {
                label:
                  "それ以上は試さず、サイトの連絡先かIPAの届出窓口に、見た現象だけを報告する",
                correct: true,
              },
              { label: "取引先なので、勤務先の権限で調査してよい" },
            ]}
            explanation="エラーが出たこと自体は、偶然の入力でも起こりえます。そこから先を確かめる操作は、許可がなければ不正アクセス行為に当たるおそれがあります。修正前に公開すると、攻撃者に手がかりを渡すことにもなります。取引関係は、相手のシステムを調べる許可にはなりません。"
          />

          <PageSources path="/security/intro/law-ethics" />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
