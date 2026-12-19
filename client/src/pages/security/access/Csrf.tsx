import { Ban, Cookie, Globe, Server, User } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { csrf } from "@/features/security/labs/csrf";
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

// 防御の層。上から順に、効く範囲と前提を並べる
const LAYERS = [
  {
    layer: "CSRFトークン",
    how: "セッションごとの秘密の値をフォームに埋め込み、送信時に照合する",
    note: "攻撃者のページからは値を読めない。XSSがあれば読まれる",
  },
  {
    layer: "Fetch Metadata",
    how: "Sec-Fetch-Siteがsame-originかnoneでない状態変更を断る",
    note: "ブラウザが付けるヘッダーで、ページのスクリプトからは偽れない",
  },
  {
    layer: "Originの確認",
    how: "Sec-Fetch-Siteが無いときに、Originが自サイトかを見る",
    note: "Fetch Metadataを送らない古いブラウザへの備え",
  },
  {
    layer: "SameSite=Lax",
    how: "別のサイトからのPOSTにCookieを付けない",
    note: "多層防御。サイトの判定はオリジンより粗い（サブドメインは同じサイト）",
  },
];

export default function Csrf() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={11}
            title="クロスサイトリクエストフォージェリ（CSRF）"
            lead={
              <p>
                ブラウザは、どのサイトのページから送ったリクエストにも、宛先のCookieを付けることがあります。
                サーバーが「Cookieが付いていれば本人の操作」とみなすと、別のサイトに置いた罠のフォームから、ログイン中の利用者の設定を書き換えられます。
                このページでは、送信元の違いがヘッダーにどう現れるかを観察し、トークンとFetch
                Metadataで断ります。
              </p>
            }
          />

          <WhyNowBox
            tags={["A01:2025 Broken Access Control", "CWE-352", "SameSite"]}
          >
            <p>
              主要なブラウザがCookieの既定を <Code>SameSite=Lax</Code>{" "}
              に近づけたことで、何もしなくても防がれる場面は増えました。一方で、外部のサービスとの連携や埋め込みのために{" "}
              <Code>SameSite=None</Code>{" "}
              を明示するサイトでは、従来どおり成立します。既定に頼らず、サーバーが自分で確かめる形を身につけます。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="何が起きるのか">
              <AttackFlow
                caption="CSRFの流れ"
                vulnerable={[
                  {
                    icon: User,
                    actor: "被害者（ショップにログイン中）",
                    text: "攻撃者が用意したページを開く",
                  },
                  {
                    icon: Globe,
                    actor: "攻撃者のページ",
                    text: "ショップあてのフォームを自動で送信する",
                  },
                  {
                    icon: Cookie,
                    actor: "被害者のブラウザ",
                    text: "ショップのCookieを付けて送る",
                  },
                  {
                    icon: Server,
                    actor: "ショップのサーバー",
                    text: "本人の操作と区別せず、メールアドレスを変える",
                    mark: "danger",
                  },
                ]}
                fixed={[
                  { icon: User, actor: "被害者", text: "同じページを開く" },
                  {
                    icon: Globe,
                    actor: "攻撃者のページ",
                    text: "同じフォームを送信する",
                  },
                  {
                    icon: Server,
                    actor: "ショップのサーバー",
                    text: "トークンと送信元のサイトを確かめ、別のサイトからの変更を断る",
                    mark: "safe",
                  },
                  {
                    icon: Ban,
                    actor: "結果",
                    text: "メールアドレスは変わらない",
                  },
                ]}
              />
              <p>
                攻撃者は、自分のサイト <Code>evil.example</Code>{" "}
                に次のようなフォームを置きます。被害者がこのページを開くと、フォームが送信されます。
              </p>
              <ExampleCode
                code={`<form method="post" action="https://shop.example/settings/email">
  <input type="hidden" name="email" value="attacker@evil.example">
</form>`}
                language="html"
                title="罠のページのフォーム（観察用の例）"
              />
              <p>
                リクエストは被害者のブラウザから送られるので、
                <Code>shop.example</Code> のCookieが付きます（
                <Code>SameSite=None</Code>{" "}
                の場合）。サーバーから見ると、本人が設定画面から送ったリクエストと本文もCookieも同じです。
                違いはブラウザが付けるヘッダー（<Code>Origin</Code> と{" "}
                <Code>Sec-Fetch-Site</Code>）にだけ現れます。
              </p>
              <p>
                攻撃者は応答を読めません。それでも、メールアドレスの変更や送金のように「送るだけで状態が変わる」操作なら目的を達します。
                メールアドレスを変えられると、パスワードの再設定を経由してアカウントを乗っ取られます。
              </p>
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="CSRFの5W1H"
                row={{
                  who: "攻撃者が罠のページを用意し、ログイン中の被害者がそれを開く",
                  what: "被害者の権限での状態の変更（メールアドレス・パスワードの変更、購入、送金、投稿）",
                  when: "被害者がログインしたまま、別のサイトのページを開いたとき",
                  where:
                    "Cookieだけで本人を確かめている、状態を変える処理（POST・PUT・DELETE）",
                  why: "ブラウザが送信元のサイトに関係なくCookieを付け、サーバーが送信元を確かめていないから",
                  how: "CSRFトークンを照合し、Fetch Metadataで別のサイトからの状態変更を断る。多層防御としてSameSite=Laxを付ける",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              罠のページも被害者も模擬環境の中にあります。罠のページの{" "}
              <Code>{"<script>"}</Code>{" "}
              は実行されず、「開くと自動で送信される」動作は最初のフォームを送ることで再現しています。
            </InfoBox>
          </div>

          <section aria-labelledby="lab-csrf">
            <h2
              id="lab-csrf"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習: 罠のページから会員のメールアドレスを書き換える
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                まず攻撃者のブラウザで自分の設定を変え、「通信」で本文とヘッダーを確かめます。次に罠のページから同じ送信を行い、
                <Code>Sec-Fetch-Site</Code> と <Code>Origin</Code>{" "}
                の値がどう変わるか、Cookieが付いているかを比べます。
              </p>
              <p>
                被害者の行動の罠のページは、送信先（<Code>action</Code>
                ）が空の雛形です。送信先は、攻撃者のブラウザで設定画面を調べて自分で入れます。
              </p>
            </div>
            <SecurityLab scenario={csrf} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="防御を重ねる">
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">CSRFへの防御の層</caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        層
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        すること
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        前提と限界
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {LAYERS.map((row) => (
                      <tr key={row.layer}>
                        <th scope="row" className={TH_CLASS}>
                          {row.layer}
                        </th>
                        <td className={TD_CLASS}>{row.how}</td>
                        <td className={TD_CLASS}>{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                トークンの照合では、値が無い場合と空の場合を必ず断ります。セッションにトークンがまだ無い状態で{" "}
                <Code>undefined === undefined</Code>{" "}
                を比べると、一致したことになって通ってしまいます。演習のテストはこの書き方も落とします。
              </p>
            </Section>

            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      状態を変える処理にCSRFトークンを要求する。
                    </strong>
                    セッションごとに推測できない値を作り、フォームのhidden
                    で渡して、送信時に一定時間で比較します。
                  </>,
                  <>
                    <strong className="text-foreground">
                      Fetch Metadataで送信元を確かめる。
                    </strong>
                    <Code>Sec-Fetch-Site: cross-site</Code>{" "}
                    の状態変更は断ります。ヘッダーが無いときは{" "}
                    <Code>Origin</Code> を確かめます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      状態の変更にGETを使わない。
                    </strong>
                    GETは画像やリンクからも送られ、<Code>SameSite=Lax</Code>{" "}
                    でもトップレベルの移動ならCookieが付きます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      SameSiteを明示する。
                    </strong>
                    <Code>None</Code> が必要な連携が無ければ <Code>Lax</Code>{" "}
                    にします。
                  </>,
                  <>
                    <strong className="text-foreground">XSSを残さない。</strong>
                    同じオリジンで動くスクリプトはトークンを読めるため、XSSがあればCSRFの対策はすべて迂回されます。
                  </>,
                ]}
              />
              <InfoBox type="info" title="CORSはCSRFの対策ではない">
                CORSは、別のオリジンのスクリプトが応答を「読む」ことを許すかの仕組みです。フォームの送信は、CORSの許可が無くても送られます。
                CORSの設定を厳しくしても、送るだけで成立するCSRFは止まりません。
              </InfoBox>
            </Section>

            <Quiz
              question="APIはJSONだけを受け付け、Content-Type: application/jsonでなければ断っている。CSRFについて正しいものはどれか"
              options={[
                {
                  label:
                    "フォームからはこの形式で送れないため、送信元を確かめなくてよい",
                },
                {
                  label:
                    "多くの場合は防げるが、Content-Typeの確認の漏れや、ブラウザの仕様の変化に左右される。トークンかFetch Metadataで送信元を確かめる",
                  correct: true,
                },
                { label: "JSONは暗号化されているので安全" },
                { label: "CORSの設定だけで十分" },
              ]}
              explanation="HTMLのフォームが送れるContent-Typeは限られているため、JSONだけを受け付けるAPIは結果としてCSRFが難しくなります。ただしこれは副次的な効果で、Content-Typeを確かめない実装やtext/plainを受け付ける実装では成立します。送信元をサーバーが明示的に確かめる対策を入れます。"
            />

            <PageSources path="/security/access/csrf" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
