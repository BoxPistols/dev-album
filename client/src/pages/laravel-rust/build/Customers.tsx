import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import StepBadge from "@/components/StepBadge";
import ReferenceLinks from "@/components/ReferenceLinks";
import VerifiedBox from "@/components/VerifiedBox";

const code = "bg-muted px-1 py-0.5 rounded text-xs";

const features = [
  "一覧（新しい順、10件ずつのページ送り）",
  "キーワード（会社名・担当者名・メール）と状態での絞り込み",
  "登録・編集・削除。終わったら一覧に戻り、結果を通知で出す",
  "入力チェック（必須・文字数・メールの形式・メールの重複・状態の値）と日本語のエラー文",
];

const tests = [
  { name: "the_list_shows_customers_page_by_page", what: "12件あるとき、1ページに10件、合計12件と返す" },
  { name: "the_list_filters_by_keyword_and_status", what: "キーワードと状態の両方で絞り込める" },
  { name: "a_customer_can_be_registered", what: "登録でき、メールは小文字、空の電話番号はNULLで保存される" },
  { name: "registering_rejects_missing_and_duplicate_values", what: "空の会社名・登録済みのメール・知らない状態を拒み、日本語の文を返す" },
  { name: "a_customer_can_be_updated_keeping_its_own_email", what: "自分のメールのままなら、重複とみなさず更新できる" },
  { name: "a_customer_can_be_deleted", what: "削除できる" },
  { name: "an_unknown_customer_returns_not_found", what: "存在しない顧客の編集画面は404" },
];

export default function Customers() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          顧客管理のCRUD
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          顧客のテーブルを作り、一覧・絞り込み・ページ送り・登録・編集・削除を足します。入力チェックはサーバー側で行い、エラー文は日本語で返します。
        </p>

        <VerifiedBox
          verifiedAt="2026-12-29"
          verifiedVersion="laravel-rust 0.7.0 / Rust 1.101.0 / Node.js 24.22.3（laravel newなどのCLIの操作は2026-12-08に、laravel-rust 0.2.0・Laravel CLI 0.5.1・macOS 27.2で確認）"
          platform="Linux (x86_64)"
          officialDocs="https://laravel.com/rust/docs/models"
        />

        <WhyNowBox tags={["#[model]", "resource!", "#[laravel::input]", "paginate"]}>
          <p>
            業務アプリの画面の多くは、一覧と登録・編集の組み合わせです。最初の1つを、マイグレーションからテストまで通して作っておくと、step-04以降で商談などの別のデータを足すときに同じ形をなぞれます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              作るもの
            </h2>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground mb-6">
              {features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <figure className="border border-border rounded-xl overflow-hidden bg-card">
              <img
                src="/images/laravel-rust/step-02-01-list.png"
                alt="顧客一覧の画面。キーワードの入力欄と状態の選択、絞り込むボタン、顧客を登録するボタンが上に並び、その下に会社名・担当者名・メールアドレス・状態の表と、前へ・1〜4・次への移動ボタンがある。「31件中11〜20件目」と出ている"
                width={1280}
                height={900}
                loading="lazy"
                className="w-full h-auto"
              />
              <figcaption className="p-3 text-sm text-muted-foreground border-t border-border">
                顧客一覧の2ページ目。名前とメールアドレスはファクトリーが作った架空のもの
              </figcaption>
            </figure>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              STEP 2のアプリを複製して始めます。リポジトリでは
              <code className={code}>tutorials/laravel-rust/step-02-customers</code>
              にあります。
            </p>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              テーブルを作る
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              マイグレーションもRustの関数で書きます。状態は3つの値だけを取る列にし、絞り込みに使うのでインデックスを付けます。
            </p>
            <CodeBlock
              code={`use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("customers", |table| {
            table.id();
            table.string("company_name");
            table.string("contact_name");
            table.string("email").unique();
            table.string("phone").length(20).nullable();
            table
                .enumeration("status", ["prospect", "active", "inactive"])
                .default("prospect")
                .index();
            table.text("note").nullable();
            table.timestamps();
        })
        .await
}`}
              language="rust"
              title="database/migrations/2026_12_07_000000_create_customers_table.rs"
            />
            <CodeBlock code={`laravel migrate`} language="bash" title="テーブルを作る" />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              モデルとファクトリー
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              モデルは
              <code className={code}>#[model]</code>
              を付けた構造体です。空になり得る列は
              <code className={code}>Option&lt;String&gt;</code>
              にします。状態は文字列ではなく列挙型にしたので、決めた3つ以外の値はコードの上で扱えません。ファクトリーはテストと初期データで使う架空のデータを作ります。プロジェクトの決まりで、モデルとファクトリーは同じファイルに置きます。
            </p>
            <CodeBlock
              code={`use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum CustomerStatus {
    Prospect,
    Active,
    Inactive,
}

#[model]
pub struct Customer {
    pub id: u64,
    pub company_name: String,
    pub contact_name: String,
    pub email: String,
    pub phone: Option<String>,
    #[default]
    pub status: CustomerStatus,
    pub note: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[factory(Customer)]
pub struct CustomerFactory;

impl CustomerFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Customer> {
        let status = *fake.pick(&[
            CustomerStatus::Prospect,
            CustomerStatus::Active,
            CustomerStatus::Inactive,
        ]);

        create!(Customer {
            company_name: fake.company(),
            contact_name: fake.name(),
            email: fake.unique().email(),
            phone: fake.phone_number(),
            status,
        })
    }
}`}
              language="rust"
              title="src/models/customer.rs"
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              ルートを登録する
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              <code className={code}>resource!(customers)</code>
              は、
              <code className={code}>customers</code>
              モジュールにある
              <code className={code}>index</code>
              ・
              <code className={code}>create</code>
              ・
              <code className={code}>store</code>
              などの関数を、決まったURLに結び付けます。業務アプリなので、
              <code className={code}>/</code>
              は顧客一覧へ転送します。
            </p>
            <CodeBlock
              code={`use laravel::prelude::*;
use laravel::routing::resource;

use crate::http::handlers::customers;

pub fn routes(route: &mut Router) {
    // 業務システムなので、開いてすぐ顧客の一覧を出す
    route.redirect("/", "/customers");
    resource!(customers);

    route.fallback(async || laravel::abort(404));
}`}
              language="rust"
              title="src/routes/web.rs"
            />
            <CodeBlock
              code={`$ laravel route:list
Method         URI                         Handler
ANY            /                           redirect 302 Found → /customers
GET|HEAD       /customers                  customers::index
GET|HEAD       /customers/create           customers::create
POST           /customers                  customers::store
GET|HEAD       /customers/{customer}/edit  customers::edit
PUT|PATCH      /customers/{customer}       customers::update
DELETE         /customers/{customer}       customers::destroy
（api・broadcasting・workflow・fallbackの行は省略）`}
              language="bash"
              title="登録されたルート（実際の出力）"
            />
            <InfoBox type="info" title="書いていない関数のルートはできない">
              <p>
                このアプリは詳細画面を作らず、
                <code className={code}>show</code>
                関数を書いていません。上の出力のとおり、
                <code className={code}>GET /customers/{"{customer}"}</code>
                は登録されていません。
              </p>
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              一覧と絞り込み
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              クエリ文字列は
              <code className={code}>#[laravel::query]</code>
              を付けた構造体で受けます。
              <code className={code}>filter</code>
              に
              <code className={code}>None</code>
              を渡すと、その条件は付きません。そのため、入力された条件だけを
              <code className={code}>if</code>
              を書かずにつなげられます。
              <code className={code}>appends(&amp;filters)</code>
              は、ページ送りのリンクに絞り込みの条件を引き継ぎます。
            </p>
            <CodeBlock
              code={`const PER_PAGE: u64 = 10;

#[laravel::query]
#[derive(Serialize)]
pub struct CustomerFilters {
    #[validate(max_length(100))]
    q: Option<String>,
    status: Option<CustomerStatus>,
}

pub async fn index(Query(filters): Query<CustomerFilters>) -> laravel::Result<Page> {
    let customers = Customer::query()
        .filter(filters.q.as_ref().map(|term| {
            Customer::company_name.contains(term)
                | Customer::contact_name.contains(term)
                | Customer::email.contains(term)
        }))
        .filter(filters.status.map(|status| Customer::status.eq(status)))
        .order_by(Customer::id.desc())
        .paginate(PER_PAGE)
        .await?
        .appends(&filters);

    Ok(inertia::render("Customers/Index", props! { customers, filters }))
}`}
              language="rust"
              title="src/http/handlers/customers.rs（一覧）"
            />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              <code className={code}>Customer::company_name</code>
              のような列は、モデルから作られた値です。列の名前を打ち間違えると、SQLを実行する前にコンパイルが止まります。
            </p>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              入力チェック
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              登録の入力は
              <code className={code}>#[laravel::input(fills = Customer)]</code>
              を付けた構造体で受けます。モデルに書き込めるのは、この構造体にある列だけです。
              <code className={code}>id</code>
              や
              <code className={code}>created_at</code>
              を送られても書き込まれません。ハンドラの引数を
              <code className={code}>Valid&lt;NewCustomer&gt;</code>
              にすると、チェックを通った入力のときだけ本体が動きます。
            </p>
            <CodeBlock
              code={`#[laravel::input(fills = Customer)]
#[validate(anyone)]
pub struct NewCustomer {
    #[validate(
        required.message("会社名を入力してください。"),
        max_length(255).message("会社名は:max文字以内で入力してください。")
    )]
    pub company_name: String,
    // contact_nameはcompany_nameと同じ形なので省略
    #[transform(lowercase)]
    #[validate(
        required.message("メールアドレスを入力してください。"),
        email.message("メールアドレスの形式で入力してください。"),
        unique(Customer::email).message("このメールアドレスはすでに登録されています。")
    )]
    pub email: String,
    #[validate(max_length(20).message("電話番号は:max文字以内で入力してください。"))]
    pub phone: Option<String>,
    #[validate(invalid = "状態を選んでください。")]
    pub status: CustomerStatus,
    #[validate(max_length(2000).message("メモは:max文字以内で入力してください。"))]
    pub note: Option<String>,
}

pub async fn store(Valid(input): Valid<NewCustomer>) -> laravel::Result<Redirect> {
    create!(Customer { ..input }).await?;

    inertia::flash("toast", "顧客を登録しました。")?;

    Ok(redirect!(index))
}`}
              language="rust"
              title="src/http/handlers/customers.rs（登録）"
            />

            <InfoBox type="info" title="エラー文を日本語にする方法">
              <p>
                組み込みのエラー文は英語です。
                <code className={code}>laravel lang:publish ja</code>
                で翻訳ファイル
                <code className={code}>lang/ja.json</code>
                を作って訳を書き、
                <code className={code}>.env</code>
                の
                <code className={code}>APP_LOCALE</code>
                を
                <code className={code}>ja</code>
                にすると、アプリ全体の文をまとめて日本語にできます。このページでは欄ごとに文を決めたいので、ルールに
                <code className={code}>.message()</code>
                を付けて直接書きました。
                <code className={code}>:max</code>
                はルールの値に置き換わります。
              </p>
            </InfoBox>

            <figure className="mt-6 border border-border rounded-xl overflow-hidden bg-card">
              <img
                src="/images/laravel-rust/step-02-04-create-errors.png"
                alt="顧客の登録画面。会社名・担当者名・メールアドレスの欄が赤い枠で囲まれ、それぞれの下に「会社名を入力してください。」などのエラー文が出ている"
                width={1280}
                height={900}
                loading="lazy"
                className="w-full h-auto"
              />
              <figcaption className="p-3 text-sm text-muted-foreground border-t border-border">
                何も入力せずに登録したときの表示。フォームに
                <code className={code}>noValidate</code>
                を付け、ブラウザの入力チェックではなくサーバーの応答を出している
              </figcaption>
            </figure>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-4">
              登録と編集で入力の型を分ける
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              メールの重複チェックは、編集のときだけ自分自身を除く必要があります。そのため編集用に
              <code className={code}>EditCustomer</code>
              を別に作り、
              <code className={code}>unique</code>
              にURLの
              <code className={code}>{"{customer}"}</code>
              を除く指定を足しました。そのほかの項目は
              <code className={code}>NewCustomer</code>
              と同じです。
            </p>
            <CodeBlock
              code={`#[transform(lowercase)]
#[validate(
    required.message("メールアドレスを入力してください。"),
    email.message("メールアドレスの形式で入力してください。"),
    unique(Customer::email, ignore = route("customer"))
        .message("このメールアドレスはすでに登録されています。")
)]
pub email: String,`}
              language="rust"
              title="EditCustomerのemail"
            />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              編集と削除のハンドラは、引数を
              <code className={code}>customer: Customer</code>
              にするだけで、URLのIDから顧客を読み込みます。見つからなければ404を返します。
            </p>
            <CodeBlock
              code={`pub async fn update(mut customer: Customer, Valid(input): Valid<EditCustomer>) -> laravel::Result<Redirect> {
    update!(customer { ..input }).await?;

    inertia::flash("toast", "顧客の情報を更新しました。")?;

    Ok(redirect!(index))
}

pub async fn destroy(customer: Customer) -> laravel::Result<Redirect> {
    customer.delete().await?;

    inertia::flash("toast", "顧客を削除しました。")?;

    Ok(redirect!(index))
}`}
              language="rust"
              title="src/http/handlers/customers.rs（更新と削除）"
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              画面
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              ハンドラの
              <code className={code}>inertia::render("Customers/Index", ...)</code>
              は、
              <code className={code}>resources/js/pages/Customers/Index.tsx</code>
              を描画し、
              <code className={code}>props!</code>
              に入れた値をReactのpropsとして渡します。propsの型はTypeScript側で書きます。状態の値はRustの列挙型と同じ3つにそろえます。
            </p>
            <CodeBlock
              code={`export type CustomerStatus = 'prospect' | 'active' | 'inactive';

export const STATUS_LABELS: Record<CustomerStatus, string> = {
    prospect: '見込み',
    active: '取引中',
    inactive: '休止',
};`}
              language="typescript"
              title="resources/js/customers.ts（一部）"
            />
            <InfoBox type="warning" title="RustとTypeScriptの型は自動ではそろわない">
              <p>
                このstepでは、Rustの
                <code className={code}>CustomerStatus</code>
                とTypeScriptの
                <code className={code}>CustomerStatus</code>
                を手で書いています。片方に値を足しても、もう片方はコンパイルで止まりません。値を足すときは両方を直します。
              </p>
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              テスト
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              <code className={code}>tests/customers.rs</code>
              に7件のテストを置きました。ファクトリーでデータを作り、HTTPのリクエストを送って、応答とデータベースの中身を確かめます。
            </p>
            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border border-border">
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className="text-left p-3 font-semibold text-foreground">テスト</th>
                    <th scope="col" className="text-left p-3 font-semibold text-foreground">確かめること</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((t) => (
                    <tr key={t.name} className="border-t border-border">
                      <th scope="row" className="p-3 text-left font-mono text-xs font-normal text-foreground">
                        {t.name}
                      </th>
                      <td className="p-3 text-muted-foreground">{t.what}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <CodeBlock
              code={`#[laravel::test]
async fn registering_rejects_missing_and_duplicate_values(app: Application) -> laravel::Result<()> {
    create!(Customer::factory() { email: "taken@example.com" }).await?;

    app.post("/customers")
        .form([
            ("company_name", ""),
            ("contact_name", "Taro Example"),
            ("email", "taken@example.com"),
            ("status", "unknown"),
        ])
        .await
        .assert_invalid(&["company_name", "email", "status"])
        .assert_valid(&["contact_name"])
        .assert_invalid_messages(&[
            ("company_name", "会社名を入力してください。"),
            ("email", "このメールアドレスはすでに登録されています。"),
        ]);

    app.assert_database_count("customers", 1).await;

    Ok(())
}`}
              language="rust"
              title="tests/customers.rs（入力チェックのテスト）"
            />
            <CodeBlock
              code={`$ cargo test
test a_customer_can_be_deleted ... ok
test a_customer_can_be_updated_keeping_its_own_email ... ok
test a_customer_can_be_registered ... ok
test the_list_filters_by_keyword_and_status ... ok
test the_list_shows_customers_page_by_page ... ok
test an_unknown_customer_returns_not_found ... ok
test registering_rejects_missing_and_duplicate_values ... ok
test result: ok. 7 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out`}
              language="bash"
              title="実行結果（顧客のテストの部分）"
            />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              テストの実行順は毎回同じとは限りません。上の順は一度実行したときのものです。
            </p>
          </section>

          <section>
            <div className="bg-muted border border-border rounded-xl p-6">
              <h2 className="text-lg font-bold text-foreground mb-3">
                このページのまとめ
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                <li><strong>resource!</strong>は、書いたハンドラの関数だけをルートにする</li>
                <li>入力は<strong>#[laravel::input(fills = ...)]</strong>の構造体で受け、書き込める列をそこで限る</li>
                <li>エラー文は<strong>.message()</strong>で書く。重複チェックの対象が違う登録と編集は型を分ける</li>
                <li>列と状態は型で扱うので、名前の打ち間違いと想定外の状態の値はコンパイルで止まる。RustとTypeScriptの間は手でそろえる</li>
              </ul>
            </div>
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "Models",
                  url: "https://laravel.com/rust/docs/models",
                  description: "モデルとクエリ",
                },
                {
                  title: "Validation",
                  url: "https://laravel.com/rust/docs/validation",
                  description: "入力の構造体とルール",
                },
                {
                  title: "Pagination",
                  url: "https://laravel.com/rust/docs/pagination",
                  description: "paginateとappends",
                },
                {
                  title: "Inertia",
                  url: "https://laravel.com/rust/docs/inertia",
                  description: "Reactのページへのpropsの渡し方",
                },
              ]}
            />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
