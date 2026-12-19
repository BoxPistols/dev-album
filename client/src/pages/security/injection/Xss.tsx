import { Ban, Globe, Server, User, UserX } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { xssReflected, xssStored } from "@/features/security/labs/xss";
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

// 出力先の文脈ごとの符号化。表の行として並べる
const CONTEXTS = [
  {
    context: "HTMLの本文",
    example: "<p>ここ</p>",
    encode: "& < > \" ' を文字参照にする",
  },
  {
    context: "引用符で囲んだ属性値",
    example: '<input value="ここ">',
    encode: "同上。属性値は必ず引用符で囲む",
  },
  {
    context: "URLの属性（href・src）",
    example: '<a href="ここ">',
    encode: "スキームをhttpsなどの許可したものに限る。javascript: を通さない",
  },
  {
    context: "JavaScriptの中",
    example: "<script>const q = 'ここ'</script>",
    encode: "原則として入れない。値はdata属性やJSONで渡す",
  },
];

export default function Xss() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={7}
            title="クロスサイトスクリプティング（XSS）"
            lead={
              <p>
                利用者の入力をHTMLに組み込むとき、入力の中の記号がタグや属性として読まれると、
                攻撃者の書いたスクリプトが別の利用者のブラウザで動きます。
                このページでは、保存されて配られる形と、URLから反射される形の2つを観察し、出力の直前で符号化して止めます。
              </p>
            }
          />

          <WhyNowBox tags={["A05:2025 Injection", "CWE-79", "出力時の符号化"]}>
            <p>
              SQLインジェクションでは、入力がデータベースで構文として読まれました。XSSでは、同じことがブラウザのHTMLの解釈で起きます。
              被害を受けるのはサーバーではなく、ページを開いた別の利用者です。そのため、サーバーのログだけを見ていると気づきにくい種類の欠陥です。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="何が起きるのか">
              <AttackFlow
                caption="保存型XSSの流れ"
                vulnerable={[
                  {
                    icon: UserX,
                    actor: "攻撃者",
                    text: (
                      <>
                        レビューに <Code>&lt;script&gt;</Code>{" "}
                        を含む文を投稿する
                      </>
                    ),
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "保存した文をそのままHTMLにつないで返す",
                    mark: "danger",
                  },
                  {
                    icon: Globe,
                    actor: "被害者のブラウザ",
                    text: "文の中のタグをスクリプトとして実行する",
                  },
                  {
                    icon: User,
                    actor: "結果",
                    text: "ページを開いた人の権限で、攻撃者のスクリプトが動く",
                  },
                ]}
                fixed={[
                  { icon: UserX, actor: "攻撃者", text: "同じ文を投稿する" },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: (
                      <>
                        表示するときに <Code>&lt;</Code> <Code>&amp;</Code>{" "}
                        などを文字参照に変える
                      </>
                    ),
                    mark: "safe",
                  },
                  {
                    icon: Globe,
                    actor: "被害者のブラウザ",
                    text: "タグを文字として表示する",
                  },
                  {
                    icon: Ban,
                    actor: "結果",
                    text: "スクリプトは実行されない",
                  },
                ]}
              />
              <p>
                次のコードは、レビューの本文をそのままHTMLにつないでいます。
              </p>
              <ExampleCode
                code={`html += '<li><b>' + review.name + '</b> ' + review.body + '</li>';`}
                language="js"
                title="入力をHTMLにつないでいる"
              />
              <p>
                本文に <Code>{"<b>太字</b>"}</Code>{" "}
                を書くと、画面には太字が表示されます。入力が文字としてではなく、HTMLのタグとして解釈された証拠です。
                同じ経路で <Code>{"<img src=x onerror=alert(1)>"}</Code>{" "}
                を入れると、画像の読み込みに失敗したときに属性の中のスクリプトが動きます。
                <Code>{"<script>"}</Code>{" "}
                という文字列を禁止しても、イベントの属性を使う書き方が残ります。
              </p>
              <p>
                スクリプトはそのページのオリジンで動くため、ページに表示されている情報を読み、利用者の代わりに操作を送れます。
                セッションのCookieに <Code>HttpOnly</Code>{" "}
                が付いていなければ、Cookieそのものも読まれます。
              </p>
            </Section>

            <Section title="2つの型">
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">XSSの型の比較</caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        型
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        入力が残る場所
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        被害者がすること
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={TH_CLASS}>
                        保存型（stored）
                      </th>
                      <td className={TD_CLASS}>
                        データベース。ページを開いた全員に配られる
                      </td>
                      <td className={TD_CLASS}>普段どおりページを開くだけ</td>
                    </tr>
                    <tr>
                      <th scope="row" className={TH_CLASS}>
                        反射型（reflected）
                      </th>
                      <td className={TD_CLASS}>
                        URLのクエリ。応答にそのまま映り、保存はされない
                      </td>
                      <td className={TD_CLASS}>攻撃者が用意したURLを開く</td>
                    </tr>
                    <tr>
                      <th scope="row" className={TH_CLASS}>
                        DOM型（DOM-based）
                      </th>
                      <td className={TD_CLASS}>
                        ブラウザの中だけ。JavaScriptが <Code>innerHTML</Code>{" "}
                        などに書き込む
                      </td>
                      <td className={TD_CLASS}>
                        URLを開く。サーバーの応答には現れないことがある
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>
                この演習では、サーバーの中を観察できる保存型と反射型を扱います。DOM型は原因の場所がブラウザ側のコードになるだけで、直し方の考え方（文字として書き込む）は同じです。
              </p>
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="XSSの5W1H"
                row={{
                  who: "入力を投稿できる人、または細工したURLを相手に開かせられる人",
                  what: "被害者のブラウザで、そのサイトのオリジンとしてスクリプトが動く。画面の書き換え、表示中の情報の読み取り、操作の代行",
                  when: "被害者が、入力を含むページを表示したとき",
                  where:
                    "被害者のブラウザ。原因は、入力をHTMLに組み込むサーバーやフロントエンドのコード",
                  why: "入力がHTMLの構造（タグ・属性）として解釈される位置に、符号化されずに入るから",
                  how: "出力先の文脈に合った符号化を、出力の直前に必ず行う。HTMLを組み立てるならテンプレートやフレームワークの自動エスケープを使い、多層防御としてCSPを付ける",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              演習の入力はすべて <Code>alert(1)</Code>{" "}
              のような無害な目印で、模擬ブラウザはスクリプトを実行しません。実行される位置に入った要素は、赤い枠と注記で示します。
            </InfoBox>
          </div>

          <section aria-labelledby="lab-stored">
            <h2
              id="lab-stored"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習1: レビュー欄にスクリプトを仕込む（保存型）
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                入力例を上から順に送り、被害者の行動「被害者が商品ページを開く」で、被害者のブラウザに何が届くかを見ます。
                投稿したときの「サーバーの中」では、SQLはプレースホルダで値として渡されていて、データベースの段階では無害なことも確かめてください。危険になるのは表示するときです。
              </p>
            </div>
            <SecurityLab scenario={xssStored} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="入力時ではなく、出力の直前で符号化する">
              <p>
                投稿を受け取った時点で <Code>{"<"}</Code> を{" "}
                <Code>&amp;lt;</Code>{" "}
                に置き換えて保存する方法は、一見すると手軽です。ただし保存したデータはHTML以外（メール、CSV、APIのJSON）にも使われ、そのたびに文字化けや二重の符号化が起きます。
                演習のテストには、
                <Code>{"<"}</Code> や <Code>&amp;</Code>{" "}
                を含む普通のレビューが元の文字のまま表示されることを確かめるものがあり、入力時の置き換えはここで落ちます。
              </p>
              <p>
                データは元の形で保存し、HTMLに出す直前に、HTMLの規則で符号化します。どの規則で符号化するかは、値を入れる位置で決まります。
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border rounded-lg">
                  <caption className="sr-only">
                    出力先の文脈ごとの符号化
                  </caption>
                  <thead>
                    <tr className="bg-muted">
                      <th scope="col" className={TH_CLASS}>
                        出力先
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        例
                      </th>
                      <th scope="col" className={TH_CLASS}>
                        すること
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {CONTEXTS.map((row) => (
                      <tr key={row.context}>
                        <th scope="row" className={TH_CLASS}>
                          {row.context}
                        </th>
                        <td className={TD_CLASS}>
                          <Code>{row.example}</Code>
                        </td>
                        <td className={TD_CLASS}>{row.encode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          </div>

          <section aria-labelledby="lab-reflected">
            <h2
              id="lab-reflected"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習2: 検索結果の画面に反射させる（反射型）
            </h2>
            <div className="max-w-4xl mb-4 space-y-2 text-muted-foreground leading-relaxed">
              <p>
                検索語は見出し（HTMLの本文）と入力欄の <Code>value</Code>
                （属性値）の2か所に入ります。属性値の中では、
                <Code>{"<"}</Code> と <Code>{">"}</Code> を使わなくても{" "}
                <Code>"</Code>{" "}
                で値を閉じれば、新しい属性を足せます。片方だけを直すと、もう片方が残ります。
              </p>
              <p>
                正規の検索語 <Code>"万年筆"</Code>{" "}
                （引用符付き）で、脆弱なコードでは入力欄が空になることにも注目してください。同じ欠陥が、正規の利用も壊しています。
              </p>
            </div>
            <SecurityLab scenario={xssReflected} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="フレームワークを使っている場合">
              <p>
                ReactやVueのテンプレートは、
                <Code>{"{value}"}</Code>{" "}
                のように埋め込んだ値を自動で符号化します。普段の書き方では、この演習の欠陥は起きません。
                残るのは、HTMLをそのまま入れる機能を使ったときです。
              </p>
              <ExampleCode
                code={`// 入力がHTMLとして解釈される。信頼できない値を入れない
<div dangerouslySetInnerHTML={{ __html: review.body }} />

// 文字として表示する
<p>{review.body}</p>`}
                language="tsx"
                title="Reactで符号化が外れる場所"
              />
              <p>
                <Code>href</Code>{" "}
                に利用者のURLを入れる場合、属性値の文字列はJSXが符号化します。
                <Code>javascript:</Code> で始まるURLはReact
                DOMが実行されない値に置き換えますが、これは符号化とは別の仕組みで、対象も{" "}
                <Code>javascript:</Code>{" "}
                だけです。許可するスキームをhttpsなどに限る検証は、アプリ側で行います。
                サーバー側で組み立てたHTML文字列や、Markdownを変換したHTMLは、符号化が自動では入らない場所です。
                利用者のHTMLを表示する必要があるときは、許可したタグだけを残すサニタイザーを通します。ブラウザ標準の{" "}
                <Code>setHTML()</Code>
                （HTML Sanitizer API）も、対応するブラウザが増えています。
              </p>
            </Section>

            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      出力の直前に、文脈に合った符号化をする。
                    </strong>
                    1か所でも漏れれば成立します。テンプレートの自動エスケープに任せ、手で文字列をつなぐ箇所を減らします。
                  </>,
                  <>
                    <strong className="text-foreground">
                      拒否リストで取り除かない。
                    </strong>
                    <Code>{"<script>"}</Code>{" "}
                    を消しても、イベントの属性、大文字小文字の混在、別のタグで回避されます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      ブラウザ側では文字として書き込む。
                    </strong>
                    <Code>innerHTML</Code> ではなく <Code>textContent</Code>{" "}
                    を使います。
                  </>,
                  <>
                    <strong className="text-foreground">
                      多層防御としてCSPを付ける。
                    </strong>
                    <Code>script-src 'self'</Code>{" "}
                    のように許可するスクリプトの出どころを限ると、インラインのスクリプトとイベントの属性が動かなくなります。符号化の代わりではなく、漏れたときの被害を小さくするものです。
                  </>,
                  <>
                    <strong className="text-foreground">
                      セッションのCookieにHttpOnlyを付ける。
                    </strong>
                    スクリプトからCookieを読めなくします。ただしXSSが成立すれば、スクリプトはCookieを使って操作を送れるため、これも被害を減らす対策です。
                  </>,
                ]}
              />
              <InfoBox type="info" title="X-XSS-Protectionは使わない">
                古いブラウザにあったXSSフィルターを有効にするヘッダーです。現在の主要ブラウザはフィルター自体を廃止しており、OWASPのヘッダーのチートシートは無効化（
                <Code>0</Code>）を勧めています。代わりにCSPを使います。
              </InfoBox>
            </Section>

            <Quiz
              question="利用者のプロフィールに、自分のWebサイトのURLを登録できる。表示するとき <a href=URL> にエスケープした値を入れている。残る問題はどれか"
              options={[
                { label: "問題はない。エスケープしているので安全" },
                {
                  label:
                    "javascript: で始まるURLが登録されると、リンクを押したときにスクリプトが動く",
                  correct: true,
                },
                { label: "URLが長すぎるとサーバーが止まる" },
                { label: "httpsのURLが表示されない" },
              ]}
              explanation="HTMLのエスケープは、値がタグや属性を壊すことを防ぎます。しかしhrefの値としてjavascript:alert(1) は正しい文字列で、符号化しても意味は変わりません。URLの属性では、スキームがhttpsなど許可したものであることを確かめます。"
            />

            <PageSources path="/security/injection/xss" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
