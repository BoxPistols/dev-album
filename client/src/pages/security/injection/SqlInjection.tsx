import { Ban, Database, DoorOpen, Server, UserX } from "lucide-react";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import Quiz from "@/components/Quiz";
import PageSources from "@/components/PageSources";
import SecurityLab from "@/features/security/ui/SecurityLab";
import { sqlLogin, sqlUnion } from "@/features/security/labs/sqlInjection";
import {
  AttackFlow,
  Code,
  DefenseList,
  ExampleCode,
  FiveW1H,
  PageHeader,
  Section,
} from "@/features/security/ui/PageParts";

export default function SqlInjection() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-4xl">
          <PageHeader
            step={6}
            title="SQLインジェクション"
            lead={
              <p>
                利用者の入力をSQL文に文字列としてつなぐと、入力の中の記号がSQLの構文として読まれます。
                このページでは模擬の通販サイトでログインの突破とデータの引き出しが成立する様子をサーバーの中から観察し、
                コードを直してテストで止まったことを確かめます。
              </p>
            }
          />

          <WhyNowBox tags={["A05:2025 Injection", "CWE-89", "プレースホルダ"]}>
            <p>
              OWASP Top
              10:2025では、SQLインジェクションはXSSやOSコマンドインジェクションと同じA05
              Injectionに入っています。どれも「データとして渡したつもりの値が、別の解釈器（データベース・ブラウザ・シェル）で命令として読まれる」という同じ形をしています。
              最初にSQLで形をつかむと、次の2ページはその応用として読めます。
            </p>
          </WhyNowBox>
        </div>

        <div className="space-y-12 mt-8">
          <div className="max-w-4xl space-y-12">
            <Section title="何が起きるのか">
              <AttackFlow
                caption="ログインのSQLインジェクションの流れ"
                vulnerable={[
                  {
                    icon: UserX,
                    actor: "攻撃者",
                    text: (
                      <>
                        会員名に <Code>admin' -- </Code> を入れて送る
                      </>
                    ),
                  },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "入力をSQL文の文字列につなぐ",
                    mark: "danger",
                  },
                  {
                    icon: Database,
                    actor: "データベース",
                    text: "パスワードの条件が消えたSQL文を実行する",
                  },
                  {
                    icon: DoorOpen,
                    actor: "結果",
                    text: "パスワードなしでadminとしてログインできる",
                  },
                ]}
                fixed={[
                  { icon: UserX, actor: "攻撃者", text: "同じ値を送る" },
                  {
                    icon: Server,
                    actor: "サーバー",
                    text: "SQL文の形を先に決め、値はプレースホルダで渡す",
                    mark: "safe",
                  },
                  {
                    icon: Database,
                    actor: "データベース",
                    text: (
                      <>
                        名前が <Code>admin' -- </Code> の会員を探す
                      </>
                    ),
                  },
                  {
                    icon: Ban,
                    actor: "結果",
                    text: "該当なし。ログインは失敗する",
                  },
                ]}
              />
              <p>
                次のコードは、会員名とパスワードをSQL文の中に直接つないでいます。開発者は
                <Code>name</Code>
                に「alice」のような名前が入ることを想定しています。
              </p>
              <ExampleCode
                code={`const sql = "SELECT id FROM users WHERE name = '" + name
  + "' AND password = '" + password + "'";`}
                language="js"
                title="入力をSQL文につないでいる"
              />
              <p>
                ところが会員名に <Code>admin' -- </Code>{" "}
                を入れると、できあがるSQL文は次のようになります。 入力の{" "}
                <Code>'</Code> が文字列を閉じ、<Code>-- </Code>{" "}
                から後ろがコメントになるため、パスワードの照合が消えます。
              </p>
              <ExampleCode
                code={`SELECT id FROM users WHERE name = 'admin' -- ' AND password = 'x'`}
                language="sql"
                title="データベースが受け取るSQL文"
              />
              <p>
                データベースから見ると、これは正しい構文のSQL文です。データベースは開発者の意図を知らないので、
                「入力のどこまでが値か」を区別できません。区別できるのは、SQL文を組み立てた側だけです。
              </p>
            </Section>

            <Section title="5W1Hで整理する">
              <FiveW1H
                caption="SQLインジェクションの5W1H"
                row={{
                  who: "フォームやURLの値を自由に送れる人。ログインしていなくてもよい",
                  what: "認証の突破、データベースの中身の読み出し・書き換え・削除。設定によってはOSのコマンド実行まで広がる",
                  when: "利用者の入力を含むSQL文を、データベースに渡した瞬間",
                  where:
                    "検索・ログイン・並べ替え・絞り込みなど、入力からSQL文を組み立てる処理すべて",
                  why: "値とSQLの構文が同じ文字列の中で混ざり、入力の記号が構文として解釈されるから",
                  how: "プレースホルダで値を渡し、SQL文の形を先に固定する。列名や並び順のように値として渡せない部分は、決まった候補から選ぶ",
                }}
              />
            </Section>

            <InfoBox type="warning" title="この演習の範囲">
              演習の通信はすべてこのページの中の模擬環境で完結し、実在のサイトには何も送りません。
              ここで観察する入力は、自分が管理する環境か、明示の許可を得た環境以外で試してはいけません（「法律と倫理」のページを参照）。
            </InfoBox>

            <Section title="演習の進め方">
              <p>
                演習の画面の先頭に、手順を4つの段階で示しています。入力例のボタンを押すと教材が用意した値が入り、
                「サーバーの中」のタブでは入力に由来する部分を色と下線で示します。構文として読まれた場合は「入力が構文になった」と表示します。
              </p>
              <p>
                手がかりは1つずつ開けます。最初は開かずに、サーバーの中のSQL文がどう変わるかを見ながら考えてみてください。
              </p>
            </Section>
          </div>

          <section aria-labelledby="lab-login">
            <h2
              id="lab-login"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習1: ログインを突破する
            </h2>
            <SecurityLab scenario={sqlLogin} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="値は止まっても、形は変えられる">
              <p>
                ログインの突破は「条件を変える」攻撃でした。検索の画面では、
                <Code>UNION</Code>
                を使って別の表の行を結果に足す「結果を増やす」攻撃が成立します。
                攻撃者は最初、表の名前も列の名前も知りません。多くのデータベースが持つ
                <Code>information_schema</Code>
                （表と列の一覧）を引くところから始めます。
              </p>
              <p>
                演習2では検索結果の画面に、データベースの構造と会員のパスワードが並ぶまでを観察します。
                この演習のサイトはパスワードを平文で保存しているため、読み出された値がそのまま使えてしまいます。
                保存の仕方は「パスワードの保存」のページで扱います。
              </p>
            </Section>
          </div>

          <section aria-labelledby="lab-union">
            <h2
              id="lab-union"
              className="text-2xl md:text-3xl font-bold text-foreground mb-4 max-w-4xl"
            >
              演習2: 検索から別の表を読み出す
            </h2>
            <SecurityLab scenario={sqlUnion} />
          </section>

          <div className="max-w-4xl space-y-12">
            <Section title="防御の要点">
              <DefenseList
                items={[
                  <>
                    <strong className="text-foreground">
                      プレースホルダで値を渡す。
                    </strong>
                    SQL文の形を先に決め、値は後から別に渡します。値の中に{" "}
                    <Code>'</Code> があっても、値のまま照合されます。
                  </>,
                  <>
                    <strong className="text-foreground">
                      手作業のエスケープに頼らない。
                    </strong>
                    OWASPのチートシートは、手作業のエスケープを「強く推奨しない」と明記しています。漏れが1か所でもあれば成立し、文字コードやデータベースの種類で規則が変わるためです。
                  </>,
                  <>
                    <strong className="text-foreground">
                      値として渡せない部分は候補から選ぶ。
                    </strong>
                    列名や <Code>ASC</Code> / <Code>DESC</Code>{" "}
                    はプレースホルダにできません。入力を候補の一覧と照らし、一覧にある固定の文字列を使います。
                  </>,
                  <>
                    <strong className="text-foreground">
                      エラーの中身を画面に出さない。
                    </strong>
                    SQL文の断片や表の名前は、攻撃者にとって次の一手の手がかりになります。詳細はログに残し、画面には一般的なメッセージだけを出します。
                  </>,
                  <>
                    <strong className="text-foreground">
                      データベースの権限を絞る。
                    </strong>
                    アプリの接続ユーザーに、必要な表への必要な操作だけを許します。破られたときの被害を小さくする多層防御です。
                  </>,
                ]}
              />
              <InfoBox type="info" title="ORMを使えば安全か">
                ORMやクエリビルダは、通常の使い方ではプレースホルダでSQLを組み立てます。ただし多くのORMには生のSQLを書く手段（raw
                query）があり、そこで文字列をつなげば同じ問題が起きます。ORMを使っているかではなく、
                入力がSQL文の構文の位置に入る経路が残っていないかで確かめます。
              </InfoBox>
            </Section>

            <Quiz
              question="並び順を利用者が選べる一覧画面で、ORDER BYの後ろに入力をつないでいた。直し方として最も適切なものはどれか"
              options={[
                { label: "入力をプレースホルダ（?）で渡す" },
                { label: "入力から ' と -- を取り除いてからつなぐ" },
                {
                  label:
                    "許可する列名の一覧を用意し、入力が一覧にあるときだけその固定の文字列を使う",
                  correct: true,
                },
                { label: "入力を大文字に変換してからつなぐ" },
              ]}
              explanation="列名や並び順のキーワードは値ではないため、プレースホルダでは渡せません（値として渡すと、ただの文字列で並べ替えることになります）。取り除く方式は、別の記号や書き方で回避されます。入力をそのまま使わず、決まった候補の中から選ぶ形にします。"
            />

            <PageSources path="/security/injection/sql-injection" />
          </div>
        </div>

        <div className="max-w-4xl">
          <PageNavigation />
        </div>
      </div>
    </div>
  );
}
