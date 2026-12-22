import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import { CookieAttributeExplorer } from "@/features/security/ui/Explorers";
import {
  Code,
  DefenseList,
  ExampleCode,
  PageHeader,
  Section,
  TD_CLASS,
  TH_CLASS,
} from "@/features/security/ui/PageParts";

export default function HttpSession() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <PageHeader
          step={4}
          title="HTTPとCookieとセッション"
          lead={
            <p>
              HTTPは1回ごとに独立したやり取りで、前のリクエストを覚えていません。ログインした状態を続けるために、サーバーはセッションを作り、そのIDをCookieでブラウザに持たせます。
              このページでは、演習の画面に出るリクエスト・Cookie・セッションが何を表しているかを確認します。
            </p>
          }
        />

        <WhyNowBox
          tags={["Set-Cookie", "HttpOnly", "Secure", "SameSite", "__Host-"]}
        >
          <p>
            多くの攻撃は「セッションIDを手に入れる」「他人のセッションIDの付いたリクエストを送らせる」「自分の用意したIDを使わせる」のどれかを狙います。
            Cookieの属性はそのそれぞれに効く防御の層です。どの属性が何を防ぎ、何を防がないかを先に整理しておくと、後の演習で何が起きているかを読み取れます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <Section title="ログインからマイページまでのやり取り">
            <p>
              演習の舞台の通販サイトにログインすると、ブラウザとサーバーの間では次のやり取りが起きます。演習の「通信」と「Cookie」のタブは、この内容を表示しています。
            </p>
            <ExampleCode
              code={`POST /login HTTP/1.1
Host: shop.example
Content-Type: application/x-www-form-urlencoded

name=alice&password=sunflower2024`}
              language="http"
              title="1. ブラウザ → サーバー: ログインのフォームを送る"
            />
            <ExampleCode
              code={`HTTP/1.1 302 Found
Location: /mypage
Set-Cookie: sid=4f9c2b7e8a1d6c30e5b4a9f2c7d8e1a0; Path=/; HttpOnly; Secure; SameSite=Lax`}
              language="http"
              title="2. サーバー → ブラウザ: セッションを作り、IDをCookieで渡す"
            />
            <ExampleCode
              code={`GET /mypage HTTP/1.1
Host: shop.example
Cookie: sid=4f9c2b7e8a1d6c30e5b4a9f2c7d8e1a0`}
              language="http"
              title="3. ブラウザ → サーバー: 以後のリクエストにCookieが自動で付く"
            />
            <p>
              サーバーは届いた <Code>sid</Code>{" "}
              でセッションの記録を引き、「このリクエストはaliceのものだ」と判断します。
              つまり、
              <strong className="text-foreground">
                セッションIDを持っている人がその利用者として扱われます
              </strong>
              。パスワードを知らなくても、IDさえ手に入れば同じことができます。
            </p>
          </Section>

          <Section title="セッションIDに求められること">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      要件
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      理由
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      崩れたときの攻撃
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={TD_CLASS}>
                      推測できない（暗号論的な乱数で、64ビット以上のエントロピー）
                    </td>
                    <td className={TD_CLASS}>
                      連番や時刻から作ると、他人のIDを当てられる
                    </td>
                    <td className={TD_CLASS}>セッションIDの推測</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      ログインなど権限が変わるたびに作り直す
                    </td>
                    <td className={TD_CLASS}>
                      ログイン前のIDを攻撃者が知っていると、ログイン後もそのIDが使える
                    </td>
                    <td className={TD_CLASS}>セッション固定</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>URLに載せない</td>
                    <td className={TD_CLASS}>
                      URLは履歴・ログ・Refererヘッダーに残る
                    </td>
                    <td className={TD_CLASS}>
                      Refererからの漏えい、セッション固定
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      スクリプトから読めない、平文の通信に載らない
                    </td>
                    <td className={TD_CLASS}>
                      XSSや盗聴で読まれると、そのまま使われる
                    </td>
                    <td className={TD_CLASS}>セッションハイジャック</td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      一定時間で期限が切れ、ログアウトでサーバー側の記録も消える
                    </td>
                    <td className={TD_CLASS}>
                      Cookieを消しても、サーバー側に記録が残っていればIDは有効なまま
                    </td>
                    <td className={TD_CLASS}>盗まれたIDの長期間の悪用</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              64ビットという値は、OWASPのSession Management Cheat
              Sheetが2026年12月時点で示す最小値です。計算機の性能の向上に合わせて、推奨値は見直されてきました。
            </p>
          </Section>

          <Section title="Cookieの属性を組み合わせる">
            <p>
              次の部品で属性を切り替えると、<Code>Set-Cookie</Code>{" "}
              の行と、それぞれの脅威に効くかどうかが変わります。
              表示した対策をすべて有効にしても、XSSやCSRFそのものの対策（出力の符号化やトークンの照合）は別に必要です。
            </p>
            <CookieAttributeExplorer />
            <InfoBox type="info" title="仕様の値と、ブラウザの実際の動き">
              SameSiteを指定しなかったときの扱いは、仕様の上では「Laxを既定にしてよい」という形で、ブラウザによって違います。ChromeとEdgeは既定でLaxとして扱い、Safariはそうしていません。
              さらに既定のLaxには、Cookieが設定されてから2分以内のPOSTにはCookieを付ける過渡的な例外（Lax+POST）を持つ実装があります。
              未指定の挙動に頼らず、SameSiteは必ず明示します。
            </InfoBox>
          </Section>

          <Section title="通信路の保護: HTTPSとHSTS">
            <p>
              Secure属性はHTTPSの通信でだけCookieを送らせますが、利用者が最初に{" "}
              <Code>http://</Code> でアクセスした1回目は守れません。
              <Code>Strict-Transport-Security</Code>
              （HSTS）ヘッダーを受け取ったブラウザは、以後そのサイトへHTTPSでしか接続しなくなります。
              HSTSも最初の1回はHTTPSの応答で受け取る必要があり、最初のHTTPの通信を経ずにHTTPSを使わせるのが、ブラウザに最初から組み込まれるpreloadリストです。
            </p>
            <ExampleCode
              code={`Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`}
              language="http"
              title="HSTSの例（2年間、サブドメインも含める）"
              kind="project"
            />
          </Section>

          <Section title="防御の要点">
            <DefenseList
              items={[
                <>
                  セッションの管理は、フレームワークの仕組みを使う。IDの生成や比較を自作しない
                </>,
                <>
                  ログインの成功時にセッションIDを作り直す（演習「セッション固定」で確かめる）
                </>,
                <>
                  セッションCookieには{" "}
                  <Code>HttpOnly; Secure; SameSite=Lax</Code>{" "}
                  を基本に付け、可能なら <Code>__Host-</Code> 接頭辞を使う
                </>,
                <>
                  ログアウトと期限切れでは、サーバー側のセッションの記録を消す
                </>,
                <>サイト全体をHTTPSにし、HSTSを送る</>,
              ]}
            />
          </Section>

          <Quiz
            question="セッションCookieにHttpOnlyを付けた。これで防げることはどれか"
            options={[
              { label: "XSSで、攻撃者のスクリプトがページ上で動くこと" },
              {
                label:
                  "XSSのスクリプトが、利用者のセッションで買い物のリクエストを送ること",
              },
              {
                label:
                  "XSSのスクリプトが、document.cookieからセッションIDを読み出して外部へ送ること",
                correct: true,
              },
              { label: "別のサイトから、利用者のCookie付きでPOSTされること" },
            ]}
            explanation="HttpOnlyは、JavaScriptからCookieを読めなくする属性です。スクリプトの実行そのものや、そのページから送るリクエストにCookieが付くことは止めません。別のサイトからのPOSTに効くのはSameSiteです。"
          />

          <PageSources path="/security/basics/http-session" />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
