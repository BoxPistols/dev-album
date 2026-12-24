import { Link } from "wouter";
import {
  ArrowRight,
  Globe,
  Boxes,
  FileJson,
  Wrench,
  ShieldCheck,
  GitFork,
  Users,
  Code2,
  Rocket,
  Database,
} from "lucide-react";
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
    title: "API の基礎",
    steps: "STEP 3-6",
    description:
      "API・HTTP・REST という設計思想と、リソース指向の URI 設計を整理する。サーバ言語に依存しない普遍的な土台を作る。",
    href: "/api/basics/what-is-api",
    icon: <Globe className="w-6 h-6" />,
  },
  {
    number: 2,
    title: "データモデリングと設計フロー",
    steps: "STEP 7-10",
    description:
      "ER図・エンティティとリレーション・正規化、そして要件→概念/論理/物理モデル→API リソースへの設計フローを、実践例つきで学ぶ。",
    href: "/api/data-modeling/er-diagram",
    icon: <Database className="w-6 h-6" />,
  },
  {
    number: 3,
    title: "REST API 設計",
    steps: "STEP 11-17",
    description:
      "HTTP メソッド・ステータスコード・リクエスト/レスポンス・ページネーション・エラー設計・HTTP キャッシュ・べき等キーを、実例で具体化する。",
    href: "/api/rest-design/http-methods",
    icon: <Boxes className="w-6 h-6" />,
  },
  {
    number: 4,
    title: "OpenAPI / Swagger",
    steps: "STEP 18-22",
    description:
      "OpenAPI でAPIを「契約」として記述する方法。ドキュメント構造・スキーマ・Swagger UI・スキーマファースト開発までを扱う。",
    href: "/api/openapi/what-is-openapi",
    icon: <FileJson className="w-6 h-6" />,
  },
  {
    number: 5,
    title: "API 構築実践",
    steps: "STEP 23-28",
    description:
      "モックサーバーから始め、バリデーション・認証認可・レート制限・Webhooks・バージョニングまで、API を「動かしながら」固める。",
    href: "/api/build/mock-server",
    icon: <Wrench className="w-6 h-6" />,
  },
  {
    number: 6,
    title: "API 検証と品質",
    steps: "STEP 29-33",
    description:
      "契約テスト・Spectral Lint・セキュリティ・可観測性、そしてデバッグと GUI/CLI ツールの使い方。品質を CI と運用で担保する。",
    href: "/api/quality/contract-testing",
    icon: <ShieldCheck className="w-6 h-6" />,
  },
  {
    number: 7,
    title: "設計と協業",
    steps: "STEP 34-35",
    description:
      "バックエンドとフロントエンドの API 設計の違いと協業。デザイン・情報設計（IA）と API の関連を、デザイナー視点も交えて整理する。",
    href: "/api/collaboration/backend-frontend",
    icon: <Users className="w-6 h-6" />,
  },
  {
    number: 8,
    title: "フロントエンド実践",
    steps: "STEP 36-39",
    description:
      "React・Next.js・Vue・Nuxt それぞれでの API 連携を、データフェッチ・型生成・ローディング/エラー処理まで実装で学ぶ。",
    href: "/api/practice/react",
    icon: <Code2 className="w-6 h-6" />,
  },
  {
    number: 9,
    title: "発展",
    steps: "STEP 40-41",
    description:
      "GraphQL・gRPC など REST 以外の選択肢と使い分け。最後に設計チェックリストで全体を振り返る。",
    href: "/api/advanced/beyond-rest",
    icon: <GitFork className="w-6 h-6" />,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <ManualHero
        label="ゼロから学ぶAPI設計"
        title="API設計 / OpenAPI入門"
        startHref="/api/basics/what-is-api"
      >
        REST
        APIの設計原則からOpenAPI/Swaggerによる仕様化、モック・バリデーション・認証、契約テストやLintによる検証まで。「なんとなく動くAPI」ではなく、一貫性があり壊れにくいAPIを設計するための考え方を、サーバ言語に依存しない形で順を追って学びます。
      </ManualHero>

      {/* クイックスタート CTA（FE 向け） */}
      <section className="px-4 md:px-8 -mt-6 mb-4">
        <div className="max-w-3xl mx-auto">
          <Link href="/api/quickstart" className="group block">
            <div className="flex items-start gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-5 md:p-6 hover:border-primary/50 hover:shadow-sm transition-all">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <Rocket className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-base md:text-lg font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                  現場で急いでいる方へ — クイックスタート
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  バックエンドやデータベースが苦手なフロントエンドエンジニアが、要点を絞って最短でAPIを扱えるようになるための学習フローです。「まず読む順」を案内します。
                </p>
              </div>
              <ArrowRight
                className="flex-shrink-0 mt-1 text-primary group-hover:translate-x-1 transition-transform"
                size={20}
              />
            </div>
          </Link>
        </div>
      </section>

      <Curriculum cards={sectionCards} />

      <ShortcutGuide />

      <StartCta
        title="まずは「APIとは何か」から"
        startHref="/api/basics/what-is-api"
      >
        APIがクライアントとサーバの「契約」であることを理解するところから始めましょう。
      </StartCta>
    </div>
  );
}
