export type ManualId = 'learning' | 'react' | 'git' | 'threejs' | 'p5js' | 'claude-code' | 'ai-ml' | 'ux-design' | 'api' | 'vue' | 'go' | 'rust' | 'laravel-rust' | 'security' | 'infra' | 'devflow';

export interface ManualInfo {
  id: ManualId;
  title: string;
  shortTitle: string;
  description: string;
  icon: string;
  color: string;
}

export interface SectionInfo {
  id: string;
  title: string;
  manualId: ManualId;
  part?: string;
  description?: string;
  colorScheme?: string;
}

export interface PageInfo {
  step: number;
  path: string;
  title: string;
  sectionId: string;
  manualId: ManualId;
}

// ── マニュアル定義 ──

export const manuals: ManualInfo[] = [
  {
    id: 'learning',
    title: '学び方 — 初めての領域との向き合い方',
    shortTitle: '学び方',
    description: '調べ方・一次情報の見分け方・AI との学び方を、手順として扱う',
    icon: '?',
    color: '#84CC16',
  },
  {
    id: 'git',
    title: 'Git / GitHub 入門',
    shortTitle: 'Git',
    description: 'Git・GitHub・AIエージェント連携の学習ガイド',
    icon: 'G',
    color: '#F43F5E',
  },
  {
    id: 'react',
    title: 'React / TypeScript / Next.js 入門',
    shortTitle: 'React',
    description: 'React・TypeScript・Next.js の実践マニュアル',
    icon: 'R',
    color: '#6366F1',
  },
  {
    id: 'claude-code',
    title: 'Claude Code & 開発環境',
    shortTitle: 'Claude Code',
    description: 'Claude Code と AI コーディングエージェント・CI/CD の実践ガイド',
    icon: 'C',
    color: '#8B5CF6',
  },
  {
    id: 'threejs',
    title: 'Three.js / React Three Fiber 入門',
    shortTitle: 'Three.js',
    description: '3Dグラフィックスとインタラクティブ開発',
    icon: '3',
    color: '#14B8A6',
  },
  {
    id: 'p5js',
    title: 'p5.js / ジェネラティブアート入門',
    shortTitle: 'p5.js',
    description: 'コードで絵を描き、動かし、作品として公開するまでを、動くスケッチで学ぶ',
    icon: '*',
    color: '#D946EF',
  },
  {
    id: 'ai-ml',
    title: 'AI / Python / 機械学習',
    shortTitle: 'AI・ML',
    description: 'Python・機械学習・LLM・LMOps の基礎',
    icon: 'A',
    color: '#F59E0B',
  },
  {
    id: 'ux-design',
    title: 'UX デザイン入門',
    shortTitle: 'UX Design',
    description: 'ユーザーリサーチからプロトタイピング・評価まで',
    icon: 'U',
    color: '#EC4899',
  },
  {
    id: 'api',
    title: 'API 設計 / OpenAPI 入門',
    shortTitle: 'API 設計',
    description: 'REST API 設計・OpenAPI/Swagger・API 検証をゼロから学ぶ',
    icon: '{}',
    color: '#10B981',
  },
  {
    id: 'vue',
    title: 'Vue 3 / Nuxt 入門',
    shortTitle: 'Vue / Nuxt',
    description: 'Vue 3・Composition API・Pinia・Nuxt を実践的に学ぶ',
    icon: 'V',
    color: '#42B883',
  },
  {
    id: 'go',
    title: 'Go入門',
    shortTitle: 'Go',
    description: 'お気に入りのサイトの新しい記事を知らせるアプリを作りながら、Goを学ぶ',
    icon: 'Go',
    color: '#00ADD8',
  },
  {
    id: 'rust',
    title: 'Rust入門',
    shortTitle: 'Rust',
    description: '毎月続いている支払いを見つける明細アプリを作りながら、所有権から学ぶ',
    icon: 'Rs',
    color: '#DEA584',
  },
  {
    id: 'laravel-rust',
    title: 'Laravel Rust入門',
    shortTitle: 'Laravel Rust',
    description: 'ベータのLaravel Rustで、業務アプリを1本、Hello Worldから本番まで作る',
    icon: 'LR',
    color: '#F87171',
  },
  {
    id: 'security',
    title: 'Webセキュリティ入門',
    shortTitle: 'セキュリティ',
    description: '模擬環境で攻撃の仕組みを観察し、コードを直してテストで防御を確かめる',
    icon: '⛨',
    color: '#64748B',
  },
  {
    id: 'infra',
    title: 'バックエンド / インフラ / DevOps 入門',
    shortTitle: 'Infra / DevOps',
    description: 'ホスティング・エッジ・BaaS・DB・BFF・CI/CD まで、フロントの先を学ぶ',
    icon: '☁',
    color: '#0EA5E9',
  },
  {
    id: 'devflow',
    title: '開発フロー / チーム / DesignOps 入門',
    shortTitle: '開発フロー',
    description: 'アジャイル・スクラム・DevOps・コードレビュー・DesignOps を学ぶ',
    icon: '⟳',
    color: '#F97316',
  },
];

// ── セクション定義 ──

export const sections: SectionInfo[] = [
  // === 学び方マニュアル ===
  { id: 'learn-approach', title: '向き合い方', manualId: 'learning', description: '初めての領域に入る手順と、理解を自分で確かめる方法' },
  { id: 'learn-sources', title: '情報にたどり着く', manualId: 'learning', description: '一次情報の見分け方・公式の追い方・検索の技術' },
  { id: 'learn-with-ai', title: 'AI と学ぶ', manualId: 'learning', description: '聞き方の型と、AI が間違えるところ' },
  { id: 'learn-habits', title: '続ける', manualId: 'learning', description: '詰まったときの手順と記録の取り方' },

  // === React マニュアル ===
  { id: 'react-intro', title: 'はじめに', manualId: 'react', part: 'react' },
  { id: 'react-basics', title: 'React の基本', manualId: 'react', part: 'react' },
  { id: 'state-events', title: '状態管理とイベント', manualId: 'react', part: 'react' },
  { id: 'hooks-deep', title: 'Hooks 深掘り', manualId: 'react', part: 'react' },
  { id: 'react19', title: 'React 19 新機能', manualId: 'react', part: 'react' },
  { id: 'css-basics', title: 'CSS スタイリング基礎', manualId: 'react', part: 'react' },
  { id: 'tailwind', title: 'Tailwind CSS', manualId: 'react', part: 'react' },
  { id: 'mui', title: 'MUI (Material UI)', manualId: 'react', part: 'react' },
  { id: 'practice-app', title: '実践アプリ制作', manualId: 'react', part: 'react' },
  { id: 'api-design', title: '本格 API 連携', manualId: 'react', part: 'react' },
  { id: 'nextjs-basics', title: 'Next.js 基礎', manualId: 'react', part: 'nextjs' },
  { id: 'nextjs-server', title: 'Server / Client Components', manualId: 'react', part: 'nextjs' },
  { id: 'nextjs-practice', title: 'Next.js 実践', manualId: 'react', part: 'nextjs' },
  { id: 'nextjs-advanced', title: 'Next.js 15 / 16新機能', manualId: 'react', part: 'nextjs' },
  { id: 'nextjs-css', title: 'Next.js + CSS 統合', manualId: 'react', part: 'nextjs' },
  { id: 'deploy', title: 'デプロイと総まとめ', manualId: 'react', part: 'nextjs' },
  { id: 'storybook', title: 'Storybook', manualId: 'react', part: 'storybook' },
  { id: 'architecture', title: 'アーキテクチャとデザインシステム', manualId: 'react', part: 'architecture' },
  { id: 'css-layout', title: 'CSS レイアウト実践', manualId: 'react', part: 'quality' },
  { id: 'ui-patterns', title: 'UI コンポーネント設計', manualId: 'react', part: 'quality' },
  { id: 'accessibility', title: 'アクセシビリティ実践', manualId: 'react', part: 'quality' },
  { id: 'web-quality', title: 'Web 品質と技術倫理', manualId: 'react', part: 'quality' },
  { id: 'design-tokens', title: 'デザイントークンとダークモード', manualId: 'react', part: 'quality' },
  { id: 'cdd-flow', title: 'コンポーネント駆動開発', manualId: 'react', part: 'quality' },
  { id: 'testing', title: 'テスト戦略', manualId: 'react', part: 'quality' },

  // === Git マニュアル ===
  { id: 'git-intro', title: 'はじめに', manualId: 'git' },
  { id: 'environment', title: '環境準備', manualId: 'git' },
  { id: 'github-basics', title: 'GitHub 基礎', manualId: 'git' },
  { id: 'markdown-prompt', title: 'Markdown/プロンプト', manualId: 'git' },
  { id: 'git-workflow', title: 'Git ワークフロー実践', manualId: 'git' },
  { id: 'github-actions', title: 'GitHub Actions / CI/CD', manualId: 'git' },
  { id: 'flow-automation', title: 'フロー自動化とガバナンス', manualId: 'git' },
  { id: 'react-practice', title: 'React 実践', manualId: 'git' },
  { id: 'advanced-setup', title: '実践的な環境構築', manualId: 'git' },
  { id: 'ai-agent', title: 'AI エージェント連携', manualId: 'git' },

  // === Three.js マニュアル ===
  { id: 'threejs-intro', title: 'はじめに', manualId: 'threejs' },
  { id: 'basics', title: '基礎編', manualId: 'threejs' },
  { id: 'applied', title: '応用編', manualId: 'threejs' },
  { id: 'practical', title: '実践編', manualId: 'threejs' },
  { id: 'game-dev', title: '開発編', manualId: 'threejs' },
  { id: 'dataviz', title: 'データ可視化編', manualId: 'threejs' },
  { id: 'ocean', title: '海のシェーダー編', manualId: 'threejs' },
  { id: 'modeling', title: '模型づくり編', manualId: 'threejs' },

  // === Claude Code マニュアル ===
  { id: 'getting-started', title: 'はじめに', manualId: 'claude-code', part: 'basic', colorScheme: 'claude', description: 'ガイドの目的と前提条件' },
  { id: 'claude-intro', title: 'Claude Code 導入', manualId: 'claude-code', part: 'basic', colorScheme: 'claude', description: 'インストールと初期設定' },
  { id: 'claude-core', title: 'Claude Code コア機能', manualId: 'claude-code', part: 'basic', colorScheme: 'claude', description: 'ワークフロー・コンテキスト・権限・モデル選択' },
  // 「Claude の挙動を自分で決める道具」は 1 か所にまとめる。以前は CLAUDE.md が
  // コア機能、Skills と Subagents が拡張、Hooks の詳細だけ発展編、と 3 か所に散っていた。
  { id: 'agent-extensions', title: 'Claude Code の構成要素', manualId: 'claude-code', part: 'basic', colorScheme: 'claude', description: 'CLAUDE.md・Skills・コマンド・Hooks・Subagents・プラグイン' },
  { id: 'mcp', title: 'MCP連携', manualId: 'claude-code', part: 'basic', colorScheme: 'claude', description: 'Model Context Protocol の活用' },
  // AI 向けの指示ファイルは種類が増えた。個別解説の前に一覧で効きどころを比べられるようにする。
  { id: 'agent-files', title: 'AI 向けファイルの使い分け', manualId: 'claude-code', part: 'basic', colorScheme: 'claude', description: 'CLAUDE.md / AGENTS.md / ARCHITECTURE.md / DESIGN.md の役割と効きどころ' },
  { id: 'ai-coding-agents', title: 'AI コーディングエージェント', manualId: 'claude-code', part: 'basic', colorScheme: 'claude', description: '主要 AI CLI/エージェントの比較と使い分け' },
  { id: 'reference', title: 'リファレンス', manualId: 'claude-code', part: 'basic', colorScheme: 'claude', description: 'コマンド・設定リファレンス' },
  { id: 'best-practices', title: 'ベストプラクティス', manualId: 'claude-code', part: 'advanced', colorScheme: 'claude', description: 'ハーネス設計・検証・仕様駆動開発' },
  { id: 'cicd-headless', title: 'CI/CD とヘッドレス運用', manualId: 'claude-code', part: 'advanced', colorScheme: 'claude', description: 'ヘッドレスモード・GitHub Actions 連携' },
  { id: 'ide-agent-teams', title: 'IDE連携とエージェント協調', manualId: 'claude-code', part: 'advanced', colorScheme: 'claude', description: 'VS Code・JetBrains・マルチエージェント' },

  // === AI / Python / 機械学習マニュアル ===
  { id: 'ai-ml-intro', title: 'はじめに', manualId: 'ai-ml' },
  { id: 'ai-overview', title: 'AI 概論', manualId: 'ai-ml' },
  { id: 'python-ml', title: 'Python for ML', manualId: 'ai-ml' },
  { id: 'ml-fundamentals', title: '機械学習の基礎', manualId: 'ai-ml' },
  { id: 'lmops', title: 'LMOps', manualId: 'ai-ml' },
  { id: 'jev', title: 'Jev / System One', manualId: 'ai-ml', description: '文章を生成せず、型付きの質問に確率で答えるモデルを、環境構築から応用まで扱う' },

  // === UX デザインマニュアル ===
  { id: 'ux-intro', title: 'はじめに', manualId: 'ux-design' },
  { id: 'ux-foundations', title: 'UX の基礎', manualId: 'ux-design' },
  { id: 'research', title: 'ユーザーリサーチ', manualId: 'ux-design' },
  { id: 'ia-wireframe', title: 'IA とワイヤーフレーム', manualId: 'ux-design' },
  { id: 'ui-design', title: 'UI デザイン', manualId: 'ux-design' },
  { id: 'prototyping', title: 'プロトタイピング', manualId: 'ux-design' },
  { id: 'for-designers', title: 'デザイナーのためのトークンとコンポーネント', manualId: 'ux-design' },
  { id: 'evaluation', title: '評価と改善', manualId: 'ux-design' },

  // === API 設計マニュアル ===
  { id: 'api-intro', title: 'はじめに', manualId: 'api' },
  { id: 'api-basics', title: 'API の基礎', manualId: 'api' },
  { id: 'data-modeling', title: 'データモデリングと設計フロー', manualId: 'api' },
  { id: 'rest-design', title: 'REST API 設計', manualId: 'api' },
  { id: 'openapi', title: 'OpenAPI / Swagger', manualId: 'api' },
  { id: 'api-build', title: 'API 構築実践', manualId: 'api' },
  { id: 'api-quality', title: 'API 検証と品質', manualId: 'api' },
  { id: 'api-collaboration', title: '設計と協業', manualId: 'api' },
  { id: 'api-practice', title: 'フロントエンド実践', manualId: 'api' },
  { id: 'api-advanced', title: '発展', manualId: 'api' },

  // === Vue / Nuxt マニュアル ===
  { id: 'vue-intro', title: 'はじめに', manualId: 'vue' },
  { id: 'vue-basics', title: 'Vue の基礎', manualId: 'vue' },
  { id: 'composition', title: 'Composition API', manualId: 'vue' },
  { id: 'state-routing', title: '状態管理とルーティング', manualId: 'vue' },
  { id: 'vue-styling', title: 'スタイリングと UI', manualId: 'vue' },
  { id: 'nuxt-basics', title: 'Nuxt 基礎', manualId: 'vue' },
  { id: 'nuxt-server', title: 'Nuxt サーバーと実践', manualId: 'vue' },
  { id: 'vue-advanced', title: '最新と総まとめ', manualId: 'vue' },

  // === Goマニュアル ===
  { id: 'go-intro', title: 'はじめに', manualId: 'go' },
  { id: 'go-basics', title: 'お気に入りを読む', manualId: 'go', description: 'Goを自分のPCに入れ、サイトの一覧を読んで、新しい記事を選ぶ' },
  { id: 'go-feed', title: 'フィードを読む', manualId: 'go', description: 'サイトが配る記事の一覧を、題名・URL・日時を持つ型にする' },
  { id: 'go-fetch', title: 'サイトへ取りに行く', manualId: 'go', description: '本物のサイトを、同時に、待ちすぎずに確かめる' },
  { id: 'go-keep', title: '覚えて、確かめる', manualId: 'go', description: '前回から増えた記事だけを出し、決めたことをテストで守る' },
  { id: 'go-screen', title: '画面と通知', manualId: 'go', description: 'ブラウザで操作できるようにして、増えたら通知する' },
  { id: 'go-finish', title: '毎日使える形にする', manualId: 'go', description: '1つのファイルにして自動で動かし、サイトを足しやすくする' },

  // === Rustマニュアル ===
  { id: 'rust-intro', title: 'はじめに', manualId: 'rust' },
  { id: 'rust-ownership', title: '所有権', manualId: 'rust', description: '1つの明細を、いくつもの集計で使い回せるようにする' },
  { id: 'rust-model', title: '明細を表す', manualId: 'rust', description: 'CSVの1行を、月・店名・金額を持つ型にする' },
  { id: 'rust-errors', title: '読めない行に備える', manualId: 'rust', description: '崩れた行があっても止まらず、自分の明細を読む' },
  { id: 'rust-summary', title: '集計する', manualId: 'rust', description: '月と店の合計と、毎月続いている支払いを出す' },
  { id: 'rust-web', title: '画面につなぐ', manualId: 'rust', description: 'ブラウザで動くアプリにして、自分のURLで公開する' },

  // === Laravel Rustマニュアル ===
  { id: 'lr-intro', title: 'はじめに', manualId: 'laravel-rust' },
  { id: 'lr-build', title: '業務アプリを作る', manualId: 'laravel-rust' },

  // === Webセキュリティマニュアル ===
  { id: 'sec-intro', title: 'はじめに', manualId: 'security', description: '全体像・用語・法律と倫理' },
  { id: 'sec-basics', title: 'Webの仕組みと境界', manualId: 'security', description: 'HTTP・Cookie・セッション・オリジンとサイト' },
  { id: 'sec-injection', title: '入力が命令になる', manualId: 'security', description: 'SQL・HTML・OSコマンドへの注入' },
  { id: 'sec-access', title: '境界を越える', manualId: 'security', description: '認可の欠落・パストラバーサル・CSRF・SSRF' },
  { id: 'sec-auth', title: '認証とセッション', manualId: 'security', description: 'セッション管理・トークン・パスワードの保存' },
  { id: 'sec-ops', title: '作る過程と運用', manualId: 'security', description: '依存関係・AI・ログと例外・設計から運用まで' },

  // === p5.jsマニュアル ===
  { id: 'p5-intro', title: 'はじめに', manualId: 'p5js' },
  { id: 'p5-basics', title: '描いて動かす', manualId: 'p5js' },
  { id: 'p5-math', title: '数学で描く', manualId: 'p5js' },
  { id: 'p5-random', title: '偶然を設計する', manualId: 'p5js' },
  { id: 'p5-media', title: 'メディアを素材にする', manualId: 'p5js' },
  { id: 'p5-systems', title: '生成のアルゴリズム', manualId: 'p5js' },
  { id: 'p5-3d', title: '3D表現', manualId: 'p5js' },
  { id: 'p5-game', title: 'ゲームを作る', manualId: 'p5js' },
  { id: 'p5-lab', title: '研究の現場を再現する', manualId: 'p5js' },
  { id: 'p5-publish', title: '作品を世に出す', manualId: 'p5js' },

  // === バックエンド / インフラ / DevOps マニュアル ===
  { id: 'infra-intro', title: 'はじめに', manualId: 'infra' },
  { id: 'infra-foundations', title: 'インフラの全体像', manualId: 'infra' },
  { id: 'hosting', title: 'ホスティングとデプロイ', manualId: 'infra' },
  { id: 'edge-cdn', title: 'エッジと CDN', manualId: 'infra' },
  { id: 'baas', title: 'BaaS（Supabase / Firebase）', manualId: 'infra' },
  { id: 'database', title: 'データベース', manualId: 'infra' },
  { id: 'bff-backend', title: 'BFF とバックエンド設計', manualId: 'infra' },
  { id: 'devops-cicd', title: 'CI/CD と IaC', manualId: 'infra' },
  { id: 'observability', title: '可観測性と運用', manualId: 'infra' },
  { id: 'aws', title: 'AWS 実践入門', manualId: 'infra' },

  // === 開発フロー / チーム / DesignOps マニュアル ===
  { id: 'devflow-intro', title: 'はじめに', manualId: 'devflow' },
  { id: 'agile-scrum', title: 'アジャイルとスクラム', manualId: 'devflow' },
  { id: 'project-mgmt', title: 'プロジェクトマネジメント', manualId: 'devflow' },
  { id: 'devops-flow', title: 'DevOps とデリバリー', manualId: 'devflow' },
  { id: 'code-review', title: 'コードレビュー', manualId: 'devflow' },
  { id: 'designops', title: 'DesignOps とデザインフロー', manualId: 'devflow' },
  { id: 'team-quality', title: 'チーム品質とコラボレーション', manualId: 'devflow' },
];

// ── ページ定義 ──

export const pages: PageInfo[] = [
  // === 学び方マニュアル ===
  { step: 1, path: '/learning', title: 'このコースについて', sectionId: 'learn-approach', manualId: 'learning' },
  { step: 2, path: '/learning/approach/first-encounter', title: '初めての領域に入る手順', sectionId: 'learn-approach', manualId: 'learning' },
  { step: 3, path: '/learning/approach/principles-first', title: '原理原則から入る', sectionId: 'learn-approach', manualId: 'learning' },
  { step: 4, path: '/learning/approach/knowing-you-know', title: '「わかったつもり」を見つける', sectionId: 'learn-approach', manualId: 'learning' },
  { step: 5, path: '/learning/sources/primary-sources', title: '一次情報の見分け方', sectionId: 'learn-sources', manualId: 'learning' },
  { step: 6, path: '/learning/sources/official-catchup', title: '公式から変化を追う', sectionId: 'learn-sources', manualId: 'learning' },
  { step: 7, path: '/learning/sources/search-technique', title: '検索の技術', sectionId: 'learn-sources', manualId: 'learning' },
  { step: 8, path: '/learning/with-ai/how-to-ask', title: 'AI への聞き方', sectionId: 'learn-with-ai', manualId: 'learning' },
  { step: 9, path: '/learning/with-ai/where-ai-fails', title: 'AI が間違えるところ', sectionId: 'learn-with-ai', manualId: 'learning' },
  { step: 10, path: '/learning/habits/when-stuck', title: '詰まったときの手順', sectionId: 'learn-habits', manualId: 'learning' },

  // ===========================
  // React マニュアル (77ページ)
  // ===========================
  { step: 1, path: '/react', title: 'このマニュアルについて', sectionId: 'react-intro', manualId: 'react' },
  { step: 2, path: '/react/intro/setup', title: '環境構築', sectionId: 'react-intro', manualId: 'react' },
  { step: 3, path: '/react/react-basics/hello-react', title: 'Hello React', sectionId: 'react-basics', manualId: 'react' },
  { step: 4, path: '/react/react-basics/jsx', title: 'JSX を理解する', sectionId: 'react-basics', manualId: 'react' },
  { step: 5, path: '/react/react-basics/components', title: 'コンポーネント', sectionId: 'react-basics', manualId: 'react' },
  { step: 6, path: '/react/react-basics/props', title: 'Props', sectionId: 'react-basics', manualId: 'react' },
  { step: 7, path: '/react/react-basics/typescript', title: 'TypeScript で型をつける', sectionId: 'react-basics', manualId: 'react' },
  { step: 8, path: '/react/state-events/use-state', title: 'useState', sectionId: 'state-events', manualId: 'react' },
  { step: 9, path: '/react/state-events/events', title: 'イベントハンドリング', sectionId: 'state-events', manualId: 'react' },
  { step: 10, path: '/react/state-events/conditional-list', title: '条件分岐とリスト表示', sectionId: 'state-events', manualId: 'react' },
  { step: 11, path: '/react/state-events/forms', title: 'フォーム入門', sectionId: 'state-events', manualId: 'react' },
  { step: 12, path: '/react/hooks-deep/use-effect', title: 'useEffect', sectionId: 'hooks-deep', manualId: 'react' },
  { step: 13, path: '/react/hooks-deep/use-context', title: 'useContext', sectionId: 'hooks-deep', manualId: 'react' },
  { step: 14, path: '/react/hooks-deep/use-reducer', title: 'useReducer', sectionId: 'hooks-deep', manualId: 'react' },
  { step: 15, path: '/react/hooks-deep/memo-callback', title: 'useMemo / useCallback', sectionId: 'hooks-deep', manualId: 'react' },
  { step: 16, path: '/react/hooks-deep/custom-hooks', title: 'カスタム Hooks', sectionId: 'hooks-deep', manualId: 'react' },
  { step: 17, path: '/react/react19/hooks', title: 'React 19 の新しい Hooks', sectionId: 'react19', manualId: 'react' },
  { step: 18, path: '/react/react19/features', title: 'React 19 の新機能', sectionId: 'react19', manualId: 'react' },
  { step: 19, path: '/react/react19/upgrade', title: 'React 19 アップグレードガイド', sectionId: 'react19', manualId: 'react' },
  { step: 20, path: '/react/css-basics/plain-css', title: 'プレーン CSS と CSS Modules', sectionId: 'css-basics', manualId: 'react' },
  { step: 21, path: '/react/css-basics/css-in-js', title: 'CSS-in-JS の考え方', sectionId: 'css-basics', manualId: 'react' },
  { step: 22, path: '/react/css-basics/styled-components', title: 'styled-components', sectionId: 'css-basics', manualId: 'react' },
  { step: 23, path: '/react/css-basics/emotion', title: 'Emotion', sectionId: 'css-basics', manualId: 'react' },
  { step: 24, path: '/react/css-basics/css-patterns', title: 'CSS 設計パターン', sectionId: 'css-basics', manualId: 'react' },
  { step: 25, path: '/react/tailwind/intro', title: 'Tailwind CSS 入門', sectionId: 'tailwind', manualId: 'react' },
  { step: 26, path: '/react/tailwind/responsive-dark', title: 'レスポンシブとダークモード', sectionId: 'tailwind', manualId: 'react' },
  { step: 27, path: '/react/tailwind/shadcn', title: 'shadcn/ui', sectionId: 'tailwind', manualId: 'react' },
  { step: 28, path: '/react/mui/intro', title: 'MUI 入門', sectionId: 'mui', manualId: 'react' },
  { step: 29, path: '/react/mui/components', title: 'MUI コンポーネント活用', sectionId: 'mui', manualId: 'react' },
  { step: 30, path: '/react/mui/customization', title: 'MUI カスタマイズ', sectionId: 'mui', manualId: 'react' },
  { step: 31, path: '/react/practice-app/api', title: 'API 連携', sectionId: 'practice-app', manualId: 'react' },
  { step: 32, path: '/react/practice-app/routing', title: 'React Router', sectionId: 'practice-app', manualId: 'react' },
  { step: 33, path: '/react/practice-app/portfolio', title: 'ポートフォリオ① 設計とレイアウト', sectionId: 'practice-app', manualId: 'react' },
  { step: 34, path: '/react/practice-app/portfolio-sections', title: 'ポートフォリオ② トップページを組み立てる', sectionId: 'practice-app', manualId: 'react' },
  { step: 35, path: '/react/practice-app/portfolio-finish', title: 'ポートフォリオ③ 詳細ページ・フォームと仕上げ', sectionId: 'practice-app', manualId: 'react' },
  { step: 36, path: '/react/api-design/graphql', title: 'GraphQL入門', sectionId: 'api-design', manualId: 'react' },
  { step: 37, path: '/react/api-design/openapi-swagger', title: 'OpenAPI / Swagger', sectionId: 'api-design', manualId: 'react' },
  { step: 38, path: '/react/nextjs-basics/what-is-nextjs', title: 'Next.jsとは', sectionId: 'nextjs-basics', manualId: 'react' },
  { step: 39, path: '/react/nextjs-basics/project-setup', title: 'Next.jsプロジェクト作成', sectionId: 'nextjs-basics', manualId: 'react' },
  { step: 40, path: '/react/nextjs-basics/routing', title: 'ページとルーティング', sectionId: 'nextjs-basics', manualId: 'react' },
  { step: 41, path: '/react/nextjs-basics/layout', title: 'レイアウトとナビゲーション', sectionId: 'nextjs-basics', manualId: 'react' },
  { step: 42, path: '/react/nextjs-server/rsc', title: 'Server Components', sectionId: 'nextjs-server', manualId: 'react' },
  { step: 43, path: '/react/nextjs-server/client', title: 'Client Components', sectionId: 'nextjs-server', manualId: 'react' },
  { step: 44, path: '/react/nextjs-server/data-fetching', title: 'データフェッチング', sectionId: 'nextjs-server', manualId: 'react' },
  { step: 45, path: '/react/nextjs-server/loading-error', title: 'Loading / Error UI', sectionId: 'nextjs-server', manualId: 'react' },
  { step: 46, path: '/react/nextjs-practice/route-handlers', title: 'Route Handlers', sectionId: 'nextjs-practice', manualId: 'react' },
  { step: 47, path: '/react/nextjs-practice/server-actions', title: 'Server Actions', sectionId: 'nextjs-practice', manualId: 'react' },
  { step: 48, path: '/react/nextjs-practice/middleware', title: 'ミドルウェアと認証', sectionId: 'nextjs-practice', manualId: 'react' },
  { step: 49, path: '/react/nextjs-practice/optimization', title: '画像最適化とメタデータ', sectionId: 'nextjs-practice', manualId: 'react' },
  { step: 50, path: '/react/nextjs-advanced/next15-features', title: 'Next.js 15の新機能', sectionId: 'nextjs-advanced', manualId: 'react' },
  { step: 51, path: '/react/nextjs-advanced/next16-features', title: 'Next.js 16の新機能', sectionId: 'nextjs-advanced', manualId: 'react' },
  { step: 52, path: '/react/nextjs-advanced/next15-ppr', title: 'Partial Pre-renderingと最新レンダリング', sectionId: 'nextjs-advanced', manualId: 'react' },
  { step: 53, path: '/react/nextjs-css/tailwind-mui', title: 'Next.js × Tailwind / MUI', sectionId: 'nextjs-css', manualId: 'react' },
  { step: 54, path: '/react/nextjs-css/css-modules-sc', title: 'Next.js × CSS Modules / styled-components', sectionId: 'nextjs-css', manualId: 'react' },
  { step: 55, path: '/react/deploy/vercel', title: 'Vercelデプロイ', sectionId: 'deploy', manualId: 'react' },
  { step: 56, path: '/react/deploy/summary', title: '総まとめと次のステップ', sectionId: 'deploy', manualId: 'react' },
  { step: 57, path: '/react/storybook/intro', title: 'Storybookとは', sectionId: 'storybook', manualId: 'react' },
  { step: 58, path: '/react/storybook/setup', title: 'Storybook導入と初期画面', sectionId: 'storybook', manualId: 'react' },
  { step: 59, path: '/react/storybook/structure', title: 'Storyの書き方と構造', sectionId: 'storybook', manualId: 'react' },
  { step: 60, path: '/react/storybook/css', title: 'CSS環境別Storybook表示', sectionId: 'storybook', manualId: 'react' },
  { step: 61, path: '/react/storybook/figma', title: 'Figma連携とChromatic', sectionId: 'storybook', manualId: 'react' },
  { step: 62, path: '/react/storybook/advanced', title: 'Storybook応用とカスタマイズ', sectionId: 'storybook', manualId: 'react' },
  { step: 63, path: '/react/architecture/overview', title: 'React / Next.jsアーキテクチャ総論', sectionId: 'architecture', manualId: 'react' },
  { step: 64, path: '/react/architecture/design-system', title: 'デザインシステムの設計と構築', sectionId: 'architecture', manualId: 'react' },
  { step: 65, path: '/react/architecture/maintenance', title: '長期運用とチーム開発', sectionId: 'architecture', manualId: 'react' },
  { step: 66, path: '/react/css-layout/flexbox', title: 'Flexbox完全ガイド', sectionId: 'css-layout', manualId: 'react' },
  { step: 67, path: '/react/css-layout/grid', title: 'CSS Grid完全ガイド', sectionId: 'css-layout', manualId: 'react' },
  { step: 68, path: '/react/ui-patterns/dialog', title: 'Dialogの設計パターン', sectionId: 'ui-patterns', manualId: 'react' },
  { step: 69, path: '/react/ui-patterns/snackbar', title: 'Snackbar / Toastの設計', sectionId: 'ui-patterns', manualId: 'react' },
  { step: 70, path: '/react/ui-patterns/form-group', title: 'Formグループの構造と課題', sectionId: 'ui-patterns', manualId: 'react' },
  { step: 71, path: '/react/accessibility/semantic-aria', title: 'セマンティックHTMLとARIA', sectionId: 'accessibility', manualId: 'react' },
  { step: 72, path: '/react/accessibility/table-design', title: 'Table設計の全課題', sectionId: 'accessibility', manualId: 'react' },
  { step: 73, path: '/react/accessibility/form-a11y', title: 'Formのアクセシビリティ', sectionId: 'accessibility', manualId: 'react' },
  { step: 74, path: '/react/web-quality/ethics', title: 'ダークパターン回避と技術倫理', sectionId: 'web-quality', manualId: 'react' },
  { step: 75, path: '/react/design-tokens/why-dark-mode', title: 'ダークモードはなぜ必要か', sectionId: 'design-tokens', manualId: 'react' },
  { step: 76, path: '/react/design-tokens/tokens-practice', title: 'デザイントークンの実践', sectionId: 'design-tokens', manualId: 'react' },
  { step: 77, path: '/react/design-tokens/dark-mode-impl', title: 'ダークモードの実装', sectionId: 'design-tokens', manualId: 'react' },
  { step: 78, path: '/react/cdd-flow/component-driven', title: 'コンポーネント駆動開発（CDD）', sectionId: 'cdd-flow', manualId: 'react' },
  { step: 79, path: '/react/cdd-flow/design-code-sync', title: 'デザインとコードの自動同期', sectionId: 'cdd-flow', manualId: 'react' },
  { step: 80, path: '/react/cdd-flow/design-qa', title: 'デザインQAの自動化', sectionId: 'cdd-flow', manualId: 'react' },
  { step: 81, path: '/react/testing/overview', title: 'テストの全体像とテストピラミッド', sectionId: 'testing', manualId: 'react' },
  { step: 82, path: '/react/testing/vitest-unit', title: 'Vitestで単体テスト', sectionId: 'testing', manualId: 'react' },
  { step: 83, path: '/react/testing/rtl-components', title: 'Reactコンポーネントのテスト（RTL）', sectionId: 'testing', manualId: 'react' },
  { step: 84, path: '/react/testing/playwright-e2e', title: 'PlaywrightでE2Eテスト', sectionId: 'testing', manualId: 'react' },
  { step: 85, path: '/react/testing/snapshot-visual', title: 'スナップショットとビジュアルリグレッション', sectionId: 'testing', manualId: 'react' },

  // ===========================
  // Git マニュアル (27ページ)
  // ===========================
  { step: 1, path: '/git', title: 'はじめに', sectionId: 'git-intro', manualId: 'git' },
  { step: 2, path: '/git/environment/prerequisites', title: '前提知識', sectionId: 'environment', manualId: 'git' },
  { step: 3, path: '/git/environment/cursor', title: 'Cursor インストール', sectionId: 'environment', manualId: 'git' },
  { step: 4, path: '/git/environment/git', title: 'Git インストール', sectionId: 'environment', manualId: 'git' },
  { step: 5, path: '/git/environment/nodejs', title: 'Node.js インストール', sectionId: 'environment', manualId: 'git' },
  { step: 6, path: '/git/github/account', title: 'GitHub アカウント作成', sectionId: 'github-basics', manualId: 'git' },
  { step: 7, path: '/git/github/setup', title: 'Git ローカル設定', sectionId: 'github-basics', manualId: 'git' },
  { step: 8, path: '/git/github/first-repo', title: '最初のリポジトリ作成', sectionId: 'github-basics', manualId: 'git' },
  { step: 9, path: '/git/github/markdown', title: 'Markdown 入門', sectionId: 'markdown-prompt', manualId: 'git' },
  { step: 10, path: '/git/markdown-prompt/prompt-engineering', title: 'プロンプトエンジニアリング入門', sectionId: 'markdown-prompt', manualId: 'git' },
  { step: 11, path: '/git/workflow/commit', title: 'ファイル作成と Commit', sectionId: 'git-workflow', manualId: 'git' },
  { step: 12, path: '/git/workflow/push-pull', title: 'Push と Pull', sectionId: 'git-workflow', manualId: 'git' },
  { step: 13, path: '/git/workflow/history', title: '差分・履歴確認', sectionId: 'git-workflow', manualId: 'git' },
  { step: 14, path: '/git/workflow/branch', title: 'ブランチの基本', sectionId: 'git-workflow', manualId: 'git' },
  { step: 15, path: '/git/github-actions/intro', title: 'GitHub Actions と CI/CD 入門', sectionId: 'github-actions', manualId: 'git' },
  { step: 16, path: '/git/github-actions/workflow-basics', title: 'ワークフローの基本構造', sectionId: 'github-actions', manualId: 'git' },
  { step: 17, path: '/git/github-actions/triggers-jobs', title: 'トリガー・ジョブ・ステップの制御', sectionId: 'github-actions', manualId: 'git' },
  { step: 18, path: '/git/github-actions/ci-practice', title: 'CI 実践：lint・test・build', sectionId: 'github-actions', manualId: 'git' },
  { step: 19, path: '/git/github-actions/secrets-permissions', title: 'トークン・シークレット・権限の実務', sectionId: 'github-actions', manualId: 'git' },
  { step: 20, path: '/git/github-actions/secrets-cd', title: 'シークレットと環境・デプロイ（CD）', sectionId: 'github-actions', manualId: 'git' },
  { step: 21, path: '/git/github-actions/reuse-troubleshoot', title: '再利用・最適化・トラブルシュート', sectionId: 'github-actions', manualId: 'git' },
  { step: 22, path: '/git/github-actions/reference', title: 'GitHub Actions リファレンス（パラメータ一覧）', sectionId: 'github-actions', manualId: 'git' },
  { step: 23, path: '/git/flow-automation/why', title: 'なぜ Git フローを自動化するのか', sectionId: 'flow-automation', manualId: 'git' },
  { step: 24, path: '/git/flow-automation/templates', title: 'Issue / PR テンプレート', sectionId: 'flow-automation', manualId: 'git' },
  { step: 25, path: '/git/flow-automation/auto-test-refactor', title: '自動テストと自動修正（リファクタリング）', sectionId: 'flow-automation', manualId: 'git' },
  { step: 26, path: '/git/flow-automation/labels', title: 'ラベルと分類の自動化', sectionId: 'flow-automation', manualId: 'git' },
  { step: 27, path: '/git/flow-automation/assignment', title: 'アサインとレビューの自動割り当て', sectionId: 'flow-automation', manualId: 'git' },
  { step: 28, path: '/git/flow-automation/projects', title: 'GitHub Projects 連携', sectionId: 'flow-automation', manualId: 'git' },
  { step: 29, path: '/git/flow-automation/notifications', title: 'Slack 通知連携（GitHub の状態をチームに届ける）', sectionId: 'flow-automation', manualId: 'git' },
  { step: 30, path: '/git/flow-automation/merge-governance', title: 'マージガバナンス（意図せぬマージの防止）', sectionId: 'flow-automation', manualId: 'git' },
  { step: 31, path: '/git/react/setup', title: 'React 開発環境セットアップ', sectionId: 'react-practice', manualId: 'git' },
  { step: 32, path: '/git/react/modify', title: 'デザイン変更と Git 管理', sectionId: 'react-practice', manualId: 'git' },
  { step: 33, path: '/git/advanced/wsl2', title: 'WSL2 導入', sectionId: 'advanced-setup', manualId: 'git' },
  { step: 34, path: '/git/advanced/wsl2-ssh', title: 'WSL2 での SSH キー接続', sectionId: 'advanced-setup', manualId: 'git' },
  { step: 35, path: '/git/advanced/github-cli', title: 'GitHub CLI 導入', sectionId: 'advanced-setup', manualId: 'git' },
  { step: 36, path: '/git/advanced/linux-basics', title: 'Linux/Ubuntu 基礎', sectionId: 'advanced-setup', manualId: 'git' },
  { step: 37, path: '/git/advanced/vscode', title: 'VSCode 導入', sectionId: 'advanced-setup', manualId: 'git' },
  { step: 38, path: '/git/advanced/integration', title: '開発環境の統合確認', sectionId: 'advanced-setup', manualId: 'git' },
  { step: 39, path: '/git/ai-agent/overview', title: 'AI コーディング環境の全体像', sectionId: 'ai-agent', manualId: 'git' },
  { step: 40, path: '/git/ai-agent/claude-code-setup', title: 'Claude Code 導入', sectionId: 'ai-agent', manualId: 'git' },
  { step: 41, path: '/git/ai-agent/claude-code-basics', title: 'Claude Code 基本操作', sectionId: 'ai-agent', manualId: 'git' },
  { step: 42, path: '/git/ai-agent/cursor-cline', title: 'Cursor + Cline 導入', sectionId: 'ai-agent', manualId: 'git' },
  { step: 43, path: '/git/ai-agent/sub-tools', title: '予備ツール（Antigravity CLI / Warp / Antigravity）', sectionId: 'ai-agent', manualId: 'git' },

  // ===========================
  // Three.jsマニュアル
  // ===========================
  { step: 1, path: '/threejs', title: 'はじめに', sectionId: 'threejs-intro', manualId: 'threejs' },
  { step: 2, path: '/threejs/basics/scene', title: 'シーンを作ろう', sectionId: 'basics', manualId: 'threejs' },
  { step: 3, path: '/threejs/basics/camera', title: 'カメラを理解する', sectionId: 'basics', manualId: 'threejs' },
  { step: 4, path: '/threejs/basics/renderer', title: 'レンダラーの仕組み', sectionId: 'basics', manualId: 'threejs' },
  { step: 5, path: '/threejs/basics/geometry', title: 'ジオメトリ（形）', sectionId: 'basics', manualId: 'threejs' },
  { step: 6, path: '/threejs/basics/material', title: 'マテリアル（質感）', sectionId: 'basics', manualId: 'threejs' },
  { step: 7, path: '/threejs/basics/light', title: 'ライト（光）', sectionId: 'basics', manualId: 'threejs' },
  { step: 8, path: '/threejs/basics/animation', title: 'アニメーション', sectionId: 'basics', manualId: 'threejs' },
  { step: 9, path: '/threejs/applied/textures', title: 'テクスチャ', sectionId: 'applied', manualId: 'threejs' },
  { step: 10, path: '/threejs/applied/model-loading', title: '3D モデル読み込み', sectionId: 'applied', manualId: 'threejs' },
  { step: 11, path: '/threejs/applied/interaction', title: 'インタラクション', sectionId: 'applied', manualId: 'threejs' },
  { step: 12, path: '/threejs/applied/responsive', title: 'レスポンシブ対応', sectionId: 'applied', manualId: 'threejs' },
  { step: 13, path: '/threejs/applied/orbit-controls', title: 'OrbitControls', sectionId: 'applied', manualId: 'threejs' },
  { step: 14, path: '/threejs/applied/post-processing', title: 'ポストプロセシング入門', sectionId: 'applied', manualId: 'threejs' },
  { step: 15, path: '/threejs/practical/r3f-basics', title: 'React Three Fiber 入門', sectionId: 'practical', manualId: 'threejs' },
  { step: 16, path: '/threejs/practical/r3f-drei', title: 'drei ヘルパー活用', sectionId: 'practical', manualId: 'threejs' },
  { step: 17, path: '/threejs/practical/portfolio-scene', title: 'ポートフォリオ 3D シーン作成', sectionId: 'practical', manualId: 'threejs' },
  { step: 18, path: '/threejs/game-dev/overview', title: 'ゲーム設計の全体像', sectionId: 'game-dev', manualId: 'threejs' },
  { step: 19, path: '/threejs/game-dev/aircraft', title: '飛行機モデルと操作', sectionId: 'game-dev', manualId: 'threejs' },
  { step: 20, path: '/threejs/game-dev/terrain', title: '地形と空の環境', sectionId: 'game-dev', manualId: 'threejs' },
  { step: 21, path: '/threejs/game-dev/physics', title: '飛行物理シミュレーション', sectionId: 'game-dev', manualId: 'threejs' },
  { step: 22, path: '/threejs/game-dev/camera', title: 'カメラ追従と視点切替', sectionId: 'game-dev', manualId: 'threejs' },
  { step: 23, path: '/threejs/game-dev/hud-gameloop', title: 'HUD・スコア・ゲームループ', sectionId: 'game-dev', manualId: 'threejs' },
  { step: 24, path: '/threejs/dataviz/overview', title: '計測データを3Dで読む', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 25, path: '/threejs/dataviz/grid-terrain', title: '格子データから地形を作る', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 26, path: '/threejs/dataviz/color-mapping', title: '値を色で表す', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 27, path: '/threejs/dataviz/shading', title: '陰影と影で起伏を読ませる', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 28, path: '/threejs/dataviz/glsl-basics', title: 'GLSL入門', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 29, path: '/threejs/dataviz/underwater', title: '水面と水中の表現', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 30, path: '/threejs/dataviz/particles', title: '粒子と光の筋', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 31, path: '/threejs/dataviz/picking', title: 'クリックで読む・断面', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 32, path: '/threejs/dataviz/react', title: 'ReactとThree.jsの分担', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 33, path: '/threejs/dataviz/performance', title: '測って軽くする', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 34, path: '/threejs/dataviz/workflow', title: '業務の画面に組み込む', sectionId: 'dataviz', manualId: 'threejs' },
  { step: 35, path: '/threejs/ocean/gerstner', title: 'Gerstner波で海面を作る', sectionId: 'ocean', manualId: 'threejs' },
  { step: 36, path: '/threejs/ocean/normals', title: '波の法線と光', sectionId: 'ocean', manualId: 'threejs' },
  { step: 37, path: '/threejs/ocean/color', title: '海の色・空・泡', sectionId: 'ocean', manualId: 'threejs' },
  { step: 38, path: '/threejs/ocean/finish', title: '細部と仕上げ', sectionId: 'ocean', manualId: 'threejs' },
  { step: 39, path: '/threejs/ocean/sky', title: '空と雲を計算で描く', sectionId: 'ocean', manualId: 'threejs' },
  { step: 40, path: '/threejs/ocean/fft', title: '風から波を作る（FFT）', sectionId: 'ocean', manualId: 'threejs' },
  { step: 41, path: '/threejs/ocean/surface', title: '海面の光', sectionId: 'ocean', manualId: 'threejs' },
  { step: 42, path: '/threejs/ocean/hdr', title: 'HDRと後処理', sectionId: 'ocean', manualId: 'threejs' },
  { step: 43, path: '/threejs/ocean/voyage', title: '船を浮かべて仕上げる', sectionId: 'ocean', manualId: 'threejs' },
  { step: 44, path: '/threejs/modeling/lighthouse', title: 'AIと灯台を作り、検査する', sectionId: 'modeling', manualId: 'threejs' },
  { step: 45, path: '/threejs/modeling/crane', title: 'AIと動くクレーンを作り、動かして検査する', sectionId: 'modeling', manualId: 'threejs' },

  // ===========================
  // Claude Code マニュアル (40ページ)
  // ===========================
  { step: 1, path: '/claude-code', title: 'このガイドの目的', sectionId: 'getting-started', manualId: 'claude-code' },
  { step: 2, path: '/claude-code/getting-started/why-claude-code', title: 'なぜClaude Codeなのか', sectionId: 'getting-started', manualId: 'claude-code' },
  { step: 3, path: '/claude-code/claude-intro/claude-code-intro', title: 'Claude Code CLI の概要', sectionId: 'claude-intro', manualId: 'claude-code' },
  { step: 4, path: '/claude-code/claude-intro/install-setup', title: 'インストールと初期設定', sectionId: 'claude-intro', manualId: 'claude-code' },
  { step: 5, path: '/claude-code/claude-intro/slash-commands', title: 'スラッシュコマンドの活用', sectionId: 'claude-intro', manualId: 'claude-code' },
  { step: 6, path: '/claude-code/claude-core/explore-plan-code-commit', title: '探索 → 計画 → コード → コミット', sectionId: 'claude-core', manualId: 'claude-code' },
  { step: 7, path: '/claude-code/claude-core/context-management', title: 'コンテキスト管理', sectionId: 'claude-core', manualId: 'claude-code' },
  { step: 8, path: '/claude-code/claude-core/context-engineering', title: 'コンテキストエンジニアリング', sectionId: 'claude-core', manualId: 'claude-code' },
  { step: 9, path: '/claude-code/claude-core/permission-modes', title: 'パーミッションモード', sectionId: 'claude-core', manualId: 'claude-code' },
  { step: 10, path: '/claude-code/claude-core/security-permissions', title: 'セキュリティと権限設定', sectionId: 'claude-core', manualId: 'claude-code' },
  { step: 11, path: '/claude-code/claude-core/token-optimization', title: 'トークン消費の最適化', sectionId: 'claude-core', manualId: 'claude-code' },
  { step: 12, path: '/claude-code/claude-core/extended-thinking', title: '拡張思考とモデル選択', sectionId: 'claude-core', manualId: 'claude-code' },
  { step: 13, path: '/claude-code/claude-core/project-rules', title: 'CLAUDE.md と .claude/rules/', sectionId: 'agent-extensions', manualId: 'claude-code' },
  { step: 14, path: '/claude-code/agent-extensions/custom-skills', title: 'Skills・コマンド・Hooks', sectionId: 'agent-extensions', manualId: 'claude-code' },
  { step: 15, path: '/claude-code/agent-extensions/skills-deep-dive', title: 'Skills 深掘り', sectionId: 'agent-extensions', manualId: 'claude-code' },
  { step: 16, path: '/claude-code/hooks-advanced/hooks-guide', title: 'Hooks の設計と実装', sectionId: 'agent-extensions', manualId: 'claude-code' },
  { step: 17, path: '/claude-code/hooks-advanced/hooks-recipes', title: 'Hooks 実践レシピ', sectionId: 'agent-extensions', manualId: 'claude-code' },
  { step: 18, path: '/claude-code/agent-extensions/subagents', title: 'Subagents による並列処理', sectionId: 'agent-extensions', manualId: 'claude-code' },
  { step: 19, path: '/claude-code/ide-agent-teams/plugins-ecosystem', title: 'プラグインとエコシステム', sectionId: 'agent-extensions', manualId: 'claude-code' },
  { step: 20, path: '/claude-code/mcp/mcp-setup', title: 'MCP (Model Context Protocol)', sectionId: 'mcp', manualId: 'claude-code' },
  { step: 21, path: '/claude-code/mcp/mcp-practical', title: '実践的な MCP 連携', sectionId: 'mcp', manualId: 'claude-code' },
  { step: 22, path: '/claude-code/multi-ai/file-map', title: 'ファイル早見表 — どれが何に効くか', sectionId: 'agent-files', manualId: 'claude-code' },
  { step: 23, path: '/claude-code/multi-ai/agent-docs', title: 'CLAUDE.md / AGENTS.md / ARCHITECTURE.md', sectionId: 'agent-files', manualId: 'claude-code' },
  { step: 24, path: '/claude-code/multi-ai/design-md', title: 'DESIGN.md', sectionId: 'agent-files', manualId: 'claude-code' },
  { step: 25, path: '/claude-code/multi-ai/single-source-of-truth', title: 'シングルソースオブトゥルース設計', sectionId: 'agent-files', manualId: 'claude-code' },
  { step: 26, path: '/claude-code/ai-coding-agents/antigravity-cli', title: 'Antigravity CLI（agy）', sectionId: 'ai-coding-agents', manualId: 'claude-code' },
  { step: 27, path: '/claude-code/ai-coding-agents/openai-codex', title: 'OpenAI Codex', sectionId: 'ai-coding-agents', manualId: 'claude-code' },
  { step: 28, path: '/claude-code/ai-coding-agents/github-copilot', title: 'GitHub Copilot', sectionId: 'ai-coding-agents', manualId: 'claude-code' },
  { step: 29, path: '/claude-code/ai-coding-agents/amazon-q-developer', title: 'Amazon Q Developer', sectionId: 'ai-coding-agents', manualId: 'claude-code' },
  { step: 30, path: '/claude-code/ai-coding-agents/choosing-tools', title: 'ツールの選び方と使い分け', sectionId: 'ai-coding-agents', manualId: 'claude-code' },
  { step: 31, path: '/claude-code/multi-ai/multi-ai-coexistence', title: 'マルチAIツールの共存戦略', sectionId: 'ai-coding-agents', manualId: 'claude-code' },
  { step: 32, path: '/claude-code/multi-ai/three-cli-flow', title: 'Claude Code・Codex・agyの連携フロー', sectionId: 'ai-coding-agents', manualId: 'claude-code' },
  { step: 33, path: '/claude-code/multi-ai/three-cli-review-script', title: '2つのCLIのレビューを1つにまとめる', sectionId: 'ai-coding-agents', manualId: 'claude-code' },
  { step: 34, path: '/claude-code/reference/troubleshooting', title: 'トラブルシューティング', sectionId: 'reference', manualId: 'claude-code' },
  { step: 35, path: '/claude-code/reference/claude-cheatsheet', title: 'Claude Codeチートシート', sectionId: 'reference', manualId: 'claude-code' },
  { step: 36, path: '/claude-code/best-practices/harness-engineering', title: 'ハーネスエンジニアリング', sectionId: 'best-practices', manualId: 'claude-code' },
  { step: 37, path: '/claude-code/best-practices/effective-workflows', title: '効果的なワークフロー', sectionId: 'best-practices', manualId: 'claude-code' },
  { step: 38, path: '/claude-code/best-practices/verification-and-trust', title: '検証スキル — 無監督実行を信頼する', sectionId: 'best-practices', manualId: 'claude-code' },
  { step: 39, path: '/claude-code/best-practices/browser-verification', title: 'ブラウザと画面での検証', sectionId: 'best-practices', manualId: 'claude-code' },
  { step: 40, path: '/claude-code/best-practices/spec-driven-dev', title: '仕様駆動開発 (SDD)', sectionId: 'best-practices', manualId: 'claude-code' },
  { step: 41, path: '/claude-code/best-practices/testing-debugging', title: 'テストとデバッグの戦略', sectionId: 'best-practices', manualId: 'claude-code' },
  { step: 42, path: '/claude-code/ci-cd/github-actions', title: 'GitHub Actions連携', sectionId: 'cicd-headless', manualId: 'claude-code' },
  { step: 43, path: '/claude-code/ci-cd/headless-mode', title: 'ヘッドレスモードと自動化', sectionId: 'cicd-headless', manualId: 'claude-code' },
  { step: 44, path: '/claude-code/ide-agent-teams/ide-integration', title: 'VS Code・JetBrains連携', sectionId: 'ide-agent-teams', manualId: 'claude-code' },
  { step: 45, path: '/claude-code/ide-agent-teams/agent-orchestration', title: 'エージェントチームの協調', sectionId: 'ide-agent-teams', manualId: 'claude-code' },

  // ===========================
  // AI / Python / 機械学習マニュアル (8ページ)
  // ===========================
  { step: 1, path: '/ai-ml', title: 'このマニュアルについて', sectionId: 'ai-ml-intro', manualId: 'ai-ml' },
  { step: 2, path: '/ai-ml/ai-overview/landscape', title: 'AI・ML・DL・LLM の全体像', sectionId: 'ai-overview', manualId: 'ai-ml' },
  { step: 3, path: '/ai-ml/ai-overview/ml-concepts', title: '機械学習の基礎概念', sectionId: 'ai-overview', manualId: 'ai-ml' },
  { step: 4, path: '/ai-ml/python-ml/python-setup', title: 'Python 環境構築', sectionId: 'python-ml', manualId: 'ai-ml' },
  { step: 5, path: '/ai-ml/python-ml/python-basics', title: 'Python 基本文法', sectionId: 'python-ml', manualId: 'ai-ml' },
  { step: 6, path: '/ai-ml/python-ml/data-libraries', title: 'NumPy・Pandas・Matplotlib', sectionId: 'python-ml', manualId: 'ai-ml' },
  { step: 7, path: '/ai-ml/python-ml/python-practice', title: 'Python 実践ユースケース', sectionId: 'python-ml', manualId: 'ai-ml' },
  { step: 8, path: '/ai-ml/ml-fundamentals/supervised', title: '教師あり学習の実践', sectionId: 'ml-fundamentals', manualId: 'ai-ml' },
  { step: 9, path: '/ai-ml/ml-fundamentals/deep-learning', title: 'ディープラーニング入門', sectionId: 'ml-fundamentals', manualId: 'ai-ml' },
  { step: 10, path: '/ai-ml/lmops/llm-basics', title: 'LLM の仕組みと活用', sectionId: 'lmops', manualId: 'ai-ml' },
  { step: 11, path: '/ai-ml/lmops/lmops-workflow', title: 'LMOps ワークフロー', sectionId: 'lmops', manualId: 'ai-ml' },
  { step: 12, path: '/ai-ml/jev/jev-overview', title: 'Jevとは — System One', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 13, path: '/ai-ml/jev/jev-account', title: 'アカウント登録とAPIキー', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 14, path: '/ai-ml/jev/jev-setup', title: 'Jevの開発環境構築', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 15, path: '/ai-ml/jev/jev-primitives', title: '3つの質問型と確率', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 16, path: '/ai-ml/jev/jev-state-design', title: 'stateと質問の設計', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 17, path: '/ai-ml/jev/jev-app-ideas', title: 'アプリのアイデア20', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 18, path: '/ai-ml/jev/jev-triage-app', title: '1. 問い合わせの選別', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 19, path: '/ai-ml/jev/jev-chart-picker-app', title: '2. 図の自動選択', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 20, path: '/ai-ml/jev/jev-dashboard-app', title: '3. 画面の自動強調', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 21, path: '/ai-ml/jev/jev-design-search-app', title: '4. デザイン案の探索', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 22, path: '/ai-ml/jev/jev-flight-app', title: '5. フライトの自動操縦', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 23, path: '/ai-ml/jev/jev-advanced', title: '応用: 信頼度ゲート', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 24, path: '/ai-ml/jev/jev-adoption', title: '既存アプリへの導入', sectionId: 'jev', manualId: 'ai-ml' },
  { step: 25, path: '/ai-ml/jev/jev-deploy', title: '公開と修了チェック', sectionId: 'jev', manualId: 'ai-ml' },

  // ===========================
  // UX デザインマニュアル (15ページ)
  // ===========================
  { step: 1, path: '/ux-design', title: 'このマニュアルについて', sectionId: 'ux-intro', manualId: 'ux-design' },
  { step: 2, path: '/ux-design/ux-foundations/what-is-ux', title: 'UX デザインとは', sectionId: 'ux-foundations', manualId: 'ux-design' },
  { step: 3, path: '/ux-design/ux-foundations/design-process', title: 'デザインプロセスの全体像', sectionId: 'ux-foundations', manualId: 'ux-design' },
  { step: 4, path: '/ux-design/ux-foundations/design-thinking', title: 'デザイン思考', sectionId: 'ux-foundations', manualId: 'ux-design' },
  { step: 5, path: '/ux-design/research/user-research', title: 'ユーザーリサーチ手法', sectionId: 'research', manualId: 'ux-design' },
  { step: 6, path: '/ux-design/research/persona-journey', title: 'ペルソナとジャーニーマップ', sectionId: 'research', manualId: 'ux-design' },
  { step: 7, path: '/ux-design/ia-wireframe/information-architecture', title: '情報アーキテクチャ', sectionId: 'ia-wireframe', manualId: 'ux-design' },
  { step: 8, path: '/ux-design/ia-wireframe/wireframe', title: 'ワイヤーフレーム設計', sectionId: 'ia-wireframe', manualId: 'ux-design' },
  { step: 9, path: '/ux-design/ui-design/visual-design', title: 'ビジュアルデザインの原則', sectionId: 'ui-design', manualId: 'ux-design' },
  { step: 10, path: '/ux-design/ui-design/design-system', title: 'デザインシステム構築', sectionId: 'ui-design', manualId: 'ux-design' },
  { step: 11, path: '/ux-design/prototyping/figma-prototype', title: 'Figma プロトタイピング', sectionId: 'prototyping', manualId: 'ux-design' },
  { step: 12, path: '/ux-design/for-designers/design-tokens-for-designers', title: 'デザイントークン入門（デザイナー向け）', sectionId: 'for-designers', manualId: 'ux-design' },
  { step: 13, path: '/ux-design/for-designers/component-thinking', title: 'コンポーネント思考', sectionId: 'for-designers', manualId: 'ux-design' },
  { step: 14, path: '/ux-design/for-designers/ai-collaboration-with-tokens', title: 'AI 時代のデザイン共通言語', sectionId: 'for-designers', manualId: 'ux-design' },
  { step: 15, path: '/ux-design/evaluation/usability-testing', title: 'ユーザビリティテストと改善', sectionId: 'evaluation', manualId: 'ux-design' },

  // ===========================
  // API 設計マニュアル (24ページ)
  // ===========================
  { step: 1, path: '/api', title: 'このマニュアルについて', sectionId: 'api-intro', manualId: 'api' },
  { step: 2, path: '/api/quickstart', title: '現場で急ぐ人のクイックスタート（FE 向け）', sectionId: 'api-intro', manualId: 'api' },
  { step: 3, path: '/api/basics/what-is-api', title: 'API とは何か', sectionId: 'api-basics', manualId: 'api' },
  { step: 4, path: '/api/basics/http', title: 'HTTP の基礎', sectionId: 'api-basics', manualId: 'api' },
  { step: 5, path: '/api/basics/rest', title: 'REST という設計思想', sectionId: 'api-basics', manualId: 'api' },
  { step: 6, path: '/api/basics/resources', title: 'リソースと URI 設計', sectionId: 'api-basics', manualId: 'api' },
  { step: 7, path: '/api/data-modeling/er-diagram', title: 'ER図とデータモデリングの基礎', sectionId: 'data-modeling', manualId: 'api' },
  { step: 8, path: '/api/data-modeling/normalization', title: '正規化と良いモデルの指針', sectionId: 'data-modeling', manualId: 'api' },
  { step: 9, path: '/api/data-modeling/design-flow', title: '要件からモデル・API への設計フロー', sectionId: 'data-modeling', manualId: 'api' },
  { step: 10, path: '/api/data-modeling/worked-example', title: '実践: 要件から ER図・テーブル・API まで', sectionId: 'data-modeling', manualId: 'api' },
  { step: 11, path: '/api/rest-design/http-methods', title: 'HTTP メソッドの使い分け', sectionId: 'rest-design', manualId: 'api' },
  { step: 12, path: '/api/rest-design/status-codes', title: 'ステータスコード設計', sectionId: 'rest-design', manualId: 'api' },
  { step: 13, path: '/api/rest-design/request-response', title: 'リクエスト / レスポンス設計', sectionId: 'rest-design', manualId: 'api' },
  { step: 14, path: '/api/rest-design/pagination', title: 'ページネーション・フィルタ・ソート', sectionId: 'rest-design', manualId: 'api' },
  { step: 15, path: '/api/rest-design/error-handling', title: 'エラーレスポンス設計', sectionId: 'rest-design', manualId: 'api' },
  { step: 16, path: '/api/rest-design/caching', title: 'HTTP キャッシュと条件付きリクエスト', sectionId: 'rest-design', manualId: 'api' },
  { step: 17, path: '/api/rest-design/idempotency', title: 'べき等キーと安全なリトライ', sectionId: 'rest-design', manualId: 'api' },
  { step: 18, path: '/api/openapi/what-is-openapi', title: 'OpenAPI 仕様とは', sectionId: 'openapi', manualId: 'api' },
  { step: 19, path: '/api/openapi/document-structure', title: 'OpenAPI ドキュメントの構造', sectionId: 'openapi', manualId: 'api' },
  { step: 20, path: '/api/openapi/schema-components', title: 'スキーマとコンポーネント', sectionId: 'openapi', manualId: 'api' },
  { step: 21, path: '/api/openapi/swagger-ui', title: 'Swagger UI と Redoc', sectionId: 'openapi', manualId: 'api' },
  { step: 22, path: '/api/openapi/schema-first', title: 'スキーマファースト開発', sectionId: 'openapi', manualId: 'api' },
  { step: 23, path: '/api/build/mock-server', title: 'モックサーバーから始める', sectionId: 'api-build', manualId: 'api' },
  { step: 24, path: '/api/build/validation', title: '入力バリデーション', sectionId: 'api-build', manualId: 'api' },
  { step: 25, path: '/api/build/auth', title: '認証と認可', sectionId: 'api-build', manualId: 'api' },
  { step: 26, path: '/api/build/rate-limiting', title: 'レート制限とスロットリング', sectionId: 'api-build', manualId: 'api' },
  { step: 27, path: '/api/build/webhooks', title: 'Webhooks と非同期 API', sectionId: 'api-build', manualId: 'api' },
  { step: 28, path: '/api/build/versioning', title: 'API バージョニング', sectionId: 'api-build', manualId: 'api' },
  { step: 29, path: '/api/quality/contract-testing', title: '契約テスト', sectionId: 'api-quality', manualId: 'api' },
  { step: 30, path: '/api/quality/linting', title: 'スキーマ Lint と Spectral', sectionId: 'api-quality', manualId: 'api' },
  { step: 31, path: '/api/quality/security', title: 'API セキュリティ設計', sectionId: 'api-quality', manualId: 'api' },
  { step: 32, path: '/api/quality/observability', title: 'API の可観測性', sectionId: 'api-quality', manualId: 'api' },
  { step: 33, path: '/api/quality/debugging-tools', title: 'API のデバッグと GUI / CLI ツール', sectionId: 'api-quality', manualId: 'api' },
  { step: 34, path: '/api/collaboration/backend-frontend', title: 'バックエンドとフロントエンドの API 設計', sectionId: 'api-collaboration', manualId: 'api' },
  { step: 35, path: '/api/collaboration/design-and-api', title: 'デザイン・情報設計と API', sectionId: 'api-collaboration', manualId: 'api' },
  { step: 36, path: '/api/practice/react', title: 'React での API 連携', sectionId: 'api-practice', manualId: 'api' },
  { step: 37, path: '/api/practice/nextjs', title: 'Next.js での API 連携', sectionId: 'api-practice', manualId: 'api' },
  { step: 38, path: '/api/practice/vue', title: 'Vue での API 連携', sectionId: 'api-practice', manualId: 'api' },
  { step: 39, path: '/api/practice/nuxt', title: 'Nuxt での API 連携', sectionId: 'api-practice', manualId: 'api' },
  { step: 40, path: '/api/advanced/beyond-rest', title: 'REST 以外の選択肢（GraphQL / gRPC）', sectionId: 'api-advanced', manualId: 'api' },
  { step: 41, path: '/api/advanced/summary', title: '設計まとめとチェックリスト', sectionId: 'api-advanced', manualId: 'api' },

  // ===========================
  // Vue / Nuxt マニュアル (22ページ)
  // ===========================
  { step: 1, path: '/vue', title: 'このマニュアルについて', sectionId: 'vue-intro', manualId: 'vue' },
  { step: 2, path: '/vue/basics/setup', title: '環境構築とプロジェクト作成', sectionId: 'vue-basics', manualId: 'vue' },
  { step: 3, path: '/vue/basics/template-syntax', title: 'テンプレート構文とディレクティブ', sectionId: 'vue-basics', manualId: 'vue' },
  { step: 4, path: '/vue/basics/reactivity', title: 'リアクティビティ（ref / reactive）', sectionId: 'vue-basics', manualId: 'vue' },
  { step: 5, path: '/vue/basics/components', title: 'コンポーネントの基本', sectionId: 'vue-basics', manualId: 'vue' },
  { step: 6, path: '/vue/basics/props-emits', title: 'Props と Emits', sectionId: 'vue-basics', manualId: 'vue' },
  { step: 7, path: '/vue/composition/script-setup', title: 'script setup と TypeScript', sectionId: 'composition', manualId: 'vue' },
  { step: 8, path: '/vue/composition/computed-watch', title: 'computed と watch', sectionId: 'composition', manualId: 'vue' },
  { step: 9, path: '/vue/composition/lifecycle', title: 'ライフサイクルフック', sectionId: 'composition', manualId: 'vue' },
  { step: 10, path: '/vue/composition/composables', title: 'Composables（再利用ロジック）', sectionId: 'composition', manualId: 'vue' },
  { step: 11, path: '/vue/composition/provide-inject', title: 'provide / inject', sectionId: 'composition', manualId: 'vue' },
  { step: 12, path: '/vue/state-routing/router', title: 'Vue Router', sectionId: 'state-routing', manualId: 'vue' },
  { step: 13, path: '/vue/state-routing/pinia', title: 'Pinia による状態管理', sectionId: 'state-routing', manualId: 'vue' },
  { step: 14, path: '/vue/styling/sfc-styling', title: 'SFC とスタイリング', sectionId: 'vue-styling', manualId: 'vue' },
  { step: 15, path: '/vue/nuxt-basics/what-is-nuxt', title: 'Nuxt とは / プロジェクト作成', sectionId: 'nuxt-basics', manualId: 'vue' },
  { step: 16, path: '/vue/nuxt-basics/routing-layouts', title: 'ファイルベースルーティングとレイアウト', sectionId: 'nuxt-basics', manualId: 'vue' },
  { step: 17, path: '/vue/nuxt-basics/data-fetching', title: 'データ取得（useFetch / useAsyncData / $fetch）', sectionId: 'nuxt-basics', manualId: 'vue' },
  { step: 18, path: '/vue/nuxt-server/server-api', title: 'server/api と Nitro', sectionId: 'nuxt-server', manualId: 'vue' },
  { step: 19, path: '/vue/nuxt-server/rendering-modes', title: 'レンダリングモード（SSR / SSG / ISR）', sectionId: 'nuxt-server', manualId: 'vue' },
  { step: 20, path: '/vue/nuxt-server/middleware-plugins', title: 'ミドルウェア・プラグイン・モジュール', sectionId: 'nuxt-server', manualId: 'vue' },
  { step: 21, path: '/vue/nuxt-server/deploy', title: 'Nuxt のデプロイ', sectionId: 'nuxt-server', manualId: 'vue' },
  { step: 22, path: '/vue/advanced/latest-features', title: 'Vue 3.5 / Nuxt 4 の最新機能と総まとめ', sectionId: 'vue-advanced', manualId: 'vue' },

  // ===========================
  // Goマニュアル
  // ===========================
  { step: 1, path: '/go', title: 'このマニュアルについて', sectionId: 'go-intro', manualId: 'go' },
  { step: 2, path: '/go/basics/setup', title: '自分のPCで動かす', sectionId: 'go-basics', manualId: 'go' },
  { step: 3, path: '/go/basics/syntax', title: '何時間前の記事か', sectionId: 'go-basics', manualId: 'go' },
  { step: 4, path: '/go/basics/functions', title: 'お気に入りを読み込む', sectionId: 'go-basics', manualId: 'go' },
  { step: 5, path: '/go/basics/collections', title: '新しい記事だけを選ぶ', sectionId: 'go-basics', manualId: 'go' },
  { step: 6, path: '/go/types/structs-methods', title: 'サイトと記事の型を作る', sectionId: 'go-feed', manualId: 'go' },
  { step: 7, path: '/go/types/interfaces', title: '3つの形のフィードを読む', sectionId: 'go-feed', manualId: 'go' },
  { step: 8, path: '/go/types/errors', title: '読めないサイトで止まらない', sectionId: 'go-feed', manualId: 'go' },
  { step: 9, path: '/go/concurrency/fetch', title: 'サイトから取ってくる', sectionId: 'go-fetch', manualId: 'go' },
  { step: 10, path: '/go/concurrency/goroutines-channels', title: '同時に取りに行く', sectionId: 'go-fetch', manualId: 'go' },
  { step: 11, path: '/go/concurrency/context-sync', title: '待つ時間と、同時に行く数を決める', sectionId: 'go-fetch', manualId: 'go' },
  { step: 12, path: '/go/types/generics', title: '前回の結果を覚えておく', sectionId: 'go-keep', manualId: 'go' },
  { step: 13, path: '/go/practice/testing', title: '決めたことをテストにする', sectionId: 'go-keep', manualId: 'go' },
  { step: 14, path: '/go/practice/http-server', title: 'ブラウザで見る画面を付ける', sectionId: 'go-screen', manualId: 'go' },
  { step: 15, path: '/go/practice/notify', title: '新しい記事を通知で知らせる', sectionId: 'go-screen', manualId: 'go' },
  { step: 16, path: '/go/practice/modules-tooling', title: '1つのファイルにして、毎日使う', sectionId: 'go-finish', manualId: 'go' },
  { step: 17, path: '/go/practice/discover', title: 'サイトのURLから、フィードを見つける', sectionId: 'go-finish', manualId: 'go' },

  // ── Rustマニュアル ──
  { step: 1, path: '/rust', title: 'このマニュアルについて', sectionId: 'rust-intro', manualId: 'rust' },
  { step: 2, path: '/rust/ownership/move', title: '所有権と移動', sectionId: 'rust-ownership', manualId: 'rust' },
  { step: 3, path: '/rust/ownership/borrow', title: '借用の決まり', sectionId: 'rust-ownership', manualId: 'rust' },
  { step: 4, path: '/rust/model/setup', title: '自分のPCで動かす', sectionId: 'rust-model', manualId: 'rust' },
  { step: 5, path: '/rust/model/split', title: 'CSVの1行を分ける', sectionId: 'rust-model', manualId: 'rust' },
  { step: 6, path: '/rust/model/struct', title: '明細の型を作る', sectionId: 'rust-model', manualId: 'rust' },
  { step: 7, path: '/rust/errors/option', title: '読めない行で止まらない', sectionId: 'rust-errors', manualId: 'rust' },
  { step: 8, path: '/rust/errors/result', title: '失敗の理由を伝える', sectionId: 'rust-errors', manualId: 'rust' },
  { step: 9, path: '/rust/errors/file', title: '自分の明細を読む', sectionId: 'rust-errors', manualId: 'rust' },
  { step: 10, path: '/rust/summary/totals', title: '月と店で合計する', sectionId: 'rust-summary', manualId: 'rust' },
  { step: 11, path: '/rust/summary/recurring', title: '毎月続いている支払いを見つける', sectionId: 'rust-summary', manualId: 'rust' },
  { step: 12, path: '/rust/summary/tests', title: 'テストで見落としを直す', sectionId: 'rust-summary', manualId: 'rust' },
  { step: 13, path: '/rust/web/wasm', title: 'ブラウザで動く形にする', sectionId: 'rust-web', manualId: 'rust' },
  { step: 14, path: '/rust/web/page', title: '画面を作る', sectionId: 'rust-web', manualId: 'rust' },
  { step: 15, path: '/rust/web/publish', title: '公開する', sectionId: 'rust-web', manualId: 'rust' },
  { step: 16, path: '/rust/web/raises', title: '値上げを見つける', sectionId: 'rust-web', manualId: 'rust' },

  // ── Laravel Rustマニュアル ──
  { step: 1, path: '/laravel-rust', title: 'このマニュアルについて', sectionId: 'lr-intro', manualId: 'laravel-rust' },
  { step: 2, path: '/laravel-rust/build/hello-world', title: 'Hello World', sectionId: 'lr-build', manualId: 'laravel-rust' },
  { step: 3, path: '/laravel-rust/build/customers', title: '顧客管理のCRUD', sectionId: 'lr-build', manualId: 'laravel-rust' },

  // ── Webセキュリティマニュアル ──
  { step: 1, path: '/security', title: 'このマニュアルについて', sectionId: 'sec-intro', manualId: 'security' },
  { step: 2, path: '/security/intro/overview', title: '概論: 脆弱性はどこで生まれるか', sectionId: 'sec-intro', manualId: 'security' },
  { step: 3, path: '/security/intro/law-ethics', title: '法律と倫理', sectionId: 'sec-intro', manualId: 'security' },
  { step: 4, path: '/security/basics/http-session', title: 'HTTPとCookieとセッション', sectionId: 'sec-basics', manualId: 'security' },
  { step: 5, path: '/security/basics/origin-site', title: 'オリジンとサイト', sectionId: 'sec-basics', manualId: 'security' },
  { step: 6, path: '/security/injection/sql-injection', title: 'SQLインジェクション', sectionId: 'sec-injection', manualId: 'security' },
  { step: 7, path: '/security/injection/xss', title: 'クロスサイトスクリプティング', sectionId: 'sec-injection', manualId: 'security' },
  { step: 8, path: '/security/injection/os-command', title: 'OSコマンドインジェクション', sectionId: 'sec-injection', manualId: 'security' },
  { step: 9, path: '/security/access/idor', title: '認可の欠落（IDOR）', sectionId: 'sec-access', manualId: 'security' },
  { step: 10, path: '/security/access/path-traversal', title: 'パストラバーサル', sectionId: 'sec-access', manualId: 'security' },
  { step: 11, path: '/security/access/csrf', title: 'CSRF', sectionId: 'sec-access', manualId: 'security' },
  { step: 12, path: '/security/access/ssrf', title: 'SSRF', sectionId: 'sec-access', manualId: 'security' },
  { step: 13, path: '/security/auth/session', title: 'セッション管理とセッション固定', sectionId: 'sec-auth', manualId: 'security' },
  { step: 14, path: '/security/auth/jwt', title: 'JWTの検証', sectionId: 'sec-auth', manualId: 'security' },
  { step: 15, path: '/security/auth/passwords', title: 'パスワードの保存', sectionId: 'sec-auth', manualId: 'security' },
  { step: 16, path: '/security/ops/supply-chain', title: 'ソフトウェアサプライチェーン', sectionId: 'sec-ops', manualId: 'security' },
  { step: 17, path: '/security/ops/ai-agents', title: 'AIとプロンプトインジェクション', sectionId: 'sec-ops', manualId: 'security' },
  { step: 18, path: '/security/ops/logging-errors', title: 'ログと例外処理', sectionId: 'sec-ops', manualId: 'security' },
  { step: 19, path: '/security/ops/lifecycle', title: '設計から運用まで', sectionId: 'sec-ops', manualId: 'security' },

  // ===========================
  // p5.jsマニュアル
  // ===========================
  { step: 1, path: '/p5js', title: 'このマニュアルについて', sectionId: 'p5-intro', manualId: 'p5js' },
  { step: 2, path: '/p5js/basics/first-sketch', title: 'はじめてのスケッチ', sectionId: 'p5-basics', manualId: 'p5js' },
  { step: 3, path: '/p5js/basics/shapes-color', title: '図形と色', sectionId: 'p5-basics', manualId: 'p5js' },
  { step: 4, path: '/p5js/basics/motion-interaction', title: '動きとインタラクション', sectionId: 'p5-basics', manualId: 'p5js' },
  { step: 5, path: '/p5js/basics/loops-patterns', title: '繰り返しとパターン', sectionId: 'p5-basics', manualId: 'p5js' },
  { step: 6, path: '/p5js/basics/transform', title: '座標変換', sectionId: 'p5-basics', manualId: 'p5js' },
  { step: 7, path: '/p5js/math/functions-easing', title: '関数とイージング', sectionId: 'p5-math', manualId: 'p5js' },
  { step: 8, path: '/p5js/math/trigonometry', title: '三角関数と波', sectionId: 'p5-math', manualId: 'p5js' },
  { step: 9, path: '/p5js/math/vectors-forces', title: 'ベクトルと力', sectionId: 'p5-math', manualId: 'p5js' },
  { step: 10, path: '/p5js/random/randomness', title: '乱数と確率', sectionId: 'p5-random', manualId: 'p5js' },
  { step: 11, path: '/p5js/random/noise', title: 'ノイズ', sectionId: 'p5-random', manualId: 'p5js' },
  { step: 12, path: '/p5js/random/particles', title: 'パーティクルと群れ', sectionId: 'p5-random', manualId: 'p5js' },
  { step: 13, path: '/p5js/media/image-pixels', title: '画像とピクセル', sectionId: 'p5-media', manualId: 'p5js' },
  { step: 14, path: '/p5js/media/typography', title: '文字とタイポグラフィ', sectionId: 'p5-media', manualId: 'p5js' },
  { step: 15, path: '/p5js/media/camera', title: 'カメラ', sectionId: 'p5-media', manualId: 'p5js' },
  { step: 16, path: '/p5js/media/sound', title: '音', sectionId: 'p5-media', manualId: 'p5js' },
  { step: 17, path: '/p5js/systems/fractals', title: 'フラクタル', sectionId: 'p5-systems', manualId: 'p5js' },
  { step: 18, path: '/p5js/systems/lsystem-automata', title: 'L-systemとセルオートマトン', sectionId: 'p5-systems', manualId: 'p5js' },
  { step: 19, path: '/p5js/systems/composition', title: '美しく仕上げる', sectionId: 'p5-systems', manualId: 'p5js' },
  { step: 20, path: '/p5js/three-d/webgl-basics', title: 'WEBGLの基礎', sectionId: 'p5-3d', manualId: 'p5js' },
  { step: 21, path: '/p5js/three-d/shaders', title: '形を作る・シェーダー', sectionId: 'p5-3d', manualId: 'p5js' },
  { step: 22, path: '/p5js/game/game-loop', title: 'ゲームの骨格', sectionId: 'p5-game', manualId: 'p5js' },
  { step: 23, path: '/p5js/game/game-polish', title: '手ざわりを仕上げる', sectionId: 'p5-game', manualId: 'p5js' },
  { step: 24, path: '/p5js/lab/falling-bodies', title: '落下と数値計算', sectionId: 'p5-lab', manualId: 'p5js' },
  { step: 25, path: '/p5js/lab/fluids', title: '流体', sectionId: 'p5-lab', manualId: 'p5js' },
  { step: 26, path: '/p5js/lab/seismic', title: '建物の揺れ', sectionId: 'p5-lab', manualId: 'p5js' },
  { step: 27, path: '/p5js/lab/acoustics', title: '音響解析', sectionId: 'p5-lab', manualId: 'p5js' },
  { step: 28, path: '/p5js/publish/export', title: '書き出す', sectionId: 'p5-publish', manualId: 'p5js' },
  { step: 29, path: '/p5js/publish/share', title: '公開する', sectionId: 'p5-publish', manualId: 'p5js' },

  // ===========================
  // バックエンド / インフラ / DevOps マニュアル (27ページ)
  // ===========================
  { step: 1, path: '/infra', title: 'このマニュアルについて', sectionId: 'infra-intro', manualId: 'infra' },
  { step: 2, path: '/infra/foundations/landscape', title: 'クラウドとインフラの全体像', sectionId: 'infra-foundations', manualId: 'infra' },
  { step: 3, path: '/infra/foundations/compute-models', title: 'サーバー / サーバーレス / エッジ', sectionId: 'infra-foundations', manualId: 'infra' },
  { step: 4, path: '/infra/foundations/choosing', title: 'アーキテクチャの選択軸', sectionId: 'infra-foundations', manualId: 'infra' },
  { step: 5, path: '/infra/hosting/vercel', title: 'Vercel', sectionId: 'hosting', manualId: 'infra' },
  { step: 6, path: '/infra/hosting/netlify', title: 'Netlify', sectionId: 'hosting', manualId: 'infra' },
  { step: 7, path: '/infra/hosting/cloudflare-pages', title: 'Cloudflare Pages / Workers', sectionId: 'hosting', manualId: 'infra' },
  { step: 8, path: '/infra/hosting/comparison', title: 'ホスティングの比較と選び方', sectionId: 'hosting', manualId: 'infra' },
  { step: 9, path: '/infra/edge/cdn-basics', title: 'CDN とキャッシュの基礎', sectionId: 'edge-cdn', manualId: 'infra' },
  { step: 10, path: '/infra/edge/cloudflare', title: 'Cloudflare の全体像', sectionId: 'edge-cdn', manualId: 'infra' },
  { step: 11, path: '/infra/edge/edge-functions', title: 'エッジ関数とエッジコンピューティング', sectionId: 'edge-cdn', manualId: 'infra' },
  { step: 12, path: '/infra/baas/what-is-baas', title: 'BaaS とは', sectionId: 'baas', manualId: 'infra' },
  { step: 13, path: '/infra/baas/supabase', title: 'Supabase', sectionId: 'baas', manualId: 'infra' },
  { step: 14, path: '/infra/baas/firebase', title: 'Firebase', sectionId: 'baas', manualId: 'infra' },
  { step: 15, path: '/infra/baas/comparison', title: 'Supabase と Firebase の比較', sectionId: 'baas', manualId: 'infra' },
  { step: 16, path: '/infra/database/relational', title: 'リレーショナル DB と PostgreSQL', sectionId: 'database', manualId: 'infra' },
  { step: 17, path: '/infra/database/serverless-db', title: 'サーバーレス DB と接続管理', sectionId: 'database', manualId: 'infra' },
  { step: 18, path: '/infra/database/orm', title: 'ORM（Prisma / Drizzle）', sectionId: 'database', manualId: 'infra' },
  { step: 19, path: '/infra/database/beyond-relational', title: 'KV・ベクトル・オブジェクトストレージ', sectionId: 'database', manualId: 'infra' },
  { step: 20, path: '/infra/bff/what-is-bff', title: 'BFF パターンとは', sectionId: 'bff-backend', manualId: 'infra' },
  { step: 21, path: '/infra/bff/auth', title: '認証・認可とシークレット管理', sectionId: 'bff-backend', manualId: 'infra' },
  { step: 22, path: '/infra/bff/api-gateway', title: 'API Gateway とバックエンド構成', sectionId: 'bff-backend', manualId: 'infra' },
  { step: 23, path: '/infra/devops/cicd', title: 'CI/CD パイプライン', sectionId: 'devops-cicd', manualId: 'infra' },
  { step: 24, path: '/infra/devops/iac', title: 'Infrastructure as Code', sectionId: 'devops-cicd', manualId: 'infra' },
  { step: 25, path: '/infra/devops/containers', title: 'コンテナと実行環境', sectionId: 'devops-cicd', manualId: 'infra' },
  { step: 26, path: '/infra/observability/monitoring', title: 'モニタリングとログ', sectionId: 'observability', manualId: 'infra' },
  { step: 27, path: '/infra/observability/sre', title: 'SRE と信頼性設計', sectionId: 'observability', manualId: 'infra' },
  { step: 28, path: '/infra/aws/overview', title: 'AWS の全体像と主要サービス', sectionId: 'aws', manualId: 'infra' },
  { step: 29, path: '/infra/aws/iam-account', title: 'アカウント設計と IAM', sectionId: 'aws', manualId: 'infra' },
  { step: 30, path: '/infra/aws/network-vpc', title: 'ネットワークと VPC', sectionId: 'aws', manualId: 'infra' },
  { step: 31, path: '/infra/aws/compute', title: 'コンピュート（EC2 / ECS / Lambda）', sectionId: 'aws', manualId: 'infra' },
  { step: 32, path: '/infra/aws/storage-cdn', title: 'ストレージと配信（S3 / CloudFront）', sectionId: 'aws', manualId: 'infra' },
  { step: 33, path: '/infra/aws/database', title: 'データベース（RDS / Aurora / DynamoDB）', sectionId: 'aws', manualId: 'infra' },
  { step: 34, path: '/infra/aws/cost-ops', title: 'コスト管理と Well-Architected', sectionId: 'aws', manualId: 'infra' },

  // ===========================
  // 開発フロー / チーム / DesignOps マニュアル (21ページ)
  // ===========================
  { step: 1, path: '/devflow', title: 'このマニュアルについて', sectionId: 'devflow-intro', manualId: 'devflow' },
  { step: 2, path: '/devflow/agile/what-is-agile', title: 'アジャイルとは', sectionId: 'agile-scrum', manualId: 'devflow' },
  { step: 3, path: '/devflow/agile/scrum', title: 'スクラムの全体像', sectionId: 'agile-scrum', manualId: 'devflow' },
  { step: 4, path: '/devflow/agile/sprint', title: 'スプリントとイベント', sectionId: 'agile-scrum', manualId: 'devflow' },
  { step: 5, path: '/devflow/agile/kanban', title: 'カンバンとフロー効率', sectionId: 'agile-scrum', manualId: 'devflow' },
  { step: 6, path: '/devflow/pm/backlog', title: 'バックログとユーザーストーリー', sectionId: 'project-mgmt', manualId: 'devflow' },
  { step: 7, path: '/devflow/pm/estimation', title: '見積もりとプランニング', sectionId: 'project-mgmt', manualId: 'devflow' },
  { step: 8, path: '/devflow/pm/roadmap', title: 'ロードマップと優先順位付け', sectionId: 'project-mgmt', manualId: 'devflow' },
  { step: 9, path: '/devflow/devops/culture', title: 'DevOps 文化と CALMS', sectionId: 'devops-flow', manualId: 'devflow' },
  { step: 10, path: '/devflow/devops/dora', title: 'DORA メトリクスと開発生産性', sectionId: 'devops-flow', manualId: 'devflow' },
  { step: 11, path: '/devflow/devops/branching', title: 'ブランチ戦略とリリースフロー', sectionId: 'devops-flow', manualId: 'devflow' },
  { step: 12, path: '/devflow/review/why-review', title: 'コードレビューの目的', sectionId: 'code-review', manualId: 'devflow' },
  { step: 13, path: '/devflow/review/pull-request', title: 'Pull Request の運用', sectionId: 'code-review', manualId: 'devflow' },
  { step: 14, path: '/devflow/review/perspectives', title: 'レビュー観点とチェックリスト', sectionId: 'code-review', manualId: 'devflow' },
  { step: 15, path: '/devflow/review/culture', title: 'レビュー文化とコミュニケーション', sectionId: 'code-review', manualId: 'devflow' },
  { step: 16, path: '/devflow/designops/what-is-designops', title: 'DesignOps とは', sectionId: 'designops', manualId: 'devflow' },
  { step: 17, path: '/devflow/designops/design-review', title: 'デザインレビュー', sectionId: 'designops', manualId: 'devflow' },
  { step: 18, path: '/devflow/designops/handoff', title: 'デザインとエンジニアの協業・ハンドオフ', sectionId: 'designops', manualId: 'devflow' },
  { step: 19, path: '/devflow/team/documentation', title: 'ドキュメンテーションと ADR', sectionId: 'team-quality', manualId: 'devflow' },
  { step: 20, path: '/devflow/team/retrospective', title: 'ふりかえりと継続的改善', sectionId: 'team-quality', manualId: 'devflow' },
  { step: 21, path: '/devflow/team/incident', title: 'インシデント対応とポストモーテム', sectionId: 'team-quality', manualId: 'devflow' },
];

// ── ヘルパー関数 ──

export function getManualById(id: ManualId): ManualInfo | undefined {
  return manuals.find((m) => m.id === id);
}

export function getManualPages(manualId: ManualId): PageInfo[] {
  return pages.filter((p) => p.manualId === manualId);
}

export function getManualSections(manualId: ManualId): SectionInfo[] {
  return sections.filter((s) => s.manualId === manualId);
}

export function getPageByPath(path: string): PageInfo | undefined {
  return pages.find((p) => p.path === path);
}

/** 同一マニュアル内の次ページ */
export function getNextPage(currentPath: string): PageInfo | undefined {
  const current = getPageByPath(currentPath);
  if (!current) return undefined;
  const manualPages = getManualPages(current.manualId);
  return manualPages.find((p) => p.step === current.step + 1);
}

/** 同一マニュアル内の前ページ */
export function getPreviousPage(currentPath: string): PageInfo | undefined {
  const current = getPageByPath(currentPath);
  if (!current) return undefined;
  const manualPages = getManualPages(current.manualId);
  return manualPages.find((p) => p.step === current.step - 1);
}

export function getSectionPages(sectionId: string): PageInfo[] {
  return pages.filter((p) => p.sectionId === sectionId);
}

export function getManualIdFromPath(path: string): ManualId | undefined {
  // manuals から導出する。ID を直書きしていると、マニュアルを増やしたときに
  // サイドバーのセクションナビとテーマ色（[data-manual]）だけが黙って効かなくなる。
  // 実際に learning を足したとき、ページは表示されるのに色が既定のままだった。
  // パスの第 1 セグメントと完全一致で見る（/react-native を react と誤認しない）。
  const first = path.split("/")[1];
  return manuals.some((m) => m.id === first) ? (first as ManualId) : undefined;
}

/**
 * セクション別にprimaryを差し替える対象（index.cssの[data-section]）。
 * マニュアルの中の一部だけが別の製品を扱う場合に使う。前方一致で見る。
 */
const SECTION_THEMES: { prefix: string; id: string }[] = [
  { prefix: "/ai-ml/jev", id: "jev" },
];

/** パスがセクション別の色を持つ範囲にあれば、そのIDを返す */
export function getSectionThemeIdFromPath(path: string): string | undefined {
  return SECTION_THEMES.find((s) => path.startsWith(s.prefix))?.id;
}

export function getNextSectionFirstPage(currentPath: string): PageInfo | undefined {
  const page = getPageByPath(currentPath);
  if (!page) return undefined;
  const manualSections = getManualSections(page.manualId);
  const sectionIndex = manualSections.findIndex((s) => s.id === page.sectionId);
  if (sectionIndex === -1 || sectionIndex >= manualSections.length - 1) return undefined;
  return getSectionPages(manualSections[sectionIndex + 1].id)[0];
}

export function getPrevSectionFirstPage(currentPath: string): PageInfo | undefined {
  const page = getPageByPath(currentPath);
  if (!page) return undefined;
  const manualSections = getManualSections(page.manualId);
  const sectionIndex = manualSections.findIndex((s) => s.id === page.sectionId);
  if (sectionIndex <= 0) return undefined;
  return getSectionPages(manualSections[sectionIndex - 1].id)[0];
}

// ── Claude Code パート定義 ──

export const parts = [
  { id: 'basic', title: '基礎編', description: 'Claude Code の全機能と AI コーディングエージェントの使い分け' },
  { id: 'advanced', title: '発展編', description: 'ベストプラクティス、CI/CD、マルチAI連携' },
];

export function getSectionsByPart(partId: string): SectionInfo[] {
  return sections.filter((s) => s.manualId === 'claude-code' && s.part === partId);
}
