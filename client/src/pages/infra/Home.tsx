import {
  Cloud,
  Rocket,
  Network,
  Database,
  Boxes,
  GitBranch,
  Workflow,
  Activity,
  Server,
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
    title: "インフラの全体像",
    steps: "STEP 2-4",
    description:
      "オンプレミスとクラウド、IaaS/PaaS/SaaS/FaaS、サーバー/サーバーレス/エッジの実行モデルを整理し、特定クラウドに依存しない土台を作る。",
    href: "/infra/foundations/landscape",
    icon: <Cloud className="w-6 h-6" />,
  },
  {
    number: 2,
    title: "ホスティングとデプロイ",
    steps: "STEP 5-8",
    description:
      "Vercel を起点に、静的ホスティングとサーバーレス関数、環境変数、ビルドとデプロイのパイプラインを実際に動かしながら学ぶ。",
    href: "/infra/hosting/vercel",
    icon: <Rocket className="w-6 h-6" />,
  },
  {
    number: 3,
    title: "エッジと CDN",
    steps: "STEP 9-11",
    description:
      "CDN の基礎、キャッシュ戦略、エッジ関数の使いどころを整理する。ユーザーに近い場所で処理する設計を試しながら学べる。",
    href: "/infra/edge/cdn-basics",
    icon: <Network className="w-6 h-6" />,
  },
  {
    number: 4,
    title: "BaaS（Supabase / Firebase）",
    steps: "STEP 12-15",
    description:
      "BaaS の考え方と、認証・データベース・ストレージを一通り扱う。フロントエンドからバックエンド機能を呼び出す流れを体験できる。",
    href: "/infra/baas/what-is-baas",
    icon: <Boxes className="w-6 h-6" />,
  },
  {
    number: 5,
    title: "データベース",
    steps: "STEP 16-19",
    description:
      "リレーショナルと NoSQL の違い、スキーマ設計、インデックス、コネクション管理まで。データを「正しく置く」ための基礎を固める。",
    href: "/infra/database/relational",
    icon: <Database className="w-6 h-6" />,
  },
  {
    number: 6,
    title: "BFF とバックエンド設計",
    steps: "STEP 20-22",
    description:
      "Backend for Frontend の役割と、API ゲートウェイ・認証集約・データ整形を整理する。フロントとバックの境界をどこに引くかを学ぶ。",
    href: "/infra/bff/what-is-bff",
    icon: <GitBranch className="w-6 h-6" />,
  },
  {
    number: 7,
    title: "CI/CD と IaC",
    steps: "STEP 23-25",
    description:
      "継続的インテグレーション/デリバリのパイプライン、Infrastructure as Code、環境分離を扱う。手作業を仕組みに置き換える流れを掴む。",
    href: "/infra/devops/cicd",
    icon: <Workflow className="w-6 h-6" />,
  },
  {
    number: 8,
    title: "可観測性と運用",
    steps: "STEP 26-27",
    description:
      "ログ・メトリクス・トレースの三本柱、監視とアラート、SLO の考え方を整理する。動いた後の「運用」を見据えた設計を学べる。",
    href: "/infra/observability/monitoring",
    icon: <Activity className="w-6 h-6" />,
  },
  {
    number: 9,
    title: "AWS 実践入門",
    steps: "STEP 28-34",
    description:
      "主要サービスの全体像から、IAM・VPC・コンピュート・ストレージ・データベース・コスト管理まで。代表的なハイパースケーラーを地図として掴む。",
    href: "/infra/aws/overview",
    icon: <Server className="w-6 h-6" />,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <ManualHero
        label="ゼロから学ぶインフラとDevOps"
        title="バックエンド / インフラ / DevOps入門"
        startHref="/infra/foundations/landscape"
      >
        ホスティング・エッジ・BaaS・データベース・BFF・CI/CD・可観測性まで、フロントエンドの先にあるインフラ領域を、特定クラウドに偏らず実践的に学ぶ
      </ManualHero>

      <Curriculum cards={sectionCards} />

      <ShortcutGuide />

      <StartCta
        title="まずは「インフラの全体像」から"
        startHref="/infra/foundations/landscape"
      >
        クラウドと実行モデルの地図を頭に入れると、この先の各トピックがどこに位置するかが見えてきます。
      </StartCta>
    </div>
  );
}
