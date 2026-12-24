import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import WhyNowBox from '@/components/WhyNowBox';
import PageNavigation from '@/components/PageNavigation';
import StepBadge from '@/components/StepBadge';
import StepLink from '@/components/StepLink';
import Quiz from '@/components/Quiz';
import ReferenceLinks from '@/components/ReferenceLinks';
import ReactLab from '@/features/react-lab/ReactLab';
import { PORTFOLIO_FILTER, PORTFOLIO_HOME } from '@/features/react-lab/samples/portfolio';

export default function PortfolioSections() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-foreground mb-6">ポートフォリオ② トップページを組み立てる</h1>
        <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
          最初に目に入るヒーロー、使える技術の一覧、制作実績のギャラリーを部品として作り、最後に1枚のトップページへまとめます。
        </p>

        <WhyNowBox tags={['ポートフォリオ', 'Tailwind CSS', 'ヒーロー', 'ギャラリー', 'フィルター', '部品の組み立て']}>
          <p>
            <StepLink to="/react/practice-app/portfolio" />で用意したデータとレイアウトを使います。
            1つの画面を小さな部品に分けておくと、順番の入れ替えや差し替えが、部品1つの変更で済みます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">はじめに、部品を並べる</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              部品ができていれば、ページづくりは並べる作業になります。1行ずつ足して、順番も入れ替えます。
            </p>
            <ReactLab sample={PORTFOLIO_HOME} />
          </section>

          {/* ヒーローセクション */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">ヒーローセクション</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              ポートフォリオサイトの第一印象を決めるヒーローセクションを作りましょう。
              名前、肩書き、キャッチコピー、CTAボタンを配置します。
            </p>

            <CodeBlock
              language="tsx"
              title="src/components/sections/Hero.tsx"
              showLineNumbers
              code={`import { Link } from 'react-router';

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* 背景のグラデーション装飾 */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-20 md:py-32">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* テキスト部分 */}
          <div>
            <p className="text-blue-600 dark:text-blue-400 font-medium mb-4">
              こんにちは、私は
            </p>
            <h1 className="text-4xl md:text-6xl font-extrabold text-gray-900 dark:text-white mb-4 leading-tight">
              山田 太郎
            </h1>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-500 dark:text-gray-400 mb-6">
              UI/UXデザイナー &amp; フロントエンドエンジニア
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 leading-relaxed max-w-lg">
              デザインとコードの両方を使って、ユーザーにとって
              使いやすく美しいプロダクトを作ることが得意です。
            </p>

            {/* CTAボタン */}
            <div className="flex flex-wrap gap-4">
              <Link
                to="/projects"
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                プロジェクトを見る
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                お問い合わせ
              </Link>
            </div>
          </div>

          {/* プロフィール画像 */}
          <div className="flex justify-center md:justify-end">
            <div className="relative w-64 h-64 md:w-80 md:h-80">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full opacity-20 blur-2xl" />
              <img
                src="/images/profile.jpg"
                alt="プロフィール画像"
                className="relative w-full h-full object-cover rounded-full border-4 border-white dark:border-gray-800 shadow-xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}`}
            />

            <InfoBox type="warning" title="画像の準備について">
              <p>
                実際のプロジェクトでは <code>public/images/</code> フォルダに画像を配置します。
                開発中はプレースホルダー画像サービス（例: <code>https://placehold.co/400x400</code>）を使うと便利です。
                画像の <code>alt</code> 属性は必ず設定しましょう。アクセシビリティの基本です。
              </p>
            </InfoBox>
          </section>

          {/* スキルセクション */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">スキルセクション</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              使用できる技術スタックを視覚的に表示するセクションです。
              データを配列で管理し、<code>map</code> で描画するパターンを活用します。
            </p>

            <CodeBlock
              language="tsx"
              title="src/components/sections/Skills.tsx"
              showLineNumbers
              code={`import { skills } from '../../data/projects';

const levelLabels = {
  beginner: '学習中',
  intermediate: '実務レベル',
  advanced: '得意',
};

const levelColors = {
  beginner: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  intermediate: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  advanced: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

export default function Skills() {
  return (
    <section className="py-20 bg-gray-50 dark:bg-gray-900/50">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            スキル & ツール
          </h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            デザインと開発の両方で使用しているツールと技術です。
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {skills.map((skill) => (
            <div
              key={skill.name}
              className="flex items-center gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
            >
              <span className="text-2xl">{skill.icon}</span>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {skill.name}
                </p>
                <span className={\`text-xs px-2 py-0.5 rounded-full font-medium \${levelColors[skill.level]}\`}>
                  {levelLabels[skill.level]}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}`}
            />
          </section>

          {/* プロジェクトギャラリー */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">プロジェクトギャラリー</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              制作実績を一覧表示するギャラリーを作ります。
              カテゴリフィルター機能を付けて、見たいプロジェクトを素早く見つけられるようにしましょう。
            </p>

            <CodeBlock
              language="tsx"
              title="src/components/ui/Card.tsx — プロジェクトカード"
              showLineNumbers
              code={`import { Link } from 'react-router';
import type { Project } from '../../types';

interface ProjectCardProps {
  project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  return (
    <Link
      to={\`/projects/\${project.id}\`}
      className="group block bg-white dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all duration-300"
    >
      {/* サムネイル */}
      <div className="aspect-video overflow-hidden bg-gray-100 dark:bg-gray-700">
        <img
          src={project.thumbnail}
          alt={project.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      {/* 情報 */}
      <div className="p-5">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {project.year}
          </span>
          <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full">
            {project.category}
          </span>
        </div>

        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {project.title}
        </h3>

        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
          {project.description}
        </p>

        {/* タグ */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {project.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-xs px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="tsx"
              title="src/pages/ProjectList.tsx — フィルター付き一覧ページ"
              showLineNumbers
              code={`import { useState } from 'react';
import { projects, categories } from '../data/projects';
import ProjectCard from '../components/ui/Card';
import type { ProjectCategory } from '../types';

export default function ProjectList() {
  const [activeCategory, setActiveCategory] = useState<'all' | ProjectCategory>('all');

  // フィルター処理
  const filteredProjects = activeCategory === 'all'
    ? projects
    : projects.filter((p) => p.category === activeCategory);

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-16">
      <div className="mb-12">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
          プロジェクト
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          これまでに制作したプロジェクトの一覧です。
        </p>
      </div>

      {/* カテゴリフィルター */}
      <div className="flex flex-wrap gap-2 mb-8">
        {categories.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setActiveCategory(cat.value as 'all' | ProjectCategory)}
            className={\`px-4 py-2 rounded-full text-sm font-medium transition-colors \${
              activeCategory === cat.value
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }\`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* プロジェクトグリッド */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>

      {/* フィルター結果が空の場合 */}
      {filteredProjects.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            このカテゴリのプロジェクトはまだありません。
          </p>
        </div>
      )}
    </div>
  );
}`}
            />

            <InfoBox type="info" title="groupホバーの仕組み">
              <p>
                Tailwind CSSの <code>group</code> クラスを使うと、親要素のホバー状態に応じて
                子要素のスタイルを変更できます。カードのどこにマウスを乗せても、
                画像のズームやタイトルの色変更が起きるのはこの仕組みのおかげです。
                Figmaのプロトタイプでホバー状態を設定するのと同じ発想です。
              </p>
            </InfoBox>
          </section>

          <section>
            <ReactLab sample={PORTFOLIO_FILTER} />
          </section>

          {/* トップページの組み立て */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">トップページの組み立て</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              ここまで作ったセクションコンポーネントを組み合わせて、トップページを完成させましょう。
              コンポーネント分割のおかげで、ページの構成が一目でわかります。
            </p>

            <CodeBlock
              language="tsx"
              title="src/pages/Home.tsx — トップページ"
              showLineNumbers
              code={`import { Link } from 'react-router';
import Hero from '../components/sections/Hero';
import Skills from '../components/sections/Skills';
import ProjectCard from '../components/ui/Card';
import { projects } from '../data/projects';

export default function Home() {
  // トップページでは最新3件のプロジェクトだけ表示
  const featuredProjects = projects.slice(0, 3);

  return (
    <div>
      {/* ヒーローセクション */}
      <Hero />

      {/* スキルセクション */}
      <Skills />

      {/* プロジェクトプレビュー */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">
                最新のプロジェクト
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                最近取り組んだプロジェクトをご紹介します。
              </p>
            </div>
            <Link
              to="/projects"
              className="hidden md:inline-flex items-center text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              すべて見る →
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>

          {/* モバイル向け「すべて見る」リンク */}
          <div className="mt-8 text-center md:hidden">
            <Link
              to="/projects"
              className="inline-flex items-center px-6 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              すべてのプロジェクトを見る
            </Link>
          </div>
        </div>
      </section>

      {/* CTAセクション */}
      <section className="py-20 bg-gradient-to-br from-blue-600 to-purple-600">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            一緒にプロジェクトを始めませんか？
          </h2>
          <p className="text-lg text-blue-100 mb-8 max-w-2xl mx-auto">
            デザインから実装まで、一貫してお手伝いします。
            まずはお気軽にご相談ください。
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center px-8 py-4 bg-white text-blue-600 rounded-lg font-bold text-lg hover:bg-blue-50 transition-colors"
          >
            お問い合わせ
          </Link>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">確かめる</h2>
            <Quiz
              question="絞り込みの画面で、useStateに持つ値はどれが向いていますか？"
              options={[
                { label: '選んでいるカテゴリ（active）だけ', correct: true },
                { label: '選んでいるカテゴリと、絞り込んだ後の作品の配列' },
                { label: 'カテゴリごとに分けた、4つの配列' },
                { label: '画面に出ているカードの枚数' },
              ]}
              explanation="絞り込んだ配列や枚数は、作品のデータとactiveから計算できます。計算で出せる値を別に持つと、片方だけが古くなることがあります。"
            />
          </section>
        </div>
      </section>
    </div>
  );
}`}
            />

            <InfoBox type="info" title="コンポーネント設計の考え方">
              <p>
                トップページの <code>Home.tsx</code> を見てみると、<code>Hero</code>、<code>Skills</code>、
                プロジェクトプレビュー、CTAの4つのセクションで構成されていることが一目でわかります。
                各セクションを独立したコンポーネントにすることで、順番の入れ替えや内容の修正が簡単にできます。
                これがReactのコンポーネント設計の真価です。
              </p>
            </InfoBox>
          </section>

          <p className="text-foreground/80 leading-relaxed">
            トップページができました。次の<StepLink to="/react/practice-app/portfolio-finish" />で、作品の詳細ページとお問い合わせフォームを足し、公開できる形に仕上げます。
          </p>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: 'Tailwind CSS公式ドキュメント',
                  url: 'https://tailwindcss.com/docs/installation/using-vite',
                  description: 'Tailwind CSSのユーティリティクラスリファレンス',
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
