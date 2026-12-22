import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import { SameSiteMatrix } from "@/features/security/ui/Explorers";
import {
  Code,
  DefenseList,
  ExampleCode,
  PageHeader,
  Section,
  TD_CLASS,
  TH_CLASS,
} from "@/features/security/ui/PageParts";

const ORIGIN_ROWS: { url: string; same: string; site: string }[] = [
  {
    url: "https://shop.example/mypage",
    same: "同じオリジン",
    site: "同じサイト",
  },
  {
    url: "http://shop.example/",
    same: "違う（スキーム）",
    site: "違う（スキームを含めて判定する場合）",
  },
  {
    url: "https://shop.example:8443/",
    same: "違う（ポート）",
    site: "同じサイト（ポートは見ない）",
  },
  {
    url: "https://img.shop.example/",
    same: "違う（ホスト）",
    site: "同じサイト（登録可能ドメインが同じ）",
  },
  { url: "https://evil.example/", same: "違う", site: "違うサイト" },
];

export default function OriginSite() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <PageHeader
          step={5}
          title="オリジンとサイト"
          lead={
            <p>
              ブラウザは、ページの出どころを「オリジン」と「サイト」という2つの単位で区別し、別の出どころのページができることを制限します。
              このページでは2つの単位の違いと、同一オリジンポリシー・CORS・SameSite・Fetch
              Metadataが、それぞれ何を止めて何を止めないかを確認します。
            </p>
          }
        />

        <WhyNowBox
          tags={["同一オリジンポリシー", "CORS", "SameSite", "Sec-Fetch-Site"]}
        >
          <p>
            「CORSを設定したからCSRFは大丈夫」「SameSite=Laxだから別のサイトからは何もできない」は、どちらもよくある誤解です。
            ブラウザの制限がどの操作に効くのかを正確に知っておくと、CSRFとクリックジャッキングの演習で、何が防御の本体で何が補助なのかを判断できます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <Section title="オリジンとサイトの違い">
            <p>
              <strong className="text-foreground">オリジン</strong>
              は「スキーム・ホスト・ポート」の3つ組で、すべてが一致したときだけ同じオリジンです。
              <strong className="text-foreground">サイト</strong>
              は登録可能ドメイン（<Code>shop.example</Code>{" "}
              のように、利用者が登録できる単位）で決まり、ポートは見ません。
              次の表は <Code>https://shop.example/</Code> と比べたものです。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      URL
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      オリジン
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      サイト
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ORIGIN_ROWS.map((r) => (
                    <tr key={r.url}>
                      <td className={`${TD_CLASS} font-mono text-xs`}>
                        {r.url}
                      </td>
                      <td className={TD_CLASS}>{r.same}</td>
                      <td className={TD_CLASS}>{r.site}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              サブドメインは別のオリジンですが、同じサイトです。SameSite
              Cookieが区別するのは「サイト」なので、
              同じ登録可能ドメインの下にある別のサービス（ユーザーが自由にページを置けるサブドメインなど）からのリクエストには、SameSite=Strictでも
              Cookieが付きます。
            </p>
          </Section>

          <Section title="同一オリジンポリシーは「読む」を止め、「送る」は止めない">
            <p>
              同一オリジンポリシーは、別のオリジンのページの内容をスクリプトが読むことを制限します。一方、リンク・リダイレクト・フォームの送信のように、別のオリジンへリクエストを
              <strong className="text-foreground">送ること</strong>
              は通常は許されています。
              これがCSRFの成立する理由です。攻撃者のページは、標的のサイトの応答を読めなくても、Cookieの付いたリクエストを送らせることはできます。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      仕組み
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      止めるもの
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      止めないもの
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={TD_CLASS}>同一オリジンポリシー</td>
                    <td className={TD_CLASS}>
                      別のオリジンの応答やDOMを、スクリプトが読むこと
                    </td>
                    <td className={TD_CLASS}>
                      フォームの送信、リンク、画像の読み込み（リクエストは届く）
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>CORS</td>
                    <td className={TD_CLASS}>
                      サーバーが許可しないとき、応答をスクリプトに渡すこと。単純でないリクエストは事前確認（プリフライト）で止める
                    </td>
                    <td className={TD_CLASS}>
                      フォームと同じ形の単純なリクエスト（サーバーには届き、処理される）
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>SameSite Cookie</td>
                    <td className={TD_CLASS}>
                      別のサイトが起点のリクエストに、Cookieを付けること（値によって範囲が違う）
                    </td>
                    <td className={TD_CLASS}>
                      同じサイトの別オリジンからのリクエスト。LaxならトップレベルのGET
                    </td>
                  </tr>
                  <tr>
                    <td className={TD_CLASS}>
                      Fetch Metadata（Sec-Fetch-Site）
                    </td>
                    <td className={TD_CLASS}>
                      何も止めない。サーバーが「どこから来たか」を判定する材料を渡す
                    </td>
                    <td className={TD_CLASS}>
                      サーバーが判定しなければ、何も変わらない
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <InfoBox type="warning" title="CORSはCSRFの対策ではない">
              CORSは「応答を読ませるか」を決める仕組みで、フォームと同じ形の単純リクエストが届くことは止めません（プリフライトが要るリクエストは、許可されなければ本体が送られません）。逆に、
              <Code>Access-Control-Allow-Origin</Code> と
              <Code>Access-Control-Allow-Credentials: true</Code>{" "}
              を広く返すと、別のサイトのスクリプトがCookie付きの応答を読めるようになり、守りが弱くなります。
            </InfoBox>
          </Section>

          <Section title="SameSiteの値とリクエストの種類">
            <p>
              SameSiteの値とリクエストの種類を選び、Cookieが付くかどうかと理由を確かめてください。
            </p>
            <SameSiteMatrix />
          </Section>

          <Section title="Fetch Metadata: リクエストの出どころをサーバーが知る">
            <p>
              現在の主要なブラウザは、リクエストに <Code>Sec-Fetch-Site</Code>{" "}
              ヘッダーを付けます。値は <Code>same-origin</Code>・
              <Code>same-site</Code>・<Code>cross-site</Code>・<Code>none</Code>
              （アドレスバーへの入力など）の4つです。<Code>Sec-</Code>{" "}
              で始まるヘッダーはページのスクリプトから設定も変更もできないので、サーバーは出どころの判定に使えます。
            </p>
            <ExampleCode
              code={`// 状態を変えるリクエストで、別のサイトから来たものを拒否する
app.use((req, res, next) => {
  const site = req.get('sec-fetch-site');
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (unsafe && site === 'cross-site') {
    return res.status(403).send('別のサイトからの操作は受け付けません');
  }
  next();
});`}
              language="js"
              title="Fetch Metadataによる判定（CSRFの演習で使う）"
            />
            <p>
              ヘッダーを付けない古いブラウザもあるため、ヘッダーがないときは{" "}
              <Code>Origin</Code> ヘッダーの確認に切り替えます。
            </p>
          </Section>

          <Section title="埋め込みの制限: クリックジャッキング">
            <p>
              攻撃者のページが、標的のサイトを透明なiframeで重ね、利用者に別のボタンを押したつもりで標的のボタンを押させる手口をクリックジャッキングと呼びます。
              防御は、自分のページを埋め込んでよい相手を応答ヘッダーで指定することです。
            </p>
            <ExampleCode
              code={`Content-Security-Policy: frame-ancestors 'self'
X-Frame-Options: SAMEORIGIN`}
              language="http"
              title="自分のサイト以外からの埋め込みを禁じる"
              kind="project"
            />
            <p>
              <Code>frame-ancestors</Code> が本体で、
              <Code>X-Frame-Options</Code> は古いブラウザ向けの併記です。
              <Code>frame-ancestors</Code> は<Code>default-src</Code>{" "}
              の指定を引き継がないので、<Code>default-src 'none'</Code>{" "}
              だけでは埋め込みを止められません。また、どちらも{" "}
              <Code>&lt;meta&gt;</Code>{" "}
              タグでは効かず、応答ヘッダーで送る必要があります。
            </p>
          </Section>

          <Section title="防御の要点">
            <DefenseList
              items={[
                <>
                  状態を変える操作にGETを使わない。SameSite=Laxでも、別のサイトからのトップレベルのGETにはCookieが付く
                </>,
                <>
                  CSRFの本体はトークンかFetch
                  Metadataによる判定。SameSiteは多層防御として明示する
                </>,
                <>
                  CORSの許可は必要なオリジンだけに絞り、資格情報付きの許可を広く出さない
                </>,
                <>
                  自分のページを埋め込ませない場合は、frame-ancestorsを応答ヘッダーで送る
                </>,
              ]}
            />
          </Section>

          <Quiz
            question="https://shop.example のセッションCookieはSameSite=Strict。https://blog.shop.example に置かれた第三者の記事ページから、shop.exampleへPOSTするフォームが送信された。Cookieは付くか"
            options={[
              {
                label:
                  "付かない。Strictは別のオリジンからのリクエストに付けない",
              },
              {
                label:
                  "付く。blog.shop.exampleとshop.exampleは同じサイトなので、SameSiteでは区別されない",
                correct: true,
              },
              { label: "付かない。POSTにはSameSiteの値にかかわらず付かない" },
              { label: "CORSの設定によって決まる" },
            ]}
            explanation="SameSiteが判定するのはオリジンではなくサイトです。サブドメインは同じサイトなので、Strictでも付きます。同じ登録可能ドメインの下に、他人が内容を書けるページがある場合は、トークンやOriginの確認で守ります。"
          />

          <PageSources path="/security/basics/origin-site" />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
