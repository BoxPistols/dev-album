import PageSources from "@/components/PageSources";
import StackGuide from "@/features/stack-guide/StackGuide";
import { Brain, Code2, Cpu, Server, Scale } from "lucide-react";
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
    title: "AI 概論",
    steps: "STEP 2-3",
    description:
      "AI・ML・DL・LLM の全体像と基礎概念を整理する。各技術の位置づけと歴史的な流れを把握する。",
    href: "/ai-ml/ai-overview/landscape",
    icon: <Brain className="w-6 h-6" />,
  },
  {
    number: 2,
    title: "Python for ML",
    steps: "STEP 4-7",
    description:
      "Python 環境構築から基本文法、NumPy・Pandas によるデータ処理までを実践的に扱う。",
    href: "/ai-ml/python-ml/python-setup",
    icon: <Code2 className="w-6 h-6" />,
  },
  {
    number: 3,
    title: "機械学習の基礎",
    steps: "STEP 8-9",
    description:
      "教師あり学習の仕組みとディープラーニングの基本構造を、コード例とともに学ぶ。",
    href: "/ai-ml/ml-fundamentals/supervised",
    icon: <Cpu className="w-6 h-6" />,
  },
  {
    number: 4,
    title: "LMOps",
    steps: "STEP 10-11",
    description:
      "LLM の仕組み・RAG・ベクトル検索・プロンプト設計など、運用に必要な知識を整理する。",
    href: "/ai-ml/lmops/llm-basics",
    icon: <Server className="w-6 h-6" />,
  },
  {
    number: 5,
    title: "Jev / System Oneモデル",
    steps: "STEP 12-25",
    description:
      "文章を生成せず、型付きの質問に確率で答えるモデルを、環境構築・質問の設計・サンプルアプリ5本・LLMとの組み合わせ・既存アプリへの導入・公開までを扱う。",
    href: "/ai-ml/jev/jev-overview",
    icon: <Scale className="w-6 h-6" />,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <ManualHero
        label="Web開発者のためのAI入門"
        title="AI / Python / 機械学習"
        startHref="/ai-ml/ai-overview/landscape"
      >
        Pythonの基礎から機械学習・ディープラーニング・LLM・LMOps・Jevまで、Web開発者の視点で実践的に学ぶマニュアルです。理論の深追いよりも、開発現場で必要になる概念と使い方に焦点を当てています。
      </ManualHero>

      <section className="py-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <StackGuide id="ai-ml" />
        </div>
      </section>

      <Curriculum cards={sectionCards} />

      <ShortcutGuide />

      <section className="py-8 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <PageSources path="/ai-ml" />
        </div>
      </section>

      <StartCta
        title="まずは全体像から"
        startHref="/ai-ml/ai-overview/landscape"
      >
        AI・ML・DL・LLMの関係を整理するところから始めましょう。
      </StartCta>
    </div>
  );
}
