import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import WhyNowBox from '@/components/WhyNowBox';
import PageNavigation from '@/components/PageNavigation';
import StepBadge from '@/components/StepBadge';
import StepLink from '@/components/StepLink';
import Quiz from '@/components/Quiz';
import ReferenceLinks from '@/components/ReferenceLinks';
import ReactLab from '@/features/react-lab/ReactLab';
import { PORTFOLIO_LAYOUT, PORTFOLIO_PROFILE } from '@/features/react-lab/samples/portfolio';

export default function Portfolio() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-foreground mb-6">ポートフォリオ① 設計とレイアウト</h1>
        <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
          ここまで学んだことを組み合わせて、ポートフォリオサイトを3ページに分けて作ります。このページでは、画面の構成を決め、表示するデータを用意し、全ページに共通するヘッダーとフッターを置きます。
        </p>

        <WhyNowBox tags={['ポートフォリオ', 'React', 'React Router', 'プロジェクト設計', '型定義', 'レイアウト']}>
          <p>
            Reactの基本、状態管理、フック、CSSスタイリング、API連携、ルーティングを、1つのサイトにまとめます。
            自分で作れるようになると、作品を足したり見せ方を変えたりする作業を、自分の手で進められます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">はじめに、自分の名前を入れる</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              完成に近い小さなポートフォリオを用意しました。名前と作品のデータを書き換えると、自分のページに変わります。
              ここで書いた内容は、次の2ページの枠にも引き継がれます。
            </p>
            <ReactLab sample={PORTFOLIO_PROFILE} />
          </section>

          {/* プロジェクト設計 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">プロジェクト設計</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              いきなりコードを書き始めるのではなく、まずはサイトの全体設計を行いましょう。
              デザイナーとして普段やっているワイヤーフレームと同じ考え方です。
            </p>

            <CodeBlock
              language="text"
              title="サイトマップとページ構成"
              code={`ポートフォリオサイト構成:

/ (トップページ)
├── ヒーローセクション — 名前・肩書き・キャッチコピー
├── スキルセクション   — 使用可能な技術スタック
├── プロジェクトギャラリー — 制作実績（一部を表示）
└── CTA（お問い合わせへの導線）

/projects (プロジェクト一覧)
├── フィルター機能（カテゴリ別）
└── プロジェクトカード一覧

/projects/:id (プロジェクト詳細)
├── サムネイル画像
├── 説明文
├── 使用技術
└── リンク（GitHub / デモ）

/contact (お問い合わせ)
├── お問い合わせフォーム
└── SNS リンク`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="bash"
              title="プロジェクトのセットアップ"
              code={`# Vite + React + TypeScript で新規プロジェクト作成
pnpm create vite@latest my-portfolio --template react-ts

cd my-portfolio

# 必要なパッケージをインストール
pnpm add react-router@7
pnpm add -D tailwindcss @tailwindcss/vite

# 開発サーバー起動
pnpm dev`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="tsx"
              title="vite.config.ts — Tailwind CSSを使う設定"
              code={`import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});`}
            />

            <p className="text-muted-foreground my-4 leading-relaxed">
              <code>src/index.css</code>の中身は、<code>@import "tailwindcss";</code>の1行に置き換えます。
            </p>

            <div className="mt-4" />

            <CodeBlock
              language="text"
              title="推奨フォルダ構成"
              code={`src/
├── components/          # 再利用可能なコンポーネント
│   ├── layout/
│   │   ├── Header.tsx   # ヘッダー・ナビゲーション
│   │   ├── Footer.tsx   # フッター
│   │   └── Layout.tsx   # 共通レイアウト
│   ├── ui/
│   │   ├── Button.tsx   # ボタン
│   │   ├── Card.tsx     # カード
│   │   └── Badge.tsx    # バッジ
│   └── sections/
│       ├── Hero.tsx     # ヒーローセクション
│       ├── Skills.tsx   # スキルセクション
│       └── Projects.tsx # プロジェクトプレビュー
├── pages/
│   ├── Home.tsx         # トップページ
│   ├── ProjectList.tsx  # プロジェクト一覧
│   ├── ProjectDetail.tsx # プロジェクト詳細
│   └── Contact.tsx      # お問い合わせ
├── data/
│   └── projects.ts      # プロジェクトデータ
├── types/
│   └── index.ts         # 型定義
├── App.tsx
├── main.tsx
└── index.css`}
            />

            <InfoBox type="info" title="デザイナーへのヒント">
              <p>
                フォルダ構成は Figma のコンポーネント整理と同じ発想です。
                再利用する部品は <code>components/</code> に、ページ単位のものは <code>pages/</code> に。
                最初からきちんと整理しておくと、後からの変更がしやすくなります。
              </p>
            </InfoBox>
          </section>

          {/* 型定義とデータ準備 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">型定義とデータ準備</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              まずはプロジェクトデータの型を定義し、ダミーデータを用意しましょう。
              TypeScript の型定義はデータの設計図です。Figma でコンポーネントのプロパティを定義するのと同じ感覚です。
            </p>

            <CodeBlock
              language="tsx"
              title="src/types/index.ts — 型定義"
              showLineNumbers
              code={`// プロジェクトのカテゴリ
export type ProjectCategory = 'web' | 'mobile' | 'branding' | 'ui-ux';

// プロジェクトデータの型
export interface Project {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  category: ProjectCategory;
  tags: string[];
  year: number;
  links: {
    demo?: string;
    github?: string;
    figma?: string;
  };
  details: {
    challenge: string;
    solution: string;
    result: string;
  };
}

// スキルデータの型
export interface Skill {
  name: string;
  icon: string;
  level: 'beginner' | 'intermediate' | 'advanced';
}

// お問い合わせフォームの型
export interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="tsx"
              title="src/data/projects.ts — プロジェクトデータ"
              showLineNumbers
              code={`import type { Project, Skill } from '../types';

export const projects: Project[] = [
  {
    id: 'recipe-app',
    title: 'レシピ検索アプリ',
    description: '食材や料理名から簡単にレシピを検索できる Web アプリ。お気に入り機能付き。',
    thumbnail: '/images/recipe-app.jpg',
    category: 'web',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'API'],
    year: 2025,
    links: {
      demo: 'https://recipe-app.example.com',
      github: 'https://github.com/username/recipe-app',
    },
    details: {
      challenge: '大量のレシピデータを高速に検索・フィルターする仕組みが必要でした。',
      solution: 'デバウンスを使ったインクリメンタルサーチと、カテゴリ別のフィルターを実装しました。',
      result: '平均検索時間が 200ms 以下になり、ユーザーの離脱率が 30% 改善しました。',
    },
  },
  {
    id: 'design-system',
    title: 'デザインシステム',
    description: 'チーム全体で使えるデザインシステムを Figma から React コンポーネントとして実装。',
    thumbnail: '/images/design-system.jpg',
    category: 'ui-ux',
    tags: ['React', 'Storybook', 'shadcn/ui', 'Figma'],
    year: 2025,
    links: {
      demo: 'https://design-system.example.com',
      figma: 'https://figma.com/file/xxx',
    },
    details: {
      challenge: 'デザイナーとエンジニアの間で UI の認識がずれることが多く、手戻りが発生していました。',
      solution: 'Figma のコンポーネントと 1:1 対応する React コンポーネントライブラリを構築しました。',
      result: 'デザインの手戻りが 60% 削減され、開発速度が 2 倍になりました。',
    },
  },
  {
    id: 'weather-dashboard',
    title: '天気ダッシュボード',
    description: '位置情報を使ったリアルタイム天気表示アプリ。週間予報とグラフ表示対応。',
    thumbnail: '/images/weather-dashboard.jpg',
    category: 'web',
    tags: ['React', 'Chart.js', 'OpenWeather API', 'MUI'],
    year: 2024,
    links: {
      demo: 'https://weather.example.com',
      github: 'https://github.com/username/weather-app',
    },
    details: {
      challenge: '天気データを視覚的にわかりやすく表示する必要がありました。',
      solution: 'Chart.js でグラフを描画し、アイコンアニメーションで天気を直感的に表現しました。',
      result: 'ユーザーから「見やすい」と高評価を得て、日間アクティブユーザー 500 人を達成しました。',
    },
  },
  {
    id: 'brand-identity',
    title: 'ブランドアイデンティティ',
    description: 'スタートアップ企業のロゴ、カラーパレット、タイポグラフィをデザイン。',
    thumbnail: '/images/brand-identity.jpg',
    category: 'branding',
    tags: ['Figma', 'Illustrator', 'ブランディング'],
    year: 2024,
    links: {
      figma: 'https://figma.com/file/yyy',
    },
    details: {
      challenge: '「革新的だけど親しみやすい」というブランドイメージを表現する必要がありました。',
      solution: '幾何学的な形状と暖色系のカラーパレットを組み合わせたデザインシステムを提案しました。',
      result: 'クライアントから一発承認をいただき、ブランド認知度の向上に貢献しました。',
    },
  },
];

export const skills: Skill[] = [
  { name: 'React', icon: '⚛️', level: 'advanced' },
  { name: 'TypeScript', icon: '📘', level: 'intermediate' },
  { name: 'Tailwind CSS', icon: '🎨', level: 'advanced' },
  { name: 'Figma', icon: '🖌️', level: 'advanced' },
  { name: 'Next.js', icon: '▲', level: 'intermediate' },
  { name: 'Git', icon: '🔀', level: 'intermediate' },
];

export const categories = [
  { value: 'all', label: 'すべて' },
  { value: 'web', label: 'Web アプリ' },
  { value: 'mobile', label: 'モバイル' },
  { value: 'branding', label: 'ブランディング' },
  { value: 'ui-ux', label: 'UI/UX' },
] as const;`}
            />
          </section>

          {/* 共通レイアウト */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">共通レイアウトとヘッダー</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              すべてのページで共通のヘッダーとフッターを表示するレイアウトコンポーネントを作ります。
              React Router の <code>Outlet</code> と組み合わせて使います。
            </p>

            <CodeBlock
              language="tsx"
              title="src/components/layout/Header.tsx"
              showLineNumbers
              code={`import { useState } from 'react';
import { NavLink } from 'react-router';

const navItems = [
  { to: '/', label: 'ホーム' },
  { to: '/projects', label: 'プロジェクト' },
  { to: '/contact', label: 'お問い合わせ' },
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-16">
          {/* ロゴ */}
          <NavLink to="/" className="text-xl font-bold text-gray-900 dark:text-white">
            Portfolio
          </NavLink>

          {/* デスクトップナビ */}
          <nav className="hidden md:flex items-center gap-8">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  \`text-sm font-medium transition-colors \${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }\`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* モバイルメニューボタン */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="メニューを開く"
          >
            <div className="w-5 h-5 flex flex-col justify-center gap-1">
              <span className={\`block h-0.5 bg-gray-600 dark:bg-gray-400 transition-transform \${
                isMenuOpen ? 'rotate-45 translate-y-1.5' : ''
              }\`} />
              <span className={\`block h-0.5 bg-gray-600 dark:bg-gray-400 transition-opacity \${
                isMenuOpen ? 'opacity-0' : ''
              }\`} />
              <span className={\`block h-0.5 bg-gray-600 dark:bg-gray-400 transition-transform \${
                isMenuOpen ? '-rotate-45 -translate-y-1.5' : ''
              }\`} />
            </div>
          </button>
        </div>

        {/* モバイルメニュー */}
        {isMenuOpen && (
          <nav className="md:hidden py-4 border-t border-gray-200 dark:border-gray-800">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  \`block py-2 text-sm font-medium \${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-gray-600 dark:text-gray-400'
                  }\`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="tsx"
              title="src/components/layout/Layout.tsx — Outlet を使った共通レイアウト"
              showLineNumbers
              code={`import { Outlet } from 'react-router';
import Header from './Header';
import Footer from './Footer';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-950">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

// Footer.tsx
function Footer() {
  return (
    <footer className="border-t border-gray-200 dark:border-gray-800 py-8">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            &copy; {new Date().getFullYear()} Portfolio. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a href="https://github.com" className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
              GitHub
            </a>
            <a href="https://twitter.com" className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
              X (Twitter)
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="tsx"
              title="src/App.tsx — ルーティング設定"
              showLineNumbers
              code={`import { Routes, Route } from 'react-router';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import ProjectList from './pages/ProjectList';
import ProjectDetail from './pages/ProjectDetail';
import Contact from './pages/Contact';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-200 dark:text-gray-700">404</h1>
        <p className="text-xl text-gray-500 mt-4">ページが見つかりません</p>
      </div>
    </div>
  );
}`}
            />

            <InfoBox type="info" title="sticky ヘッダーのポイント">
              <p>
                <code>sticky top-0</code> と <code>backdrop-blur-md</code> を組み合わせることで、
                スクロールしてもヘッダーが画面上部に固定され、背景がぼかされたガラスのような効果が得られます。
                <code>z-50</code> でヘッダーが他の要素の上に表示されるようにしています。
              </p>
            </InfoBox>
          </section>

          <section>
            <ReactLab sample={PORTFOLIO_LAYOUT} />
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">確かめる</h2>
            <Quiz
              question="一覧に新しい作品を1つ増やします。このページの作り方なら、書き換えるファイルはどれですか？"
              options={[
                { label: 'src/data/projects.tsの配列に、1つ書き足す', correct: true },
                { label: 'ProjectCard.tsxを写して、作品専用の部品を作る' },
                { label: 'App.tsxに、作品のためのRouteを1行足す' },
                { label: 'Layout.tsxに、作品の見出しを書く' },
              ]}
              explanation="カードの部品とルートは、データの数だけ使い回します。内容をデータのファイルに分けておくと、作品が増えても部品は書き換えずに済みます。"
            />
          </section>

          <p className="text-foreground/80 leading-relaxed">
            ここまでで、データと全ページ共通の枠がそろいました。次の<StepLink to="/react/practice-app/portfolio-sections" />で、トップページの中身を作ります。
          </p>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: 'Vite 公式ドキュメント',
                  url: 'https://vite.dev/guide/',
                  description: 'Vite プロジェクトの作成と設定',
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
