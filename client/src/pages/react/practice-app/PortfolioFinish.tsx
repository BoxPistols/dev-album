import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import WhyNowBox from '@/components/WhyNowBox';
import PageNavigation from '@/components/PageNavigation';
import StepBadge from '@/components/StepBadge';
import StepLink from '@/components/StepLink';
import Quiz from '@/components/Quiz';
import ReferenceLinks from '@/components/ReferenceLinks';
import ReactLab from '@/features/react-lab/ReactLab';
import { PORTFOLIO_CONTACT, PORTFOLIO_DETAIL } from '@/features/react-lab/samples/portfolio';

export default function PortfolioFinish() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-foreground mb-6">ポートフォリオ③ 詳細ページ・フォームと仕上げ</h1>
        <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
          作品ごとの詳細ページと、入力を確かめるお問い合わせフォームを足します。画面の幅への対応を見直し、公開の準備をして完成です。
        </p>

        <WhyNowBox tags={['ポートフォリオ', '動的ルーティング', 'フォーム', 'バリデーション', 'レスポンシブ', 'デプロイ']}>
          <p>
            <StepLink to="/react/practice-app/portfolio-sections" />で作ったトップページから、作品の詳細とお問い合わせへ進めるようにします。
            訪れた人が作品を見て連絡するまでの流れが、このページでつながります。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">はじめに、詳細ページを開く</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              一覧と詳細の2つの画面が、作品の<code>id</code>でつながっています。URL欄の変わり方を見ながら、詳細ページを仕上げます。
            </p>
            <ReactLab sample={PORTFOLIO_DETAIL} />
          </section>

          {/* プロジェクト詳細ページ */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">プロジェクト詳細ページ</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              <code>useParams</code> でURLからプロジェクトIDを取得し、データを表示する詳細ページです。
              <StepLink to="/react/practice-app/routing" />で学んだ動的ルーティングを使います。
            </p>

            <CodeBlock
              language="tsx"
              title="src/pages/ProjectDetail.tsx"
              showLineNumbers
              code={`import { useParams, Link } from 'react-router';
import { projects } from '../data/projects';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const project = projects.find((p) => p.id === id);

  // プロジェクトが見つからない場合
  if (!project) {
    return (
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          プロジェクトが見つかりません
        </h1>
        <Link to="/projects" className="text-blue-600 hover:underline">
          一覧に戻る
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-16">
      {/* パンくずナビ */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-8">
        <Link to="/" className="hover:text-gray-700 dark:hover:text-gray-300">
          ホーム
        </Link>
        <span>/</span>
        <Link to="/projects" className="hover:text-gray-700 dark:hover:text-gray-300">
          プロジェクト
        </Link>
        <span>/</span>
        <span className="text-gray-900 dark:text-white">{project.title}</span>
      </nav>

      {/* メイン画像 */}
      <div className="aspect-video rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 mb-8">
        <img
          src={project.thumbnail}
          alt={project.title}
          className="w-full h-full object-cover"
        />
      </div>

      {/* タイトルと基本情報 */}
      <div className="mb-8">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <span className="text-sm text-gray-500">{project.year}</span>
          <span className="text-sm px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full">
            {project.category}
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
          {project.title}
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed">
          {project.description}
        </p>
      </div>

      {/* 使用技術 */}
      <div className="flex flex-wrap gap-2 mb-8">
        {project.tags.map((tag) => (
          <span
            key={tag}
            className="px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full text-sm"
          >
            {tag}
          </span>
        ))}
      </div>

      {/* 詳細: 課題・解決策・結果 */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-xl">
          <h3 className="font-bold text-gray-900 dark:text-white mb-2">課題</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {project.details.challenge}
          </p>
        </div>
        <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-xl">
          <h3 className="font-bold text-gray-900 dark:text-white mb-2">解決策</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {project.details.solution}
          </p>
        </div>
        <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-xl">
          <h3 className="font-bold text-gray-900 dark:text-white mb-2">結果</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {project.details.result}
          </p>
        </div>
      </div>

      {/* リンク */}
      <div className="flex flex-wrap gap-4">
        {project.links.demo && (
          <a
            href={project.links.demo}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            デモを見る
          </a>
        )}
        {project.links.github && (
          <a
            href={project.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            GitHub
          </a>
        )}
        {project.links.figma && (
          <a
            href={project.links.figma}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Figma
          </a>
        )}
      </div>
    </div>
  );
}`}
            />
          </section>

          {/* お問い合わせフォーム */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">お問い合わせフォーム</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              <StepLink to="/react/state-events/forms" />で学んだ知識を使い、バリデーション付きのお問い合わせフォームを作ります。
              状態管理とイベント処理の総復習です。
            </p>

            <CodeBlock
              language="tsx"
              title="src/pages/Contact.tsx"
              showLineNumbers
              code={`import { useState } from 'react';
import type { ContactForm } from '../types';

const initialForm: ContactForm = {
  name: '',
  email: '',
  subject: '',
  message: '',
};

export default function Contact() {
  const [form, setForm] = useState<ContactForm>(initialForm);
  const [errors, setErrors] = useState<Partial<ContactForm>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // バリデーション
  const validate = (): boolean => {
    const newErrors: Partial<ContactForm> = {};

    if (!form.name.trim()) {
      newErrors.name = 'お名前を入力してください';
    }
    if (!form.email.trim()) {
      newErrors.email = 'メールアドレスを入力してください';
    } else if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(form.email)) {
      newErrors.email = '正しいメールアドレスを入力してください';
    }
    if (!form.subject.trim()) {
      newErrors.subject = '件名を入力してください';
    }
    if (!form.message.trim()) {
      newErrors.message = 'メッセージを入力してください';
    } else if (form.message.length < 10) {
      newErrors.message = '10文字以上入力してください';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 入力ハンドラー
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // 入力時にエラーをクリア
    if (errors[name as keyof ContactForm]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  // 送信ハンドラー
  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    // API送信をシミュレート
    await new Promise((resolve) => setTimeout(resolve, 1500));

    setIsSubmitting(false);
    setIsSuccess(true);
    setForm(initialForm);
  };

  // 送信成功画面
  if (isSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-16 text-center">
        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="text-3xl">✓</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          送信完了しました
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          お問い合わせありがとうございます。2営業日以内にご返信いたします。
        </p>
        <button
          onClick={() => setIsSuccess(false)}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          新しいメッセージを送る
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-16">
      <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
        お問い合わせ
      </h1>
      <p className="text-gray-600 dark:text-gray-400 mb-8">
        お仕事のご依頼やご質問は、以下のフォームからお気軽にどうぞ。
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 名前 */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            お名前 *
          </label>
          <input
            id="name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            className={\`w-full px-4 py-2.5 rounded-lg border \${
              errors.name
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'
            } bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 transition-colors\`}
            placeholder="田中 花子"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-500">{errors.name}</p>
          )}
        </div>

        {/* メール */}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            メールアドレス *
          </label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            className={\`w-full px-4 py-2.5 rounded-lg border \${
              errors.email
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'
            } bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 transition-colors\`}
            placeholder="tanaka@example.com"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-500">{errors.email}</p>
          )}
        </div>

        {/* 件名 */}
        <div>
          <label htmlFor="subject" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            件名 *
          </label>
          <input
            id="subject"
            name="subject"
            type="text"
            value={form.subject}
            onChange={handleChange}
            className={\`w-full px-4 py-2.5 rounded-lg border \${
              errors.subject
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'
            } bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 transition-colors\`}
            placeholder="Webサイト制作のご相談"
          />
          {errors.subject && (
            <p className="mt-1 text-sm text-red-500">{errors.subject}</p>
          )}
        </div>

        {/* メッセージ */}
        <div>
          <label htmlFor="message" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            メッセージ *
          </label>
          <textarea
            id="message"
            name="message"
            value={form.message}
            onChange={handleChange}
            rows={6}
            className={\`w-full px-4 py-2.5 rounded-lg border \${
              errors.message
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'
            } bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 transition-colors resize-none\`}
            placeholder="ご依頼内容やご質問をお書きください..."
          />
          {errors.message && (
            <p className="mt-1 text-sm text-red-500">{errors.message}</p>
          )}
          <p className="mt-1 text-xs text-gray-400">
            {form.message.length} / 1000文字
          </p>
        </div>

        {/* 送信ボタン */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
        >
          {isSubmitting ? '送信中...' : '送信する'}
        </button>
      </form>
    </div>
  );
}`}
            />

            <InfoBox type="info" title="フォームバリデーションの設計">
              <p>
                バリデーションは「送信時」に全項目をチェックし、「入力時」にはそのフィールドのエラーだけをクリアしています。
                これにより、ユーザーが入力を修正するとすぐにエラーが消える自然なUXが実現できます。
                実際のプロジェクトでは <code>react-hook-form</code> + <code>zod</code> の組み合わせが定番です。
              </p>
            </InfoBox>
          </section>

          <section>
            <ReactLab sample={PORTFOLIO_CONTACT} />
          </section>

          {/* レスポンシブデザイン */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">レスポンシブ対応のポイント</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              <StepLink to="/react/tailwind/responsive-dark" />で学んだ知識を使い、
              ポートフォリオサイト全体をモバイル対応にしましょう。
            </p>

            <CodeBlock
              language="tsx"
              title="レスポンシブ対応のパターン集"
              showLineNumbers
              code={`{/* パターン1: グリッドのレスポンシブ切り替え */}
{/* モバイル: 1列 → タブレット: 2列 → デスクトップ: 3列 */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {projects.map((project) => (
    <ProjectCard key={project.id} project={project} />
  ))}
</div>

{/* パターン2: フレックスの方向切り替え */}
{/* モバイル: 縦並び → デスクトップ: 横並び */}
<div className="flex flex-col md:flex-row gap-8 items-center">
  <div className="w-full md:w-1/2">
    <img src="..." alt="..." className="rounded-xl" />
  </div>
  <div className="w-full md:w-1/2">
    <h2>テキストコンテンツ</h2>
  </div>
</div>

{/* パターン3: 文字サイズのレスポンシブ */}
<h1 className="text-3xl md:text-5xl lg:text-6xl font-bold">
  見出しテキスト
</h1>

{/* パターン4: パディングのレスポンシブ */}
<div className="px-4 md:px-8 py-12 md:py-20">
  コンテンツ
</div>

{/* パターン5: モバイルでは非表示 */}
<span className="hidden md:inline">
  デスクトップ専用テキスト
</span>

{/* パターン6: モバイルのみ表示 */}
<button className="md:hidden">
  モバイルメニュー
</button>`}
            />

            <InfoBox type="warning" title="モバイルファーストを忘れずに">
              <p>
                Tailwind CSSはモバイルファースト設計です。クラス名をそのまま書くとモバイル向けになり、
                <code>md:</code> や <code>lg:</code> で大きい画面の表示を上書きします。
                デザインは必ずモバイル画面から確認しましょう。Chrome DevToolsの
                デバイスモードで実機に近い確認ができます。
              </p>
            </InfoBox>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">確かめる</h2>
            <Quiz
              question="見出しに「text-3xl md:text-5xl」のクラスを付けて、幅390pxのスマートフォンで開きました。どの大きさで出ますか？"
              options={[
                { label: 'text-3xl', correct: true },
                { label: 'text-5xl' },
                { label: '2つの中間の大きさ' },
                { label: '何も指定していないときの大きさ' },
              ]}
              explanation="何も付いていないクラスは、すべての幅で効きます。md:の付いたクラスは、幅が768px以上のときに上書きします。先にスマートフォンの見た目を書き、広い画面の分だけを足します。"
            />
          </section>

          {/* 仕上げとデプロイ準備 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">仕上げとデプロイ準備</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              最後に、メタデータの設定、パフォーマンス最適化、ダークモード対応など、
              公開前の仕上げ作業を行いましょう。
            </p>

            <CodeBlock
              language="html"
              title="index.html — メタデータの設定"
              showLineNumbers
              code={`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />

  <!-- 基本メタデータ -->
  <title>山田太郎 | UI/UXデザイナー & フロントエンドエンジニア</title>
  <meta name="description" content="UI/UXデザインとフロントエンド開発のポートフォリオサイトです。" />

  <!-- OGP（SNSシェア時の表示） -->
  <meta property="og:title" content="山田太郎 | ポートフォリオ" />
  <meta property="og:description" content="デザインとコードで、使いやすく美しいプロダクトを作ります。" />
  <meta property="og:image" content="https://example.com/og-image.jpg" />
  <meta property="og:url" content="https://example.com" />
  <meta property="og:type" content="website" />

  <!-- Twitterカード -->
  <meta name="twitter:card" content="summary_large_image" />

  <!-- ファビコン -->
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.tsx"></script>
</body>
</html>`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="tsx"
              title="パフォーマンス最適化 — ページの遅延読み込み"
              showLineNumbers
              code={`import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router';
import Layout from './components/layout/Layout';

// 遅延読み込み（必要になったときに初めて読み込む）
const Home = lazy(() => import('./pages/Home'));
const ProjectList = lazy(() => import('./pages/ProjectList'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const Contact = lazy(() => import('./pages/Contact'));

// ローディング表示
function Loading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<ProjectList />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/contact" element={<Contact />} />
        </Route>
      </Routes>
    </Suspense>
  );
}`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="css"
              title="src/index.css — dark:をクラスで切り替える設定"
              code={`@import "tailwindcss";

/* この行が無いと、dark:はOSの設定に従い、ボタンでは切り替わらない */
@custom-variant dark (&:where(.dark, .dark *));`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="tsx"
              title="ダークモード対応のトグルボタン"
              showLineNumbers
              code={`import { useState, useEffect } from 'react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => {
    // ローカルストレージから設定を復元
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    // OSの設定に従う
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    // html要素にdarkクラスを付け外し
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark(!isDark)}
      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      aria-label="テーマを切り替え"
    >
      {isDark ? '☀️' : '🌙'}
    </button>
  );
}`}
            />

            <div className="mt-4" />

            <CodeBlock
              language="bash"
              title="ビルドとデプロイ"
              code={`# プロダクションビルド
pnpm build

# ビルド結果をプレビュー
pnpm preview

# Vercelにデプロイ（Vercel CLIを使う場合）
npx vercel

# Netlifyにデプロイ
npx netlify deploy --prod --dir dist`}
            />

            <InfoBox type="success" title="ポートフォリオサイト制作の完了">
              <p>
                Reactの基本から始めて、状態管理、フック、スタイリング、API連携、ルーティングを使い、
                1つのポートフォリオサイトができました。
                作品が増えたら、src/data/projects.tsに1件ずつ足すと、一覧と詳細ページの両方に出ます。
              </p>
            </InfoBox>
          </section>

          {/* 次のステップ */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">この先の学習ロードマップ</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              このマニュアルでReactの基礎は身につきました。ここからさらにステップアップするための
              ロードマップをご紹介します。
            </p>

            <CodeBlock
              language="text"
              title="学習ロードマップ"
              code={`[完了] 基礎編
  ├── Reactの基本（JSX, コンポーネント, Props）
  ├── 状態管理とイベント（useState, フォーム）
  ├── フック（useEffect, useContext, useReducer, useMemo, カスタムフック）
  └── スタイリング（CSS, CSS-in-JS, Tailwind CSS, MUI）

[完了] 実践編
  ├── API連携（fetch, axios）
  ├── ルーティング（React Router）
  └── ポートフォリオサイト制作

[次の目標] 応用編
  ├── Next.js — サーバーサイドレンダリング、ファイルベースルーティング
  ├── テスト — Vitest, React Testing Library
  ├── 状態管理ライブラリ — Zustand, Jotai, TanStack Query
  ├── フォームライブラリ — React Hook Form + Zod
  ├── アニメーション — Framer Motion
  └── デプロイ・CI/CD — Vercel, GitHub Actions

[将来的に] 発展編
  ├── TypeScriptの高度な型活用
  ├── アクセシビリティ（WCAG, ARIA）
  ├── パフォーマンス最適化（Lighthouse, Core Web Vitals）
  ├── デザインシステム構築
  └── モノレポ・マイクロフロントエンド`}
            />

            <InfoBox type="success" title="実践アプリ制作の完了">
              <p>
                ここまでで、Reactの基礎からポートフォリオサイト制作までを一通り体験できました。
                デザイナーとしての強みを活かしながら、Reactでのフロントエンド開発ができるようになっています。
                学んだことを実際のプロジェクトで使い、アウトプットを続けることが一番の上達法です。
                このあとはAPI設計やNext.jsのパートに進みます。いつでも戻ってきて、復習してください。
              </p>
            </InfoBox>
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: 'Vite公式ドキュメント',
                  url: 'https://vite.dev/guide/',
                  description: 'Viteプロジェクトの作成と設定',
                },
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
