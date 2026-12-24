import type { Meta, StoryObj } from "@storybook/react-vite";
import { Database, Rocket } from "lucide-react";
import { Curriculum, ManualHero, ShortcutGuide, StartCta } from "./ManualHome";

const meta = {
  title: "Components/ManualHome",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** 講座の1ページ目の並び */
export const Default: Story = {
  render: () => (
    <div className="min-h-screen bg-background">
      <ManualHero
        label="ゼロから学ぶAPI設計"
        title="API設計入門"
        startHref="/api/basics/what-is-api"
      >
        REST APIの設計原則から、契約テストによる検証まで学びます。
      </ManualHero>
      <Curriculum
        cards={[
          {
            number: 1,
            title: "基礎",
            steps: "STEP 2-4",
            description: "APIとは何かと、HTTPの基本を扱う。",
            href: "/api/basics/what-is-api",
            icon: <Rocket className="w-6 h-6" />,
          },
          {
            number: 2,
            title: "データモデリング",
            steps: "STEP 5-7",
            description: "リソースと、その関係の決め方を扱う。",
            href: "/api/data-modeling/design-flow",
            icon: <Database className="w-6 h-6" />,
          },
        ]}
      />
      <ShortcutGuide />
      <StartCta
        title="まずは「APIとは何か」から"
        startHref="/api/basics/what-is-api"
      >
        クライアントとサーバの約束ごとを知るところから始めます。
      </StartCta>
    </div>
  ),
};
