import {
  Repeat,
  ListTodo,
  Workflow,
  GitPullRequest,
  Palette,
  Users,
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
    title: "アジャイルとスクラム",
    steps: "STEP 2-5",
    description:
      "アジャイルソフトウェア開発宣言から、スクラムの役割・イベント・作成物、スプリントの回し方、カンバンとフロー効率まで。反復的にプロダクトを育てる考え方を体系的に学ぶ。",
    href: "/devflow/agile/what-is-agile",
    icon: <Repeat className="w-6 h-6" />,
  },
  {
    number: 2,
    title: "プロジェクトマネジメント",
    steps: "STEP 6-8",
    description:
      "プロダクトバックログの作り方と優先順位づけ、見積もりとプランニング、進捗の可視化。やることの整理と意思決定の流れを実務寄りに整理する。",
    href: "/devflow/pm/backlog",
    icon: <ListTodo className="w-6 h-6" />,
  },
  {
    number: 3,
    title: "DevOps とデリバリー",
    steps: "STEP 9-11",
    description:
      "DevOps の文化と原則、CI/CD パイプライン、継続的デリバリーとリリース戦略。コードを書いてから本番に届くまでの一連の流れを通して理解する。",
    href: "/devflow/devops/culture",
    icon: <Workflow className="w-6 h-6" />,
  },
  {
    number: 4,
    title: "コードレビュー",
    steps: "STEP 12-15",
    description:
      "なぜレビューするのか、レビュアー/作成者それぞれの視点、プルリクエストの粒度とコメントの書き方。チームの品質を支えるレビューの作法を学ぶ。",
    href: "/devflow/review/why-review",
    icon: <GitPullRequest className="w-6 h-6" />,
  },
  {
    number: 5,
    title: "DesignOps とデザインフロー",
    steps: "STEP 16-18",
    description:
      "DesignOps とは何か、デザインシステムと運用、デザイナーとエンジニアの協業フロー。デザインを仕組みとして回すための考え方を扱う。",
    href: "/devflow/designops/what-is-designops",
    icon: <Palette className="w-6 h-6" />,
  },
  {
    number: 6,
    title: "チーム品質とコラボレーション",
    steps: "STEP 19-21",
    description:
      "ドキュメンテーション、非同期コミュニケーション、心理的安全性とふりかえり。コードの外側にあるチーム開発の土台を整理する。",
    href: "/devflow/team/documentation",
    icon: <Users className="w-6 h-6" />,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <ManualHero
        label="ゼロから学ぶチーム開発"
        title="開発フロー / チーム / DesignOps入門"
        startHref="/devflow/agile/what-is-agile"
      >
        アジャイル・スクラムからDevOps・コードレビュー・DesignOpsまで、コードを書く前後にあるチーム開発の流れを体系的に学ぶ
      </ManualHero>

      <Curriculum cards={sectionCards} />

      <ShortcutGuide />

      <StartCta
        title="まずは「アジャイルとは」から"
        startHref="/devflow/agile/what-is-agile"
      >
        チーム開発の流れを理解する出発点として、アジャイルの価値観を押さえるところから始めましょう。
      </StartCta>
    </div>
  );
}
