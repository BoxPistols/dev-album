import { Link } from "wouter";
import PageSources from "@/components/PageSources";
import StackGuide from "@/features/stack-guide/StackGuide";
import { ArrowRight, Rocket, Database, KeyRound, Keyboard } from "lucide-react";
import { modKey } from "@/lib/keyLabels";

const sectionCards = [
  {
    number: 1,
    title: "Hello World",
    steps: "STEP 2",
    description:
      "Laravel CLIでアプリを作り、データベースをSQLiteに切り替えて、ルートを1本足す。テストの書き方もここで確認する。",
    href: "/laravel-rust/build/hello-world",
    icon: <Rocket className="w-6 h-6" />,
  },
  {
    number: 2,
    title: "顧客管理のCRUD",
    steps: "STEP 3",
    description:
      "マイグレーション・モデル・ファクトリー・リソースのルート・入力チェック・ページ送りで、顧客の一覧・登録・編集・削除を作る。",
    href: "/laravel-rust/build/customers",
    icon: <Database className="w-6 h-6" />,
  },
];

// これから足すstep。仕様書（specs/laravel-rust-tutorial.md）のロードマップと同じ順
const upcoming = [
  "ログインと権限",
  "顧客と商談の関連（1対多）",
  "CSVの取り込みと書き出し、キュー",
  "デプロイ",
  "まとめ",
];

const phpMapping = [
  { php: "composer create-project / laravel new", rust: "laravel new（言語にRustを選ぶ）" },
  { php: "php artisan migrate", rust: "laravel migrate" },
  { php: "php artisan serve + npm run dev", rust: "laravel dev（アプリ・キュー・Viteを同時に起動）" },
  { php: "Eloquentのモデル", rust: "#[model]を付けた構造体" },
  { php: "FormRequest", rust: "#[laravel::input]を付けた構造体" },
  { php: "Route::resource", rust: "resource!(customers)" },
  { php: "PHPUnit / Pest", rust: "cargo test + #[laravel::test]" },
];

export default function Home() {
  // KeyboardNav.tsxが受け付けるキーと同じ組み合わせを書く。修飾キーは閲覧中のOSの表記に合わせる
  const mod = modKey();
  const shortcuts = [
    { keys: [`${mod}+←`, `${mod}+→`], label: "前後のページに移動" },
    { keys: [`${mod}+K`], label: "ページ検索" },
    { keys: [`${mod}+Shift+D`], label: "テーマ切り替え" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <section className="pt-20 pb-16 px-4 md:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="inline-block px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
              <span className="text-primary font-medium text-sm">
                業務アプリを1本、本番まで
              </span>
            </div>
          </div>

          <h1 className="text-5xl md:text-6xl font-sans font-bold text-foreground mb-6 leading-tight">
            Laravel Rust入門
          </h1>

          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
            Laravel Rust（Laravel for Rust）は、PHPのLaravelと同じ考え方で作られたRustのWebフレームワークです。2026年12月1日にベータとして公開されました。
            このマニュアルでは、顧客管理の業務アプリを1本、Hello Worldから本番へのデプロイまで作ります。各stepのアプリはリポジトリに動く形で置いてあり、手元で同じものを動かせます。
          </p>

          <Link
            href="/laravel-rust/build/hello-world"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
          >
            学習を始める
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>

      <section className="py-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <StackGuide id="laravel-rust" />
        </div>
      </section>

      <section className="py-8 px-4 md:px-8">
        <div className="max-w-3xl mx-auto bg-card border border-border rounded-xl p-6">
          <h2 className="text-sm font-bold text-foreground mb-3">
            このマニュアルの進め方
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
            <li>
              Laravel Rustはベータで、1.0より前はAPIや設定が変わることがあると公式に書かれています。各ページの冒頭に、確かめたバージョンと日付を載せます。
            </li>
            <li>
              Rustの書き方（構造体、
              <code className="bg-muted px-1 py-0.5 rounded text-xs">Option</code>
              、
              <code className="bg-muted px-1 py-0.5 rounded text-xs">?</code>
              など）は、
              <Link
                href="/rust"
                className="text-primary underline underline-offset-2"
              >
                Rust入門
              </Link>
              で扱います。
            </li>
            <li>
              手順の途中で出たエラーは、原因と直し方とともに本文に残します。
            </li>
            <li>
              各stepは前のstepのアプリを複製して始め、そのstepで足した部分だけを解説します。
            </li>
          </ul>
        </div>
      </section>

      <section className="py-16 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-sans font-bold text-center text-foreground mb-12">
            カリキュラム
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sectionCards.map((card) => (
              <Link key={card.number} href={card.href} className="group block">
                <div className="bg-card border border-border rounded-xl p-6 hover:shadow-sm transition-shadow h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                      <span className="text-primary-foreground font-sans font-bold text-sm">
                        {card.number}
                      </span>
                    </div>
                    <div className="text-primary">{card.icon}</div>
                  </div>

                  <h3 className="text-xl font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                    {card.title}
                  </h3>
                  <p
                    className="text-xs text-primary font-medium mb-2"
                    style={{ fontSize: 13 }}
                  >
                    {card.steps}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-8 bg-muted border border-border rounded-xl p-6">
            <div className="flex items-center gap-2 mb-3">
              <KeyRound size={18} className="text-muted-foreground" aria-hidden="true" />
              <h3 className="text-sm font-bold text-foreground">
                これから足すページ
              </h3>
            </div>
            <ol className="list-decimal pl-5 space-y-1 text-sm text-muted-foreground">
              {upcoming.map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="py-8 px-4 md:px-8">
        <div className="max-w-3xl mx-auto bg-muted border border-border rounded-xl p-6">
          <h2 className="text-sm font-bold text-foreground mb-3">
            PHPのLaravelを知っている人へ：対応する仕組み
          </h2>
          <div className="grid grid-cols-1 gap-y-2 text-sm">
            {phpMapping.map((row) => (
              <p key={row.php} className="text-muted-foreground">
                {row.php} →{" "}
                <span className="text-foreground font-medium">{row.rust}</span>
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 px-4 md:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-muted border border-border rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Keyboard size={18} className="text-muted-foreground" />
              <h2 className="text-sm font-bold text-foreground">
                キーボードショートカット
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {shortcuts.map((s) => (
                <div key={s.label} className="flex items-center gap-2">
                  <div className="flex gap-1">
                    {s.keys.map((k) => (
                      <kbd
                        key={k}
                        className="inline-block px-2 py-0.5 rounded border border-border bg-card text-xs font-mono text-foreground"
                        style={{ fontSize: 13 }}
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <PageSources path="/laravel-rust" />
        </div>
      </section>

      <section className="py-16 px-4 md:px-8">
        <div className="max-w-3xl mx-auto bg-primary/5 border border-primary/10 rounded-2xl p-8 md:p-12 text-center">
          <h2 className="text-3xl font-sans font-bold text-foreground mb-4">
            まずはHello Worldから
          </h2>
          <p className="text-muted-foreground mb-8">
            Laravel CLIを入れて、アプリを作り、ブラウザに文字を出すところまで進めます。
          </p>
          <Link
            href="/laravel-rust/build/hello-world"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
          >
            今すぐ始める
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>
    </div>
  );
}
