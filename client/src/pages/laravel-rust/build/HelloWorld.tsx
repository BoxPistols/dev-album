import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import StepBadge from "@/components/StepBadge";
import ReferenceLinks from "@/components/ReferenceLinks";
import VerifiedBox from "@/components/VerifiedBox";

const code = "bg-muted px-1 py-0.5 rounded text-xs";

const layout = [
  { path: "src/app.rs", role: "アプリの設定。マイグレーション・認証・ルート・ミドルウェアをまとめる" },
  { path: "src/routes/web.rs", role: "画面のルート。api.rsとchannels.rsも同じ場所にある" },
  { path: "src/http/handlers/", role: "リクエストを受けるハンドラ。リソースごとに1ファイル" },
  { path: "src/models/", role: "モデルと、テスト用のデータを作るファクトリー" },
  { path: "database/migrations/", role: "テーブルを作るマイグレーション（Rustで書く）" },
  { path: "resources/js/pages/", role: "Inertiaで描画するReactのページ" },
  { path: "tests/", role: "#[laravel::test]を付けたテスト" },
];

export default function HelloWorld() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          Hello World
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          Laravel CLIでアプリを作り、データベースをSQLiteに切り替えて起動します。最後に文字列を返すルートを1本足し、テストで確かめます。
        </p>

        <VerifiedBox
          verifiedAt="2026-12-29"
          verifiedVersion="laravel-rust 0.7.0 / Rust 1.101.0 / Node.js 24.22.3（laravel newなどのCLIの操作は2026-12-08に、laravel-rust 0.2.0・Laravel CLI 0.5.1・macOS 27.2で確認）"
          platform="Linux (x86_64)"
          officialDocs="https://laravel.com/rust/docs/installation"
        />

        <WhyNowBox tags={["laravel new", "SQLite", "laravel dev"]}>
          <p>
            新しく作ったアプリは、PostgreSQLにつなぐ設定になっています。PostgreSQLを入れていない環境では、ここでSQLiteに切り替えておくと、データベースのサーバーを用意せずに以降のstepを進められます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              必要なもの
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              Rust 1.99以降、Node.js、Gitを入れておきます。Rustは公式のインストーラーrustupで入れ、すでに入っている場合は
              <code className={code}>rustup update</code>
              で最新の安定バージョンにします。
            </p>
            <CodeBlock
              code={`rustc --version
# rustc 1.101.0 (4fe83d837 2026-12-22)  ← このページで使ったバージョン
node --version
# v24.22.3`}
              language="bash"
              title="バージョンを確かめる"
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              Laravel CLIを入れる
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              アプリを作るのも、アプリのコマンドを動かすのも、
              <code className={code}>laravel</code>
              コマンドです。macOSとLinuxでは次のコマンドで入ります。
            </p>
            <CodeBlock
              code={`curl -fsSL https://laravel.com/install.sh | sh

# 新しいターミナルを開いてから確かめる
laravel --version`}
              language="bash"
              title="インストール"
            />
            <CodeBlock
              code={`Laravel CLI 0.5.1`}
              language="bash"
              title="これが出れば成功"
            />

            <InfoBox type="warning" title="シェルの設定ファイルが書き換わる">
              <p>
                インストーラーは
                <code className={code}>~/.laravel/bin</code>
                に
                <code className={code}>laravel</code>
                を置き、そのディレクトリを
                <code className={code}>PATH</code>
                に足す行を
                <code className={code}>~/.zshrc</code>
                などに書き足します。影響はこのマシンのユーザー全体に及びます。事前に
                <code className={code}>cp ~/.zshrc ~/.zshrc.bak</code>
                で控えを取っておくと、元に戻すときは足された行を消すか控えを戻すだけで済みます。
              </p>
            </InfoBox>

            <InfoBox type="info" title="出力の先頭がLaravel CLIでないとき">
              <p>
                Laravel Herdや、Composerで入れた以前のインストーラーも
                <code className={code}>laravel</code>
                という名前のコマンドを持っています。そちらが先に見つかると、別のバージョン表記が出ます。
                <code className={code}>which -a laravel</code>
                で見つかる順を確かめ、
                <code className={code}>~/.laravel/bin</code>
                を足す行を、ほかの行より後ろに移します。
              </p>
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              アプリを作る
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              <code className={code}>laravel new</code>
              を実行し、言語を聞かれたらRustを選びます。質問を省くなら
              <code className={code}>--rust</code>
              を付けます。CLIはアプリを取得し、
              <code className={code}>.env</code>
              を作り、フロントエンドの依存を入れ、一度コンパイルまで済ませます。画面はInertia・React・TypeScript・Tailwindで組まれた状態で始まります。
            </p>
            <CodeBlock
              code={`laravel new example-app --rust
cd example-app`}
              language="bash"
              title="アプリを作る"
            />
            <InfoBox type="info" title=".envはコミットしない">
              <p>
                CLIは暗号化の鍵を作り、
                <code className={code}>.env</code>
                の
                <code className={code}>APP_KEY</code>
                に書きます。この鍵でCookieとセッションを暗号化するので、
                <code className={code}>.env</code>
                はリポジトリに入れません。新しいアプリの
                <code className={code}>.gitignore</code>
                には最初から入っています。
              </p>
            </InfoBox>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-4">
              ディレクトリの構成
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              PHPのLaravelとほぼ同じ名前の場所に、Rustのファイルが置かれます。プロジェクトの名前に関係なく、ライブラリの名前は
              <code className={code}>app</code>
              に決まっていて、テストからは
              <code className={code}>use app::models::...</code>
              のように参照します。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className="text-left p-3 font-semibold text-foreground">場所</th>
                    <th scope="col" className="text-left p-3 font-semibold text-foreground">置くもの</th>
                  </tr>
                </thead>
                <tbody>
                  {layout.map((row) => (
                    <tr key={row.path} className="border-t border-border">
                      <th scope="row" className="p-3 text-left font-mono text-xs font-normal text-foreground whitespace-nowrap">
                        {row.path}
                      </th>
                      <td className="p-3 text-muted-foreground">{row.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              データベースをSQLiteにする
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              設定は2か所です。
              <code className={code}>Cargo.toml</code>
              で、
              <code className={code}>laravel-rust</code>
              の機能を
              <code className={code}>database-postgres</code>
              から
              <code className={code}>database-sqlite</code>
              に替えます。もう1か所は
              <code className={code}>.env</code>
              の接続先です。
              <code className={code}>version</code>
              の数字は、アプリを作ったときに入っていた値のままにします。
            </p>
            <CodeBlock
              code={`[dependencies]
laravel-rust = { version = "0.7", features = ["database-sqlite", "redis", "sqs"] }`}
              language="toml"
              title="Cargo.toml"
            />
            <CodeBlock
              code={`DB_CONNECTION=sqlite
DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc`}
              language="bash"
              title=".env"
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              <code className={code}>?mode=rwc</code>
              を付けると、最初に接続したときにSQLiteのファイルが作られます。続けてマイグレーションを実行し、ユーザー・セッション・キューのテーブルを作ります。
            </p>
            <CodeBlock code={`laravel migrate`} language="bash" title="テーブルを作る" />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              laravel-rust 0.2のころのstepで作ったデータベースが残っている場合は、
              <code className={code}>storage/app/database.sqlite</code>
              を消してから実行します。セッションのテーブルを作るファイルが分かれたため、同じテーブルをもう一度作ろうとして止まるからです。消すと、登録したデータも無くなります。
            </p>

            <InfoBox type="error" title="つまずき：Cargo.tomlだけ替えて500になった">
              <p>
                このチュートリアルを作ったときは、
                <code className={code}>Cargo.toml</code>
                の機能だけをSQLiteに替え、
                <code className={code}>.env</code>
                の
                <code className={code}>DB_CONNECTION</code>
                が
                <code className={code}>postgres</code>
                のまま残っていました。アプリは起動しましたが、ページを開くと500が返りました。
                <code className={code}>.env</code>
                の2行を上のとおりに直すと解消しました。
                <code className={code}>.env</code>
                の値は実行するときに読まれるので、食い違っていてもコンパイルの段階では止まりません。
              </p>
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              起動する
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              <code className={code}>laravel dev</code>
              は、アプリ・キューのワーカー・Vite Plusを一度に起動します。起動したら
              <code className={code}>http://127.0.0.1:8000</code>
              を開くと、歓迎のページが出ます。Rustのコードや
              <code className={code}>.env</code>
              を変えると、アプリが作り直されて再起動し、ブラウザも読み込み直されます。
            </p>
            <CodeBlock code={`laravel dev`} language="bash" title="開発用に起動する" />
            <InfoBox type="info" title="最初の起動は時間がかかる">
              <p>
                Rustのアプリは、起動の前に依存も含めてコンパイルします。2回目からは変わったところだけをコンパイルするので短くなります。かかる時間はマシンによって変わります。
              </p>
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              ルートを1本足す
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              画面のルートは
              <code className={code}>src/routes/web.rs</code>
              にあります。
              <code className={code}>/hello</code>
              を開くと文字列を返すルートを足します。ハンドラは非同期のクロージャで書けて、
              <code className={code}>&amp;str</code>
              を返すとそのまま本文になります。
            </p>
            <CodeBlock
              code={`use laravel::prelude::*;

use crate::http::handlers::welcome;

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/hello", async || "Hello, World!");

    route.fallback(async || laravel::abort(404));
}`}
              language="rust"
              title="src/routes/web.rs"
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              登録されたルートは
              <code className={code}>laravel route:list</code>
              で一覧にできます。CLIはアプリをコンパイルしてからコマンドを実行し、コンパイルに失敗したときだけその出力を見せます。
            </p>
            <CodeBlock
              code={`laravel route:list`}
              language="bash"
              title="ルートを一覧にする"
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              テストを動かす
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              テストは
              <code className={code}>tests/</code>
              に置き、
              <code className={code}>#[laravel::test]</code>
              を付けます。引数の
              <code className={code}>app</code>
              にリクエストを送り、応答を確かめます。最初から入っているのは、トップページが開けることを確かめる1件です。
            </p>
            <CodeBlock
              code={`use laravel::testing::prelude::*;

#[laravel::test]
async fn the_welcome_page_renders(app: Application) {
    app.get("/").await.assert_ok();
}`}
              language="rust"
              title="tests/welcome.rs"
            />
            <CodeBlock code={`cargo test`} language="bash" title="テストを実行する" />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              フロントエンドの整形・lint・型は
              <code className={code}>npm run check</code>
              でまとめて確かめます。
            </p>
          </section>

          <section>
            <div className="bg-muted border border-border rounded-xl p-6">
              <h2 className="text-lg font-bold text-foreground mb-3">
                このページのまとめ
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                <li>アプリは<strong>laravel new</strong>で作り、<strong>laravel dev</strong>で起動する</li>
                <li>SQLiteにするには、<strong>Cargo.toml</strong>の機能と<strong>.env</strong>の接続先の両方を替える</li>
                <li>ルートは<strong>src/routes/web.rs</strong>、テストは<strong>tests/</strong>に書き、<strong>cargo test</strong>で動かす</li>
              </ul>
            </div>
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "Installation",
                  url: "https://laravel.com/rust/docs/installation",
                  description: "公式のインストール手順。データベースの切り替えも載っている",
                },
                {
                  title: "Routing",
                  url: "https://laravel.com/rust/docs/routing",
                  description: "ルートの書き方とroute:list",
                },
                {
                  title: "rustup",
                  url: "https://rustup.rs",
                  description: "Rustの公式インストーラー",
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
