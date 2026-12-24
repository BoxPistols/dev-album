import PageSources from "@/components/PageSources";
import StackGuide from "@/features/stack-guide/StackGuide";
import VuePlayground from "@/features/vue/VuePlayground";
import { homeSample } from "@/features/vue/samples/home";
import {
  Sprout,
  Layers,
  Boxes,
  Palette,
  Server,
  Rocket,
  Sparkles,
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
    title: "Vue の基礎",
    steps: "STEP 2-6",
    description:
      "環境構築・テンプレート構文・リアクティビティ（ref / reactive）・コンポーネント・Props / Emits。Vue 3 の土台を固める。",
    href: "/vue/basics/setup",
    icon: <Sprout className="w-6 h-6" />,
  },
  {
    number: 2,
    title: "Composition API",
    steps: "STEP 7-11",
    description:
      "script setup と TypeScript・computed / watch・ライフサイクル・Composables・provide / inject。ロジックを組み立てる中核。",
    href: "/vue/composition/script-setup",
    icon: <Layers className="w-6 h-6" />,
  },
  {
    number: 3,
    title: "状態管理とルーティング",
    steps: "STEP 12-13",
    description:
      "Vue Router によるルーティングと、Pinia によるアプリ全体の状態管理。複数画面のアプリを成立させる。",
    href: "/vue/state-routing/router",
    icon: <Boxes className="w-6 h-6" />,
  },
  {
    number: 4,
    title: "スタイリングと UI",
    steps: "STEP 14",
    description:
      "SFC の scoped スタイル・CSS Modules・Tailwind・UI ライブラリ。Vue でのスタイリングの選択肢を整理する。",
    href: "/vue/styling/sfc-styling",
    icon: <Palette className="w-6 h-6" />,
  },
  {
    number: 5,
    title: "Nuxt 基礎",
    steps: "STEP 15-17",
    description:
      "Nuxt とは何か・ファイルベースルーティングとレイアウト・データ取得（useFetch / useAsyncData / $fetch）。",
    href: "/vue/nuxt-basics/what-is-nuxt",
    icon: <Server className="w-6 h-6" />,
  },
  {
    number: 6,
    title: "Nuxt サーバーと実践",
    steps: "STEP 18-21",
    description:
      "server/api と Nitro・レンダリングモード（SSR / SSG / ISR）・ミドルウェア / プラグイン / モジュール・デプロイ。",
    href: "/vue/nuxt-server/server-api",
    icon: <Rocket className="w-6 h-6" />,
  },
  {
    number: 7,
    title: "最新と総まとめ",
    steps: "STEP 22",
    description:
      "Vue 3.5 / Nuxt 4 の新機能（reactive props destructure・useId・useTemplateRef 等）と、全体の振り返り。",
    href: "/vue/advanced/latest-features",
    icon: <Sparkles className="w-6 h-6" />,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <ManualHero
        label="Vue 3 / Nuxtを実践的に学ぶ"
        title="Vue 3 / Nuxt入門"
        startHref="/vue/basics/setup"
      >
        Vue 3のリアクティビティとComposition APIから、Pinia・Vue
        Router、そしてNuxtによるサーバーサイドレンダリング・データ取得・デプロイまで。各ページの枠で.vueを書き換えると、結果がすぐ変わります。Nuxtのページは、サーバーの動きをまねた模擬で試します。「読んで、書いて、結果を見る」を、ブラウザだけで続けられます。
      </ManualHero>

      <section className="pb-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-sans font-bold text-center text-foreground mb-8">
            まず触ってみる
          </h2>
          <VuePlayground sample={homeSample} />
        </div>
      </section>

      <section className="py-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <StackGuide id="vue" />
        </div>
      </section>

      <Curriculum cards={sectionCards} />

      {/* React との対応 */}
      <section className="py-8 px-4 md:px-8">
        <div className="max-w-3xl mx-auto bg-muted border border-border rounded-xl p-6">
          <h3 className="text-sm font-bold text-foreground mb-3">
            React 経験者へ：対応する概念
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <p className="text-muted-foreground">
              useState →{" "}
              <span className="text-foreground font-medium">
                ref / reactive
              </span>
            </p>
            <p className="text-muted-foreground">
              useMemo →{" "}
              <span className="text-foreground font-medium">computed</span>
            </p>
            <p className="text-muted-foreground">
              useEffect →{" "}
              <span className="text-foreground font-medium">
                watch / watchEffect
              </span>
            </p>
            <p className="text-muted-foreground">
              カスタムフック →{" "}
              <span className="text-foreground font-medium">Composables</span>
            </p>
            <p className="text-muted-foreground">
              Context →{" "}
              <span className="text-foreground font-medium">
                provide / inject
              </span>
            </p>
            <p className="text-muted-foreground">
              Next.js →{" "}
              <span className="text-foreground font-medium">Nuxt</span>
            </p>
          </div>
        </div>
      </section>

      <ShortcutGuide />

      <section className="py-8 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <PageSources path="/vue" />
        </div>
      </section>

      <StartCta title="まずは環境構築から" startHref="/vue/basics/setup">
        create-vueでVue 3 +
        TypeScriptのプロジェクトを作るところから始めましょう。
      </StartCta>
    </div>
  );
}
