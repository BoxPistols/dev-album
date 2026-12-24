import { Link } from "wouter";
import PageSources from "@/components/PageSources";
import StackGuide from "@/features/stack-guide/StackGuide";
import { Rocket, Database, KeyRound } from "lucide-react";
import {
  Curriculum,
  ManualHero,
  ShortcutGuide,
  StartCta,
  type SectionCard,
} from "@/components/ManualHome";

const sectionCards: SectionCard[] = [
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
  {
    php: "composer create-project / laravel new",
    rust: "laravel new（言語にRustを選ぶ）",
  },
  { php: "php artisan migrate", rust: "laravel migrate" },
  {
    php: "php artisan serve + npm run dev",
    rust: "laravel dev（アプリ・キュー・Viteを同時に起動）",
  },
  { php: "Eloquentのモデル", rust: "#[model]を付けた構造体" },
  { php: "FormRequest", rust: "#[laravel::input]を付けた構造体" },
  { php: "Route::resource", rust: "resource!(customers)" },
  { php: "PHPUnit / Pest", rust: "cargo test + #[laravel::test]" },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <ManualHero
        label="業務アプリを1本、本番まで"
        title="Laravel Rust入門"
        startHref="/laravel-rust/build/hello-world"
      >
        Laravel Rust（Laravel for
        Rust）は、PHPのLaravelと同じ考え方で作られたRustのWebフレームワークです。2026年12月1日にベータとして公開されました。このマニュアルでは、顧客管理の業務アプリを1本、Hello
        Worldから本番へのデプロイまで作ります。各stepのアプリはリポジトリに動く形で置いてあり、手元で同じものを動かせます。
      </ManualHero>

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
              Laravel
              Rustはベータで、1.0より前はAPIや設定が変わることがあると公式に書かれています。各ページの冒頭に、確かめたバージョンと日付を載せます。
            </li>
            <li>
              Rustの書き方（構造体、
              <code className="bg-muted px-1 py-0.5 rounded text-xs">
                Option
              </code>
              、<code className="bg-muted px-1 py-0.5 rounded text-xs">?</code>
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

      <Curriculum cards={sectionCards}>
        <div className="mt-8 bg-muted border border-border rounded-xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <KeyRound
              size={18}
              className="text-muted-foreground"
              aria-hidden="true"
            />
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
      </Curriculum>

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

      <ShortcutGuide heading="h2" />

      <section className="py-8 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <PageSources path="/laravel-rust" />
        </div>
      </section>

      <StartCta
        title="まずはHello Worldから"
        startHref="/laravel-rust/build/hello-world"
      >
        Laravel
        CLIを入れて、アプリを作り、ブラウザに文字を出すところまで進めます。
      </StartCta>
    </div>
  );
}
