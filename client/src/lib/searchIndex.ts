/**
 * 統合検索インデックス
 * 4つのマニュアルのページ検索用インデックスを統合
 * 各ページパスに対して H2 見出しとキーワードをマッピング
 */
export const searchIndex: Record<string, string[]> = {
  // ===== react-manual =====
  '/react': [
    'このマニュアルについて', '扱う技術スタック', 'カリキュラム', '前提知識', '学習の進め方',
    'なぜReactなのか', '作りたいもので選ぶ', 'どれくらい使われているか', '使い分け', '技術の選び方', '使用率', 'シェア', '需要',
  ],
  '/react/intro/setup': [
    '環境構築', 'ターミナル', 'Git', 'Node.js', 'pnpm', 'エディタ', 'VS Code', 'プロジェクト作成',
  ],
  '/react/react-basics/hello-react': [
    'React が生まれた背景', 'React とは何か', '仮想 DOM', 'SPA', 'シングルページアプリケーション',
    'プロジェクト構造', 'Hello React', 'レンダリングの流れ', 'Vite', 'コーディングチャレンジ',
  ],
  '/react/react-basics/jsx': [
    'JSX とは何か', 'HTML との違い', 'JSX エラー', '式の埋め込み', '条件分岐', '条件付きレンダリング',
    'リストのレンダリング', 'map', 'フラグメント', 'インラインスタイル', 'コーディングチャレンジ',
  ],
  '/react/react-basics/components': [
    'コンポーネントとは', 'コンポーネントの粒度', 'UI 分解', '関数コンポーネント',
    'ファイル構成', 'コンポジション', 'Card コンポーネント', 'コンポーネント設計', 'コーディングチャレンジ',
  ],
  '/react/react-basics/props': [
    'Props とは', '一方向データフロー', '文字列', '数値', '真偽値', 'オブジェクト', '配列',
    'children prop', 'デフォルト Props', '分割代入', 'デストラクチャリング', 'スプレッド構文',
    'ProfileCard', 'コーディングチャレンジ',
  ],
  '/react/react-basics/typescript': [
    'TypeScript', 'Figma プロパティ', '型', 'interface', 'type', 'Badge', 'Card',
    '型推論', 'Alert', 'ジェネリクス', '型ユーティリティ', 'Partial', 'Omit', 'Pick',
    'Button', 'ReactNode', 'コーディングチャレンジ',
  ],
  '/react/state-events/use-state': [
    'state', '状態', 'useState', 'カウンター', 'テキスト入力', 'トグル',
    'イミュータビリティ', '配列の更新', 'オブジェクトの更新', 'コールバック形式',
    'バッチ更新', 'Todo リスト', 'コーディングチャレンジ',
  ],
  '/react/state-events/events': [
    'onClick', 'クリックイベント', 'イベント型', 'イベントハンドラ', '命名規則',
    'onChange', 'onSubmit', 'デフォルト動作の防止', 'キーボードイベント',
    'バブリング', 'キャプチャ', 'デバウンス', 'スロットル', 'カラーピッカー', 'コーディングチャレンジ',
  ],
  '/react/state-events/conditional-list': [
    '条件分岐', 'タブ切り替え', 'アコーディオン', 'ステッパー', 'map',
    'key prop', 'フィルタリング', 'ソート', 'Empty State', 'カードギャラリー', 'コーディングチャレンジ',
  ],
  '/react/state-events/forms': [
    '制御コンポーネント', '非制御コンポーネント', 'テキスト入力', 'テキストエリア',
    'セレクトボックス', 'チェックボックス', 'ラジオボタン', 'フォーム送信', 'onSubmit',
    'バリデーション', 'React Hook Form', 'コーディングチャレンジ',
  ],
  '/react/hooks-deep/use-effect': [
    '副作用', 'Side Effect', 'useEffect', '依存配列', 'クリーンアップ関数',
    'API データ取得', 'fetch', 'レースコンディション', 'AbortController', 'タイマー', 'コーディングチャレンジ',
  ],
  '/react/hooks-deep/use-context': [
    'Props Drilling', 'Context', 'createContext', 'Provider', 'useContext',
    'テーマ切り替え', '複数 Context', '認証情報', 'パフォーマンス', 'コーディングチャレンジ',
  ],
  '/react/hooks-deep/use-reducer': [
    'useReducer', 'Reducer', 'Flux', 'dispatch', 'action',
    'TypeScript 型付け', 'Todo アプリ', 'immer', 'ベストプラクティス', 'コーディングチャレンジ',
  ],
  '/react/hooks-deep/memo-callback': [
    '再レンダー', 'React.memo', 'useMemo', 'useCallback', 'メモ化',
    'DevTools Profiler', 'アンチパターン', 'React Compiler', '検索フィルター', 'コーディングチャレンジ',
  ],
  '/react/hooks-deep/custom-hooks': [
    'カスタム Hook', 'useLocalStorage', 'useWindowSize', 'useFetch', 'useDebounce',
    'OSS Hooks', 'テスト方法', 'use API', 'React 19', '設計ガイド', 'コーディングチャレンジ',
  ],
  '/react/css-basics/plain-css': [
    'プレーン CSS', 'CSS Modules', 'ハッシュ化', ':global', 'Vite',
    'className', 'composes', 'typed-css-modules', 'カードコンポーネント',
    'ファイル構成', 'コーディングチャレンジ',
  ],
  '/react/css-basics/css-in-js': [
    'CSS-in-JS', 'CSS アプローチ比較', 'メリット', 'デメリット', 'ゼロランタイム',
    'パフォーマンス', 'SSR', 'vanilla-extract', 'Linaria', 'コーディングチャレンジ',
  ],
  '/react/css-basics/styled-components': [
    'styled-components', 'Props ベース', '動的スタイル', 'v6', 'Extending Styles',
    'SSR', 'ServerStyleSheet', 'グローバルスタイル', 'ThemeProvider', 'テーマ切り替え',
    'keyframes', 'アニメーション', 'コーディングチャレンジ',
  ],
  '/react/css-basics/emotion': [
    'Emotion', 'css prop', 'styled API', 'Composition', 'TypeScript テーマ',
    'babel-plugin', 'styled-components 比較', 'レスポンシブ', 'コーディングチャレンジ',
  ],
  '/react/css-basics/css-patterns': [
    'BEM', 'SMACSS', 'ユーティリティクラス', 'Container クエリ', '@layer',
    'CSS ネスティング', 'カスタムプロパティ', 'デザイントークン', 'レスポンシブ',
    'Fluid Typography', 'コーディングチャレンジ',
  ],
  '/react/tailwind/intro': [
    'ユーティリティファースト', 'Tailwind CSS', 'Vite インストール', 'スペーシング',
    'カラー', 'タイポグラフィ', 'Flexbox', 'Grid', 'ホバー', 'フォーカス', 'カードコンポーネント',
  ],
  '/react/tailwind/responsive-dark': [
    'レスポンシブ', 'ブレイクポイント', 'ダークモード', 'CSS 変数', 'カスタムカラー',
    'アニメーション', 'プロフィールページ',
  ],
  '/react/tailwind/shadcn': [
    'shadcn/ui', 'Button', 'Card', 'Dialog', 'モーダル', 'CSS 変数', 'テーマカスタマイズ',
    '設定画面', 'MUI 比較',
  ],
  '/react/mui/intro': [
    'MUI', 'Material UI', 'インストール', 'ThemeProvider', 'Button', 'Typography',
    'Box', 'Container', 'sx prop', 'ウェルカムページ',
  ],
  '/react/mui/components': [
    'Grid', 'Stack', 'Container', 'TextField', 'Select', 'Checkbox',
    'Alert', 'Snackbar', 'Dialog', 'AppBar', 'Drawer', 'Tabs',
    'Table', 'Card', 'List', 'ダッシュボード',
  ],
  '/react/mui/customization': [
    'createTheme', 'パレット', 'タイポグラフィ', 'オーバーライド', 'スタイリング',
    'デザイントークン', 'ブランドテーマ',
  ],
  '/react/practice-app/api': [
    'fetch API', 'async', 'await', '非同期処理', 'データ取得パターン',
    'カスタムフック', 'axios', 'Todo API',
  ],
  '/react/practice-app/routing': [
    'React Router', 'Routes', 'Route', 'Link', 'NavLink', 'useNavigate',
    'useParams', '動的ルーティング', 'ネストされたルート', 'マルチページ',
  ],
  '/react/practice-app/portfolio': [
    'ポートフォリオ', 'プロジェクト設計', '型定義', 'レイアウト', 'ヘッダー',
  ],
  '/react/practice-app/portfolio-sections': [
    'ポートフォリオ', 'ヒーロー', 'スキル', 'プロジェクトギャラリー', 'フィルター', 'トップページ',
  ],
  '/react/practice-app/portfolio-finish': [
    'ポートフォリオ', '詳細ページ', 'useParams', 'お問い合わせフォーム', 'バリデーション', 'レスポンシブ', 'デプロイ',
  ],
  '/react/api-design/graphql': [
    'GraphQL', 'Query', 'Mutation', 'Subscription', 'Apollo Client', 'urql',
    'スキーマ', 'SDL', 'GraphQL Code Generator', '型生成', 'useQuery', 'useMutation',
    'REST 比較', 'オーバーフェッチ', 'アンダーフェッチ', 'キャッシュ',
  ],
  '/react/api-design/openapi-swagger': [
    'OpenAPI', 'Swagger', 'Swagger UI', 'API 設計', 'REST API', 'YAML',
    'スキーマ定義', 'コード生成', 'orval', 'openapi-typescript', 'openapi-fetch',
    'モックサーバー', 'Prism', 'MSW', 'API ファースト', 'ステータスコード',
    'ページネーション', 'バージョニング',
  ],
  '/react/nextjs-basics/what-is-nextjs': [
    'Next.js', 'レンダリング方式', 'SSR', 'SSG', 'ISR',
    'ファイルベースルーティング', 'Server Components', 'RSC', 'React Vite 比較',
    'CSR', '時間の帯', 'hydration',
  ],
  '/react/nextjs-basics/project-setup': [
    'create-next-app', 'プロジェクト構造', 'ファイル構造', '開発サーバー', 'TypeScript',
    'jsconfig.json', 'next.config.ts', 'srcフォルダ', 'Biome', 'ESLint', 'AGENTS.md',
  ],
  '/react/nextjs-basics/routing': [
    'App Router', 'ファイル規約', '動的ルート', 'slug', 'ルートグループ',
    'Link', 'useRouter', 'usePathname', 'ブログ ルーティング', 'not-found', '404', 'layoutの入れ子',
  ],
  '/react/nextjs-basics/layout': [
    'ルートレイアウト', 'ネストレイアウト', 'ダッシュボード', 'template.tsx',
    'ナビゲーション', 'Metadata API', 'next/font',
    'usePathname', '現在地', 'titleのtemplate', '状態が残る',
  ],
  '/react/nextjs-server/rsc': [
    'Server Components', 'RSC', 'async コンポーネント', 'データ取得パターン', 'Server Client 境界',
  ],
  '/react/nextjs-server/client': [
    'use client', 'Client Component', 'コンポジションパターン', '境界のルール',
    'シリアライズ', '判断フロー',
  ],
  '/react/nextjs-server/data-fetching': [
    'サーバーサイド fetch', 'キャッシュ戦略', '再検証', 'Revalidation',
    '並列データ取得', 'Suspense', 'ストリーミング',
  ],
  '/react/nextjs-server/loading-error': [
    'loading.tsx', 'ローディング UI', 'error.tsx', 'エラー UI', 'not-found.tsx',
    '404', 'グローバルエラー',
  ],
  '/react/nextjs-practice/route-handlers': [
    'route.ts', 'HTTP メソッド', 'GET', 'POST', 'リクエスト', 'レスポンス',
    'お問い合わせフォーム API', 'CORS', 'セキュリティ',
  ],
  '/react/nextjs-practice/server-actions': [
    'Server Actions', 'フォーム', '送信状態', 'useFormStatus', 'データ再検証',
    'revalidatePath', 'TODO アプリ', 'セキュリティ',
  ],
  '/react/nextjs-practice/middleware': [
    'ミドルウェア', 'proxy.ts', 'middleware.ts', 'matcher', 'リダイレクト', 'リライト',
    '認証', 'ヘッダー', 'Cookie',
  ],
  '/react/nextjs-practice/optimization': [
    'next/image', '画像最適化', 'レスポンシブ画像', 'メタデータ API',
    'generateMetadata', 'OG 画像', 'next/font', 'フォント最適化',
  ],
  '/react/nextjs-css/tailwind-mui': [
    'Tailwind CSS セットアップ', 'Tailwind カスタマイズ', 'MUI セットアップ',
    'MUI コンポーネント', 'Tailwind vs MUI', 'shadcn/ui',
    '@theme', '@tailwindcss/turbopack', 'postcss.config.mjs', 'onClickを渡す',
  ],
  '/react/nextjs-css/css-modules-sc': [
    'CSS Modules', 'styled-components', 'Emotion', 'スタイリング比較', '判断フロー',
    'クラス名の衝突', 'レジストリ', 'useServerInsertedHTML', 'FOUC', 'use client',
  ],
  '/react/deploy/vercel': [
    'Vercel', 'デプロイ', '環境変数', 'プレビューデプロイ', 'カスタムドメイン', 'チェックリスト',
    'NEXT_PUBLIC_', 'ロールバック', '再デプロイ', 'Preview', 'Production',
  ],
  '/react/deploy/summary': [
    '学習の振り返り', 'スキルセット', '次に学ぶべきこと', 'プロジェクトアイデア',
    '学習リソース', 'デザイナー × エンジニア',
    '腕試し', '間違いを直す', '復習',
  ],
  '/react/storybook/intro': [
    'Storybook とは', 'なぜ Storybook', 'コンポーネント開発', '4つの問題',
    'デザイナーとエンジニア', 'エコシステム', '画面構成', 'Storybook 9', 'Storybook 8',
  ],
  '/react/storybook/setup': [
    'Storybook 導入', 'インストール', 'ファイル構造', 'main.ts', 'preview.ts',
    '初期画面', 'Next.js', 'TypeScript', '静的ビルド',
  ],
  '/react/storybook/structure': [
    'CSF3', 'Component Story Format', 'Meta', 'Story', 'args', 'argTypes',
    'play 関数', 'インタラクションテスト', 'decorators', 'parameters', 'Docs ページ',
  ],
  '/react/storybook/css': [
    'CSS 環境', 'プレーン CSS', 'CSS Modules', 'Tailwind CSS', 'MUI',
    'styled-components', 'Emotion', '環境別設定',
  ],
  '/react/storybook/figma': [
    'Figma 連携', 'addon-designs', 'Design Tokens', 'Chromatic',
    'ビジュアルリグレッション', '静的サイト公開',
  ],
  '/react/storybook/advanced': [
    'Addons', 'カスタマイズ', 'テスト連携', 'Composition', '複数 Storybook',
    'Storybook 9', 'Storybook 8', '新機能',
  ],
  '/react/architecture/overview': [
    'フロントエンドアーキテクチャ', 'メンタルモデル', 'ディレクトリ構成',
    '状態管理', 'Next.js アーキテクチャ', 'デザインライブラリ', '推奨パターン',
  ],
  '/react/architecture/design-system': [
    'デザインシステム', '階層構造', 'デザイントークン', 'コンポーネント API',
    'スターターキット', 'デザイナー',
  ],
  '/react/architecture/maintenance': [
    '長期運用', 'チーム開発', 'ベストプラクティス', 'テスト戦略', 'パフォーマンス',
    '次のステップ', '55ステップ振り返り',
  ],

  // ===== git-manual =====
  '/git': [
    '環境構築', 'GitHub', 'React', '学習フロー', 'キーボードショートカット',
    'なぜこれを学ぶのか', 'このガイドの特徴', 'AI', 'デザイナー', 'マーケター',
  ],
  '/git/environment/prerequisites': [
    '前提知識', 'Git とは何か', 'GitHub とは何か', 'ターミナルの基本',
    '必要なツール一覧', 'バージョン管理', 'リポジトリ', 'コマンドライン',
  ],
  '/git/environment/cursor': [
    'Cursor インストール', 'Cursor とは', 'インストール手順', 'インストール確認',
    'エディタ', 'AI コーディング', 'VSCode',
  ],
  '/git/environment/git': [
    'Git インストール', 'Git をインストールする理由', 'インストール手順',
    'トラブルシューティング', 'Homebrew', 'バージョン確認',
  ],
  '/git/environment/nodejs': [
    'Node.js インストール', 'Node.js とは', 'npm について', 'インストール手順',
    'パッケージマネージャ', 'JavaScript', 'ランタイム',
  ],
  '/git/github/account': [
    'GitHub アカウント作成', 'GitHub アカウントが必要な理由', 'アカウント作成手順',
    'サインアップ', 'メールアドレス', 'ユーザー名',
  ],
  '/git/github/setup': [
    'Git ローカル設定', 'Git ユーザー情報を設定', 'SSH キーを生成・登録',
    'トラブルシューティング', 'git config', 'user.name', 'user.email', 'SSH',
  ],
  '/git/github/first-repo': [
    '最初のリポジトリ作成', 'リポジトリとは', 'GitHub 上でリポジトリを作成',
    'リポジトリをローカルにクローン', 'リポジトリの構造', 'GitHub Pages',
    'git clone', 'README',
  ],
  '/git/github/markdown': [
    'Markdown 入門', 'なぜ Markdown を覚えるべきなのか', 'Markdown が使われている場所',
    '基本の書き方', 'よく使う応用記法', 'プラットフォームごとの対応状況',
    '実践：README.md を書いてみよう', 'Markdown 早見表',
    '見出し', 'リスト', 'リンク', 'コードブロック', 'テーブル', 'チェックボックス',
    '太字', '斜体', '引用', '水平線', 'GFM',
  ],
  '/git/markdown-prompt/prompt-engineering': [
    'プロンプトエンジニアリング入門', 'なぜ構造化された指示が効くのか',
    'プロンプトの基本構造', 'Before / After：GitHub 関連の例', '実践的なコツ',
    'ChatGPT', 'Claude', 'AI', 'プロンプト', '構造化',
  ],
  '/git/workflow/commit': [
    'ファイル作成と Commit', 'Commit とは', 'ファイルを作成',
    'Git ワークフロー：add → commit → push',
    'git add', 'git commit', 'ステージング', 'コミットメッセージ', 'セーブポイント',
  ],
  '/git/workflow/push-pull': [
    'Push と Pull', 'ローカルとリモートの概念',
    'Push：ローカルの変更を GitHub にアップロード',
    'Pull：GitHub の最新をローカルに取得',
    'Push と Pull のワークフロー',
    'git push', 'git pull', 'origin', 'リモート',
  ],
  '/git/workflow/history': [
    '差分・履歴確認', '差分・履歴を確認する理由',
    'git log：変更履歴を確認', 'git diff：変更内容を確認',
    'GitHub Web UI で確認', 'セルフレビューの重要性',
    'git log', 'git diff', '差分', '履歴', 'コミット履歴',
    '変更を取り消す', 'git restore', 'git reset', 'git revert',
  ],
  '/git/workflow/branch': [
    'ブランチの基本', 'ブランチとは', 'ブランチを作成・切り替え',
    'ブランチで変更を加える', 'ブランチをマージ',
    'git branch', 'git checkout', 'git switch', 'git merge',
    'feature', 'main', '並行開発', 'マージ',
    'コンフリクト（競合）を直す', '競合', 'git merge --abort',
  ],
  '/git/react/setup': [
    'React 開発環境セットアップ', 'React とは', 'React プロジェクトを作成',
    'React プロジェクトの構造', '開発サーバーを起動',
    'npm create', 'Vite', 'コンポーネント', 'JSX',
  ],
  '/git/react/modify': [
    'デザイン変更と Git 管理', 'このセクションの目的',
    'App.js を編集してデザイン変更', 'Git でバージョン管理', '学習成果',
    'CSS', 'スタイル', 'コンポーネント編集',
  ],
  '/git/advanced/wsl2': [
    'WSL2 導入', 'WSL2 とは', '前提条件', 'インストール手順',
    'トラブルシューティング', 'Windows', 'Linux', 'Ubuntu',
  ],
  '/git/advanced/wsl2-ssh': [
    'WSL2 での SSH キー接続', 'SSH キーの確認', 'SSH キーの生成',
    'GitHub に公開キーを登録', 'SSH 接続のテスト', 'Git の SSH 設定確認',
    'リポジトリをクローン', 'ssh-keygen', 'id_ed25519',
  ],
  '/git/advanced/github-cli': [
    'GitHub CLI 導入', 'GitHub CLI のインストール', 'GitHub CLI で認証',
    'GitHub CLI の基本コマンド', '実践例：GitHub CLI でのワークフロー',
    '便利なエイリアス設定', 'gh', 'gh auth', 'gh repo', 'gh pr',
  ],
  '/git/advanced/linux-basics': [
    'Linux/Ubuntu 基礎', 'ターミナルの基本', 'よく使うコマンド',
    'ファイルシステムの理解', 'ユーザーと権限', '実践練習',
    'ls', 'cd', 'mkdir', 'rm', 'chmod', 'sudo',
  ],
  '/git/advanced/vscode': [
    'VSCode 導入', 'VSCode とは', 'インストール手順',
    'おすすめの拡張機能', 'ターミナル統合',
    'WSL2 との統合（Windows ユーザー向け）',
    'Visual Studio Code', '拡張機能', 'Remote WSL',
  ],
  '/git/advanced/integration': [
    '開発環境の統合確認', 'インストール確認', '初めてのプロジェクト作成',
    '実践的な開発フロー', 'Cursor vs VSCode - 使い分け',
    '統合テスト', '環境確認',
  ],
  '/git/ai-agent/overview': [
    'AI コーディング環境の全体像', 'AI コーディングツールって何？',
    'このセクションのゴール', 'ツールは3タイプある',
    'GitHub Copilot', 'Claude Code', 'Cursor', 'Cline',
  ],
  '/git/ai-agent/claude-code-setup': [
    'Claude Code 導入', 'Claude Code とは？', 'このページのまとめ',
    'Anthropic', 'API キー', 'インストール', 'npm',
  ],
  '/git/ai-agent/claude-code-basics': [
    'Claude Code 基本操作', 'このページのゴール', '実践チャレンジ', 'このページのまとめ',
    'リポジトリと接続', 'fetch / pull', '画面で確認',
    'git status', 'git log', '開発サーバー', 'CLAUDE.md',
  ],
  '/git/ai-agent/cursor-cline': [
    'Cursor + Cline 導入', 'Cursor とは？', 'Cline とは？',
    'Cursor と Cline、どっちを使う？', 'このページのまとめ',
    'AI エディタ', 'VSCode 拡張',
  ],
  '/git/ai-agent/sub-tools': [
    '予備ツール', 'Antigravity CLI', 'agy', 'Gemini CLI', 'Warp', 'Google Antigravity',
    'このページのまとめ', 'ターミナル', 'AI ツール',
  ],

  // ===== threejs-manual =====
  '/threejs': [
    '学習フロー',
    'このガイドの特徴',
    'キーボードショートカット',
    '準備はいいですか？',
    'なぜThree.jsなのか', '作りたいもので選ぶ', 'どれくらい使われているか', '使い分け', '技術の選び方', '使用率', 'シェア', '需要',
  ],
  '/threejs/basics/scene': [
    '最小のコードで、1枚描く',
    '軸の向きと、長さの単位',
    'カメラの向き・光・影で、立体に見せる',
    '部品を親と子にして、まとめて動かす',
    'デモの土台も、同じ3つから始まる',
  ],
  '/threejs/basics/camera': [
    '画角と距離で、奥行きの見え方が変わる',
    '4つの値で、写る範囲が決まる',
    '縦長の画面では、横が切れる',
    'nearを小さくしすぎると、遠くの面がちらつく',
    'レンズのぼけを作る',
  ],
  '/threejs/basics/renderer': [
    '設定を1行ずつ書く',
    '画素の比は、幅と高さの両方に効く',
    '設定を変えて、見比べる',
    '1を超える明るさを、画面の範囲に収める',
    '何枚も重ねて、輪郭と影をなめらかにする',
  ],
  '/threejs/basics/geometry': [
    '用意された形を並べる',
    '形は、三角形の集まり',
    '分割数は、画面に写る大きさで決める',
    '角を丸めると、縁に光の線が出る',
    '灯台を、部品までばらす',
  ],
  '/threejs/basics/material': [
    '金属は、周りを映して金属に見える',
    '粗さと金属らしさを、並べて比べる',
    '材質の種類を選ぶ',
  ],
  '/threejs/basics/light': [
    '光を1つずつ足す',
    '光の種類を見比べる',
    '強さの単位は、光の種類で違う',
    '影は、5つの設定で出る',
    '昼から夜へ、光だけを変える',
    '撮影台の光を、主役・輪郭・部屋に分ける',
  ],
  '/threejs/basics/animation': [
    '描き直しを繰り返す',
    '動かす量は、経過した時間から決める',
    '行ったり来たりする動きと、波',
    '止まっていた時間を、1枚で進めない',
  ],
  '/threejs/applied/textures': [
    '描いた絵を、面に貼る',
    '画像の点と、面の点を結ぶUV',
    '色・凹凸・粗さの画像を重ねる',
    '高さの表から、面の向きの画像を作る',
    '画像ファイルを読み込む',
    '画像の大きさは、GPUのメモリで決める',
  ],
  '/threejs/applied/model-loading': [
    '模型を読み込んで、動かす',
    'glTFの中に入っている物',
    '中を開けて見る',
    '大きさと位置を合わせる',
    'ファイルを軽くする',
    '利用条件と、後片付け',
  ],
  '/threejs/applied/interaction': [
    '画面の位置から、触れた物を見つける',
    'canvasの左上を引いてから、割合にする',
    '灯台の部品を選ぶ',
    '押したのか、視点を回したのかを見分ける',
    '調べるのは、1枚に1回にまとめる',
    'マウスが無くても使えるようにする',
  ],
  '/threejs/applied/responsive': [
    '枠の大きさに合わせて描き直す',
    '縦長の画面でも、全体を入れる',
    '画素の細かさも、一緒に合わせ直す',
    'canvasの表示の大きさは、CSSで決める',
    'React Three Fiberでは、親の要素の大きさを決める',
  ],
  '/threejs/applied/orbit-controls': [
    'カメラを、灯台のまわりで回す',
    '慣性は、update()を毎回呼んで進める',
    '動ける範囲を決める',
    '自動回転の速さを、どの画面でもそろえる',
    'ページを送る操作と、3Dの操作を分ける',
    'キーとボタンでも動かせるようにする',
  ],
  '/threejs/applied/post-processing': [
    '明るい所だけを、にじませる',
    'にじみができるまでを、順に見る',
    'パスを足すほど、画面を何度も塗る',
    'ほかの後処理',
  ],
  '/threejs/practical/r3f-basics': [
    '浮きを1つ、床に置く（mesh・args）',
    'タグと、素のThree.jsの書き方の対応',
    'Canvasが引き受ける仕事',
    '動きは、useFrameに書く',
    'useRefで受け取り、直接書き換える',
    '状態を変えると、3Dも変わる（onClick・stopPropagation）',
    'タグとして書けるクラス（extend）',
    'Reactのバージョンに合わせて入れる',
  ],
  '/threejs/practical/r3f-drei': [
    '部屋と影を、付け外しして比べる',
    'Environment：周りの光と、映り込みを決める',
    'Lightformer',
    'ContactShadows：床との境目を引き締める',
    'useGLTF：模型を読み込む',
    'Html：3Dの場所に、HTMLを重ねる',
    'OrbitControls：視点の操作に、範囲を付ける',
    'ほかによく使う部品（Text・Instances・Clone・PerformanceMonitor）',
  ],
  '/threejs/practical/portfolio-scene': [
    '完成した場面（灯台の島）',
    '1つのファイルに、1つの役割',
    '値は、変わる頻度で置き場所を分ける',
    '1枚の空を、場面の全部で使う',
    '1枚を描く順番を決める（useFrameの優先度）',
    '計算の量を抑える',
    'GPUに置いた物を片付ける',
    '重ねる文字を読めるようにする',
    'Next.jsに載せる',
    '自分の作品に作り替える',
  ],
  '/threejs/game-dev/overview': [
    'ゲームを、部品に分ける',
    '1フレームの中の順番を決める',
    '経過時間で動かし、長すぎる分は切り捨てる',
    '毎フレームの処理を、変わる物だけに絞る',
    '自動操縦は、少し先の点へ向ける',
    '翼の先の渦は、点と配列を使い回す',
    'React Three Fiberで書くとき',
  ],
  '/threejs/game-dev/aircraft': [
    '軸を決めて、回す順番を選ぶ',
    '胴体は、断面を並べてつなぐ',
    '翼は、翼型の式から作る',
    '塗装と金属を、実物の見え方に寄せる',
    '舵とプロペラを動かす',
    '操縦のキーを、位置で受け取る',
    'React Three Fiberで書くとき',
  ],
  '/threejs/game-dev/terrain': [
    '高さを1枚の画像に残す',
    '土台の山に、尾根を重ねる',
    '斜面の向きに沿って、溝を刻む',
    '傾きと高さで塗り分ける',
    '影・かすみ・波打ち際で、空と海につなぐ',
    '近くだけを細かく描く',
    'React Three Fiberで書くとき',
  ],
  '/threejs/game-dev/physics': [
    '4つの力を、速さから求める',
    '力を、進む向きと直角の向きに分ける',
    '揚力係数で、つり合う速さが決まる',
    '翼を傾けると曲がり、失速に近づく',
    'ほしい角度から、揚力係数を逆算する',
    '計算の刻みで、結果が変わる',
    'React Three Fiberで書くとき',
  ],
  '/threejs/game-dev/camera': [
    '遅らせるのは、位置ではなく向き',
    '1秒に描く回数が変わっても、同じ速さで近づける',
    '傾きと画角で、旋回と速さを伝える',
    '操縦席から見る',
    '通り過ぎるのを見送る',
    '視点を切り替え、共通の処理で仕上げる',
    'React Three Fiberで書くとき',
  ],
  '/threejs/game-dev/hud-gameloop': [
    '状態を1つの変数で持ち、決まった順番で進める',
    '輪の面を横切ったかで、通過を調べる',
    '計器を、3Dに重ねた2Dの画面に描く',
    '画面の外にある輪の方向を示す',
    'キーと指の入力を、同じ値にそろえる',
    '失敗しても、続きから遊べるようにする',
    '出来事を文でも伝え、いつでもやめられるようにする',
    'React Three Fiberで書くとき',
  ],
  '/threejs/dataviz/overview': [
    '題材：架空の港の海底',
    'この編で組み立てるもの',
    '計測データの3D可視化',
    '海底地形',
    '測量船と漁船のデータ',
    'カメラを、距離と2つの角度で置く（球面座標）',
    '同じ形を、まとめて大量に置く（InstancedMesh）',
  ],
  '/threejs/dataviz/grid-terrain': [
    '格子データの形',
    '頂点と三角形：BufferGeometry',
    '頂点とインデックス',
    '法線：computeVertexNormals',
    '架空の水深データを作る（fBm）',
    '高さの強調と、値のない目（欠損値・NaN）',
    '標本化定理',
    '切り口を、同じ方法で埋める',
    '三角形の辺を、面に重ねて描く（fwidth）',
  ],
  '/threejs/dataviz/color-mapping': [
    '頂点色',
    '色の補間とカラーマップ',
    '色空間：sRGBとリニア',
    '光を当てても、凡例の色からずらさない',
    '凡例',
    '等深線：マーチングスクエア',
    '線を、地形に沿う細い帯で描く',
  ],
  '/threejs/dataviz/shading': [
    '明るさは、法線と光の向きの角度で決まる',
    '環境光（environment・PMREMGenerator）',
    'くぼみの暗さ：アンビエントオクルージョン（AO・aoMap）',
    '影：シャドウマップ',
    '影のずらし（shadow bias・normalBias）',
    '影の範囲',
    'ShadowMaterial',
    '影は、変わったときだけ撮り直す',
  ],
  '/threejs/dataviz/glsl-basics': [
    'GLSL',
    'ShaderMaterialで地形を塗る',
    'attribute・uniform・varying',
    '頂点シェーダー',
    'フラグメントシェーダー',
    '等深線：どこでも同じ太さで引く（fwidth）',
    'シェーダーのエラーを読む',
  ],
  '/threejs/dataviz/underwater': [
    '透過と屈折（transmission）',
    '水の上の物は、水より後に描く',
    '厚みによる色：attenuationColor',
    'フレネル：斜めから見るほど、空が映る',
    'onBeforeCompile：標準の材質に処理を足す',
    '水中の光：赤い光から先に失われる',
    'スネルの窓・全反射',
    '光の揺らぎ：集光模様（コースティクス）',
    '光の筋',
  ],
  '/threejs/dataviz/particles': [
    'Points：パーティクル',
    '遠い粒は小さく暗く、手前の粒はぼかす',
    '動きをGPUで計算する',
    '加算合成と、透明な物の描く順（renderOrder）',
    '魚の群れ：1匹の形から、何百匹も描く（インスタンシング）',
    '海草',
    'マリンスノー',
  ],
  '/threejs/dataviz/picking': [
    '画面の点から、地形の点を求める（Raycaster）',
    'クリックで値を読む',
    '3Dの点に、文字のラベルを付ける',
    '回転のドラッグとクリックを分ける',
    'キーボードでも、同じ地点を選べるようにする',
    '断面図',
    '図はSVGで描く',
  ],
  '/threejs/dataviz/react': [
    'ReactとThree.jsの持ち物を分ける',
    '作成と破棄、値の受け渡し（useEffect）',
    'Strict Mode',
    '破棄で片付けるもの（dispose）',
    'プレビューのコードを、自分のアプリへ移す',
    'React Three Fiberとの使い分け',
  ],
  '/threejs/dataviz/performance': [
    '測る項目（fps・ドローコール・renderer.info）',
    '条件を変えて測る',
    'どの描画の工夫に、どれだけかかるか',
    '画素の密度（devicePixelRatio）',
    '軽くする手立て',
    'GPUメモリ',
    'LOD',
    'コンテキストの消失',
  ],
  '/threejs/dataviz/workflow': [
    '新しさと正確さが違うデータを重ねる',
    '測れた幅は、目の数ではなくmで決める',
    '推定した所は、確かでないと分かるように描く',
    '判定は、表示の値ではなくデータで行う',
    'モックAPI',
    '409競合',
    '422入力エラー',
  ],
  '/threejs/ocean/gerstner': [
    'Gerstner波',
    'ゲルストナー波',
    '海面',
    '波長と速さ',
    '尖り具合',
    '波の重ね合わせ',
  ],
  '/threejs/ocean/normals': [
    '法線',
    'dFdx dFdy',
    '式の微分',
    '有限差分',
    '法線の可視化',
  ],
  '/threejs/ocean/color': [
    '空のグラデーション',
    '映り込み',
    'reflect',
    '泡',
    'トーンマッピング',
    '色空間',
    'outputColorSpace',
  ],
  '/threejs/ocean/finish': [
    'GLSLのノイズ',
    'fbm',
    'さざ波',
    'prefers-reduced-motion',
    '雲のノイズ',
    'Water Sky',
  ],
  '/threejs/ocean/sky': [
    '大気の散乱',
    'レイリー散乱',
    'ミー散乱',
    '夕焼けの色',
    'ボリュームの雲',
    'レイマーチング',
    'LUT',
  ],
  '/threejs/ocean/fft': [
    'FFTの海',
    '高速フーリエ変換',
    'JONSWAPスペクトル',
    '風速と波の高さ',
    'うねり',
    'ヤコビアン',
    'EXT_color_buffer_float',
  ],
  '/threejs/ocean/surface': [
    '太陽の反射',
    'ミップマップと分散',
    'フレネル',
    '波を透ける光',
    '泡の模様',
    'ちらつき',
  ],
  '/threejs/ocean/hdr': [
    'トーンマッピング',
    'AgX',
    'ブルーム',
    '自動露出',
    'ディザ',
    'EffectComposer',
    'MSAA samples',
  ],
  '/threejs/ocean/voyage': [
    '浮力',
    'readPixels fenceSync',
    '平面の映り込み',
    '航跡',
    '天候の切り替え',
    '解像度の自動調整',
  ],
  '/threejs/modeling/lighthouse': [
    'Blender',
    'bpy',
    '3Dモデリング',
    'GLBの書き出し',
    'AIのCLI',
    '面の向き 裏返り',
    'ポリゴン数',
  ],
  '/threejs/modeling/crane': [
    'クレーン',
    '原点の移動',
    '親子付け ペアレント',
    '回転の中心',
    'めり込みの検査',
    'getObjectByName',
    '荷物を運ぶ操作',
  ],

  // ===== claude-code-manual =====
  '/claude-code': ['対象となるエンジニア', '学習のロードマップ', 'ガイドの特徴', '準備はよろしいですか'],
  '/claude-code/getting-started/why-claude-code': ['ターミナルファーストのAIエージェント', '他のAIコーディングツールとの違い', 'エージェンティック開発の実践', 'Copilot', 'Cursor'],
  '/claude-code/claude-intro/claude-code-intro': ['設計コンセプト', '主要な機能カテゴリ', '信頼と安全性のモデル', 'IDE統合', '導入手順', 'キーボードショートカット', 'CLI'],
  '/claude-code/claude-intro/install-setup': ['インストール', '認証の設定', 'プロジェクトの初期化', '基本的な起動オプション', 'npm', 'API キー'],
  '/claude-code/claude-intro/slash-commands': ['コア操作コマンド', 'セッション管理', 'コスト・コンテキスト監視', '設定・診断', '開発ワークフロー', 'その他のユーティリティ', 'カスタムコマンド', 'クイック入力プレフィックス', '/help', '/init', '/clear', '/compact', '/cost'],
  '/claude-code/claude-core/context-management': ['CLAUDE.md メモリ階層', '@import構文とルール管理', '自動メモリ', '.claudeignore', '秘匿情報の保護', 'コンテキスト使用量の監視'],
  '/claude-code/claude-core/security-permissions': ['承認フロー', 'Human-in-the-loop', 'パーミッションモード', 'パーミッションルール', 'サンドボックス', '設定ファイルの優先順位', 'allow', 'deny'],
  '/claude-code/claude-core/token-optimization': ['コスト監視コマンド', '自動コンパクション', 'Effort Level', '推論強度', 'コスト削減のベストプラクティス', 'トークン'],
  '/claude-code/claude-core/extended-thinking': ['モデルファミリーと選択基準', 'Effort Level', '推論深度の制御', '拡張思考', 'Extended Thinking', 'タスク別の推奨設定', 'Opus', 'Sonnet', 'Haiku'],
  '/claude-code/mcp/mcp-setup': ['アーキテクチャの理解', 'MCPサーバの追加', 'MCPスコープ', 'MCP管理コマンド一覧', 'チームでのMCP共有', 'Model Context Protocol'],
  '/claude-code/mcp/mcp-practical': ['デザイン → コード', 'ドキュメント参照', 'コード理解・ナビゲーション', 'ブラウザ自動化', '監視・バックエンド連携', '実践的なプロンプト例', 'HTTP MCPとOAuth認証', 'Figma', 'Sentry', 'Puppeteer'],
  '/claude-code/agent-extensions/subagents': ['マルチエージェント・オーケストレーション', 'ビルトインサブエージェント', 'カスタムエージェントの定義', 'バックグラウンド実行と監視', '並列処理'],
  '/claude-code/agent-extensions/custom-skills': ['Skills', 'スキル', 'カスタムスラッシュコマンド', 'Hooks', 'ライフサイクルフック', '使い分けガイド'],
  '/claude-code/ai-coding-agents/antigravity-cli': ['Antigravity CLI', 'agy', 'Gemini CLI', 'Google', '無料枠', 'Agent Mode', 'GEMINI.md', 'AGENTS.md', 'MCP', 'agy -p', 'agy login', 'agy plugin import', 'agy acp', 'サンドボックス', '移行'],
  '/claude-code/ai-coding-agents/openai-codex': ['OpenAI Codex', 'Codex CLI', 'ChatGPT', 'AGENTS.md', 'サンドボックス', '承認モード', 'Codex Cloud', 'codex exec', 'codex review', '@codex review', 'サブエージェント', 'スキル', 'フック', '--full-auto', 'IDE拡張'],
  '/claude-code/ai-coding-agents/github-copilot': ['GitHub Copilot', 'コード補完', 'Copilot Chat', 'Copilot CLI', 'Copilot cloud agent', 'コーディングエージェント', 'エージェントモード', 'copilot-instructions.md', 'プレミアムリクエスト', 'AIクレジット', 'モデル選択'],
  '/claude-code/ai-coding-agents/amazon-q-developer': ['Amazon Q Developer', 'AWS', 'Kiro', 'Builder ID', 'IAM Identity Center', 'コード変換', 'Java アップグレード', 'エージェンティックコーディング', 'Bedrock', 'セキュリティスキャン'],
  '/claude-code/ai-coding-agents/choosing-tools': ['ツール比較', '使い分け', '選定基準', '料金比較', 'エコシステム', 'Claude Code', 'Antigravity CLI', 'agy', 'Gemini CLI', 'Codex', 'Copilot', 'Amazon Q'],
  '/claude-code/claude-core/context-engineering': ['コンテキストエンジニアリング', 'context window', 'トークン管理', '/clear', '/compact', '/rewind', '/btw', '@import', 'Repository Impact Map', 'prompt cache', '1-hour cache', 'subagent context'],
  '/claude-code/best-practices/harness-engineering': ['ハーネスエンジニアリング', 'harness', 'Agent = Model + Harness', 'Constrain Inform Verify Correct', 'guides sensors', 'Managed Agents', 'meta-harness', 'brain hands session', 'Martin Fowler'],
  '/claude-code/multi-ai/agent-docs': ['CLAUDE.md', 'AGENTS.md', 'ARCHITECTURE.md', '3 層構造', 'アーキテクチャ', '意思決定', 'ADR', 'SSOT', '@import', 'ツール非依存', '.claude/rules', 'paths', 'compact'],
  '/claude-code/multi-ai/design-md': ['DESIGN.md', 'Google Labs', 'Stitch', 'デザイントークン', 'front matter', 'WCAG', 'コントラスト比', 'Tailwind', 'DTCG', 'lint', 'デザインシステム'],
  '/claude-code/reference/troubleshooting': ['よくある問題', 'FAQ', 'トラブルシューティング'],
  '/claude-code/reference/claude-cheatsheet': ['スラッシュコマンド', 'コア操作', 'セッション管理', '設定・ワークフロー', 'CLI 起動オプション', 'キーボードショートカット', 'CLAUDE.md の構成', 'パーミッションモード'],
  '/claude-code/best-practices/effective-workflows': ['検証可能な指示を与える', 'Explore → Plan → Implement → Commit', '具体的なコンテキストを提供する', 'セッション管理', 'Fast Mode の活用', 'よくあるアンチパターン', 'ワークフロー設計'],
  '/claude-code/best-practices/spec-driven-dev': ['SDD', 'Spec-Driven Development', '仕様駆動開発', 'TDD との違い', 'SDD のワークフロー', 'CLAUDE.md と仕様ファイルの連携'],
  '/claude-code/best-practices/testing-debugging': ['テスト駆動の開発フロー', 'Writer/Reviewer パターン', 'エラーの根本原因を特定するプロンプティング', 'Subagents を使ったコードレビュー', 'スクリーンショットベースの UI デバッグ', 'ファンアウト: 大規模移行での並列処理'],
  '/claude-code/hooks-advanced/hooks-guide': ['Hooks とは', 'Hook イベント一覧', '3つの Hook タイプ', 'Matcher によるフィルタリング', '入出力の仕様', '設定ファイルの配置スコープ', 'PreToolUse', 'PostToolUse', 'command', 'prompt', 'agent'],
  '/claude-code/hooks-advanced/hooks-recipes': ['デスクトップ通知', 'ファイル編集後の自動フォーマット', '保護ファイルへの編集ブロック', 'コンパクション後のコンテキスト再注入', 'ツール使用の監査ログ', 'Prompt Hook: タスク完了チェック', 'Agent Hook: テスト実行による検証'],
  '/claude-code/ci-cd/github-actions': ['claude-code-action の概要', 'セットアップ手順', 'トリガーイベント', '主要パラメータ', 'セキュリティと権限', '実践パターン', 'GitHub Actions'],
  '/claude-code/ci-cd/headless-mode': ['パイプモード', '自動化スクリプト', '権限の自動承認', 'サンドボックス環境', 'SDK によるプログラム的な利用', 'ヘッドレス実行の主要オプション', '-p', '--dangerously-skip-permissions'],
  '/claude-code/ide-agent-teams/ide-integration': ['VS Code 連携', 'JetBrains 連携', 'ターミナル統合のセットアップ', 'デスクトップアプリ', '実践的な使い分け', 'IDE 共通の操作ヒント'],
  '/claude-code/ide-agent-teams/agent-orchestration': ['マルチエージェントの概要', 'Agent Teams の表示モード', 'Git ワークツリーによる分離', 'Subagents とマルチインスタンスの違い', 'エージェント間の情報共有', 'マルチエージェントのベストプラクティス'],
  '/claude-code/ide-agent-teams/plugins-ecosystem': ['プラグインの概要', 'プラグインの管理', 'プラグインの発見', 'カスタムスラッシュコマンド', 'MCP エコシステムとの連携', 'プラグイン開発の基本'],
  '/claude-code/multi-ai/multi-ai-coexistence': ['なぜマルチ AI 戦略が必要か', '主要 AI コーディングツールの比較', 'ハイブリッドアーキテクチャの設計', '機能分担パターン', 'スキルの共通化', '段階的導入ガイド'],
  '/claude-code/multi-ai/three-cli-flow': ['連携フロー', 'Claude Code', 'Codex', 'agy', 'Antigravity CLI', '役割の分け方', '依頼書', '指摘を裁く', 'worktree', 'codex-plugin-cc', '/codex:review', '利用枠', 'レビュー'],
  '/claude-code/multi-ai/three-cli-review-script': ['2つのCLIのレビュー', 'Codex', 'agy', 'review.sh', 'cross-review', 'JSON Schema', '--output-schema', '--json-schema', 'jq', 'スキル', '終了コード', '自動化'],
  '/claude-code/multi-ai/single-source-of-truth': ['なぜ SSOT が必要か', '階層的ルール管理', 'SSOT 運用のベストプラクティス', 'シングルソースオブトゥルース'],

  // ===== ai-ml-manual =====
  '/ai-ml': [
    'AI', 'Python', '機械学習', 'ディープラーニング', 'LLM', 'LMOps',
    'なぜPythonなのか', '作りたいもので選ぶ', 'どれくらい使われているか', '使い分け', '技術の選び方', '使用率', 'シェア', '需要',
  ],
  '/ai-ml/ai-overview/landscape': [
    'AI', 'ML', 'DL', 'LLM', '全体像', 'Transformer', 'ChatGPT', 'Claude',
    'ニューラルネットワーク', 'RAG', 'ベクトル検索', '画像生成',
  ],
  '/ai-ml/ai-overview/ml-concepts': [
    '教師あり学習', '教師なし学習', '強化学習', '分類', '回帰',
    '特徴量', 'ラベル', '過学習', '汎化', 'クラスタリング',
  ],
  '/ai-ml/python-ml/python-setup': [
    'Python', 'pyenv', 'venv', 'pip', 'Jupyter', 'Google Colab',
    'Miniconda', '環境構築', 'VS Code',
  ],
  '/ai-ml/python-ml/python-basics': [
    'Python', '基本文法', 'リスト内包表記', '関数', 'クラス',
    'JavaScript 比較', '型ヒント', 'f-string', 'スライシング',
  ],
  '/ai-ml/python-ml/data-libraries': [
    'NumPy', 'Pandas', 'Matplotlib', 'ndarray', 'DataFrame',
    'CSV', 'グラフ', '散布図', 'ヒストグラム', 'データ前処理',
  ],
  '/ai-ml/python-ml/python-practice': [
    'Python 実践', 'ユースケース', 'CSV', 'Pandas', 'requests', 'API',
    'スクレイピング', 'BeautifulSoup', 'Pillow', '画像処理', 'JSON', 'YAML',
    'テキスト前処理', '正規表現', 'pathlib', 'CodingChallenge',
  ],
  '/ai-ml/ml-fundamentals/supervised': [
    '教師あり学習', 'scikit-learn', '分類', '回帰', '決定木',
    'ランダムフォレスト', 'SVM', '過学習', 'train_test_split', 'Iris',
  ],
  '/ai-ml/ml-fundamentals/deep-learning': [
    'ディープラーニング', 'ニューラルネットワーク', 'CNN', 'RNN',
    'Transformer', 'PyTorch', 'TensorFlow', 'GPU', '転移学習', 'Google Colab',
  ],
  '/ai-ml/lmops/llm-basics': [
    'LLM', '大規模言語モデル', 'Transformer', 'トークン', 'Embedding',
    'Anthropic API', 'プロンプトエンジニアリング', 'RAG', 'ベクトル検索',
    'Few-shot', 'Chain-of-Thought', 'Pinecone', 'Chroma', 'pgvector',
  ],
  '/ai-ml/lmops/lmops-workflow': [
    'LMOps', 'MLOps', 'RAG パイプライン', 'LangChain', 'Chroma',
    'ファインチューニング', 'トークン', 'コスト最適化', 'ガードレール',
    '評価', 'Langfuse', 'ハルシネーション', 'AI 倫理',
  ],
  '/ai-ml/jev/jev-overview': [
    'Jev', 'TypeSafe AI', 'System One', 'システムワン', '確率', '分類', '判断',
    '非自己回帰', 'LLMとの違い', 'LLMジャッジ', 'ルーティング',
  ],
  '/ai-ml/jev/jev-account': [
    'Jev', 'アカウント', 'APIキー', 'ウェイトリスト', '課金', 'クレジットカード', '前払い',
    'Vercel AI Gateway', '予算', '請求', 'キーの管理', 'コンソール',
  ],
  '/ai-ml/jev/jev-setup': [
    'Jev', '環境構築', 'TYPESAFE_API_KEY', '@typesafe-ai/sdk', 'typesafe-sdk',
    'npm install', 'uv add', 'TypeSafeClient', 'systemOne', 'system_one', 'jev-latest', '.env',
  ],
  '/ai-ml/jev/jev-primitives': [
    'Jev', 'noul', 'choice', 'score', '質問型', '確率', 'confidence', 'probabilities',
    '期待値', 'ルーブリック', 'criteria', 'instructions', 'キャリブレーション',
  ],
  '/ai-ml/jev/jev-state-design': [
    'Jev', 'state', '質問設計', '一括評価', 'バッチ', 'リトライ', 'タイムアウト',
    'RateLimitError', 'AuthenticationError', 'usage', 'input_tokens', 'モデル一覧',
  ],
  '/ai-ml/jev/jev-app-ideas': [
    'Jev', 'サンプルアプリ', 'アイデア', 'ユースケース', '日常生活', 'デザイナー', '家計簿', 'UI文言', 'ユーザーの声', '医療', 'マーケティング',
    '仕分け', 'ジャッジ', 'SLO', 'ゲーム', '飛行機', 'フライトシミュレーター', '衝突回避', '天候', '帰還', '事例',
  ],
  '/ai-ml/jev/jev-triage-app': [
    'Jev', 'サンプルアプリ', '問い合わせ', 'メール', 'チャット', '選別', '振り分け', 'トリアージ',
    '担当チーム', '緊急度', 'choice', 'noul', 'しきい値', 'どれでもない',
    'Next.js', 'Route Handler', 'React', 'TypeScript', 'confidence',
  ],
  '/ai-ml/jev/jev-chart-picker-app': [
    'Jev', 'サンプルアプリ', '可視化', 'グラフ', 'チャート', '図の選択', '折れ線', '棒グラフ', '散布図', '積み上げ',
    '強調', 'データの要約', '外れ値', 'SVG', '描画の切り替え', 'choice', 'noul', 'confidence',
  ],
  '/ai-ml/jev/jev-dashboard-app': [
    'Jev', 'サンプルアプリ', 'ダッシュボード', '指標', '一括採点', 'fan-out', '並べ替え', '強調',
    'レイアウト', 'ヒートマップ', 'マーケティング', '訴求', 'セグメント', 'score', '同点', 'タイブレーク',
  ],
  '/ai-ml/jev/jev-design-search-app': [
    'Jev', 'サンプルアプリ', 'デザイン', '案の比較', '評価関数', '組み合わせ', '重み付け', '合成',
    'ボタン', 'ラベル', '順位', '揺れ', 'ノイズ', 'confidence', '決められない', 'score',
  ],
  '/ai-ml/jev/jev-flight-app': [
    'Jev', 'サンプルアプリ', '自動操縦', 'フライト', '制御ループ', 'Three.js', '3D', 'ゲーム',
    '衝突回避', '判断の周期', 'ガード', '安全', 'choice', 'noul', 'confidence',
  ],
  '/ai-ml/jev/jev-advanced': [
    'Jev', '応用', '信頼度ゲート', 'confidence gate', 'LLMジャッジ', 'ハーネス',
    '評価', 'しきい値', 'コスト', '制約', 'ガードレール', '人の確認',
  ],
  '/ai-ml/jev/jev-adoption': [
    'Jev', '導入', '既存アプリ', '置き換え', 'LLMの置き換え', 'ガードレール', '振り分け',
    '測り方', '基準', 'しきい値', 'フォールバック', '段階導入', 'opt-in', '入れない判断',
  ],
  '/ai-ml/jev/jev-deploy': [
    'Jev', 'デプロイ', 'Vercel', '環境変数', 'TYPESAFE_API_KEY', '本番', '公開',
    '回数制限', 'Origin', '予算上限', '修了チェック', '振り返り', '次に学ぶこと',
  ],

  // ===== ux-design-manual =====
  '/ux-design': [
    'UX デザイン', 'ユーザー体験', 'UI', 'リサーチ', 'プロトタイプ',
  ],
  '/ux-design/ux-foundations/what-is-ux': [
    'UX', 'UI', 'ユーザー体験', 'ユーザー体験の5要素', 'Garrett',
    '戦略', '要件', '構造', '骨格', '表層',
  ],
  '/ux-design/ux-foundations/design-process': [
    'ダブルダイヤモンド', 'デザインプロセス', 'アジャイル UX', 'リーン UX',
    'Discover', 'Define', 'Develop', 'Deliver',
  ],
  '/ux-design/ux-foundations/design-thinking': [
    'デザイン思考', 'd.school', '共感', '問題定義', 'Ideate',
    'プロトタイプ', 'テスト', 'How Might We', 'ブレインストーミング',
  ],
  '/ux-design/research/user-research': [
    'ユーザーリサーチ', 'インタビュー', 'アンケート', 'A/B テスト',
    '行動観察', 'アナリティクス', '定性', '定量', 'Hotjar',
  ],
  '/ux-design/research/persona-journey': [
    'ペルソナ', 'ジャーニーマップ', 'エンパシーマップ', 'タッチポイント',
    'カスタマージャーニー', '感情曲線',
  ],
  '/ux-design/ia-wireframe/information-architecture': [
    '情報アーキテクチャ', 'IA', 'サイトマップ', 'ナビゲーション',
    'カードソーティング', 'ラベリング', 'ブレッドクラム',
  ],
  '/ux-design/ia-wireframe/wireframe': [
    'ワイヤーフレーム', 'Lo-fi', 'Hi-fi', 'レイアウト',
    'F パターン', 'Z パターン', 'モバイルファースト', 'レスポンシブ',
  ],
  '/ux-design/ui-design/visual-design': [
    'ビジュアルデザイン', '近接', '整列', '反復', 'コントラスト',
    '色彩理論', 'タイポグラフィ', 'WCAG', 'ゲシュタルト', '余白',
  ],
  '/ux-design/ui-design/design-system': [
    'デザインシステム', 'デザイントークン', 'Atomic Design',
    'Material Design', 'Figma', 'コンポーネントライブラリ', 'バリアント',
  ],
  '/ux-design/prototyping/figma-prototype': [
    'Figma', 'プロトタイプ', 'オートレイアウト', 'Dev Mode',
    'スマートアニメート', 'インタラクション', 'v0', 'Figma AI',
  ],
  '/ux-design/for-designers/design-tokens-for-designers': [
    'デザイントークン', 'デザイナー向け', 'Figma Variables', 'Collection',
    'Mode', 'Alias', '役割名', 'セマンティック', '命名', 'ダークモード',
    '共通言語',
  ],
  '/ux-design/for-designers/component-thinking': [
    'コンポーネント', 'コンポーネント思考', 'デザイナー向け', 'バリアント',
    'Main Component', 'インスタンス', 'Component Property', 'props',
    'ハンドオフ', '軸設計', '部品化',
  ],
  '/ux-design/for-designers/ai-collaboration-with-tokens': [
    'AI 駆動開発', 'デザイナー向け', 'プロンプト', 'トークン名',
    '再現性', '一貫性', 'デザイン仕様', 'テンプレート', '共通言語',
    'デザインシステム',
  ],
  '/ux-design/evaluation/usability-testing': [
    'ユーザビリティテスト', 'ヒューリスティック評価', 'Nielsen',
    'SUS', 'タスク完了率', 'NPS', '改善サイクル', 'A/B テスト',
  ],

  // ===== api-manual =====
  '/api': [
    'このマニュアルについて', 'API 設計', 'OpenAPI', 'Swagger', 'REST', 'カリキュラム', '学習の進め方',
  ],
  '/api/quickstart': [
    'クイックスタート', '現場', '緊急', '最短', '学習フロー', 'フロントエンド', 'FE',
    'バックエンド苦手', 'データベース苦手', '要点', 'ロードマップ', '最初に読む', 'survival',
  ],
  '/api/basics/what-is-api': [
    'API とは', 'Application Programming Interface', 'Web API', 'クライアント', 'サーバー',
    'インターフェース', '契約', 'リクエスト', 'レスポンス', 'エンドポイント', 'JSON',
  ],
  '/api/basics/http': [
    'HTTP', 'リクエスト', 'レスポンス', 'メソッド', 'ヘッダー', 'ボディ', 'ステータスコード',
    'URL', 'URI', 'ステートレス', 'HTTPS', 'Content-Type', 'curl',
  ],
  '/api/basics/rest': [
    'REST', 'RESTful', 'Roy Fielding', 'リソース指向', 'ステートレス', '統一インターフェース',
    'HATEOAS', 'Richardson 成熟度モデル', '冪等性', 'キャッシュ',
  ],
  '/api/basics/resources': [
    'リソース設計', 'URI 設計', '名詞', '複数形', 'コレクション', 'ネスト', 'パスパラメータ',
    'クエリパラメータ', '命名規則', 'ケバブケース', 'URL 設計',
  ],
  '/api/data-modeling/er-diagram': [
    'ER図', 'データモデリング', 'エンティティ', '属性', 'リレーション', '多重度', 'カーディナリティ',
    '主キー', '外部キー', 'Crow\'s foot', '一対多', '多対多', '関連', 'mermaid',
  ],
  '/api/data-modeling/normalization': [
    '正規化', '第1正規形', '第2正規形', '第3正規形', '1NF', '2NF', '3NF',
    '非正規化', '冗長', '更新異常', '関数従属', 'データ整合性', 'トレードオフ',
  ],
  '/api/data-modeling/design-flow': [
    '設計フロー', '要件', '概念モデル', '論理モデル', '物理モデル', 'モデル定義',
    'リソース設計', 'ER から API', 'エンティティとリソース', '設計プロセス', 'ドメインモデル',
  ],
  '/api/data-modeling/worked-example': [
    '実践', '設計例', '要件定義', 'ER図', 'テーブル定義', 'OpenAPI', 'エンドポイント',
    '一気通貫', 'ブログ', 'ハンズオン', 'ウォークスルー',
  ],
  '/api/rest-design/http-methods': [
    'HTTP メソッド', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE', '冪等性', '安全性',
    'CRUD', 'リソース操作', 'べき等',
  ],
  '/api/rest-design/status-codes': [
    'ステータスコード', '200', '201', '204', '400', '401', '403', '404', '409', '422', '500',
    '2xx', '4xx', '5xx', 'Location ヘッダー', '成功', 'クライアントエラー', 'サーバーエラー',
  ],
  '/api/rest-design/request-response': [
    'リクエスト設計', 'レスポンス設計', 'リクエストボディ', 'レスポンスボディ', 'JSON',
    'エンベロープ', 'メタデータ', 'Content-Type', 'Accept', 'ヘッダー', '一貫性',
  ],
  '/api/rest-design/pagination': [
    'ページネーション', 'オフセット', 'カーソル', 'limit', 'offset', 'cursor', 'フィルタ',
    'ソート', 'sort', 'filter', 'キーセットページネーション', 'リンクヘッダー',
  ],
  '/api/rest-design/error-handling': [
    'エラー設計', 'エラーレスポンス', 'Problem Details', 'RFC 9457', 'RFC 7807',
    'エラーコード', 'バリデーションエラー', '422', 'エラーメッセージ', '一貫性',
  ],
  '/api/rest-design/caching': [
    'HTTP キャッシュ', 'Cache-Control', 'ETag', '条件付きリクエスト', '304 Not Modified',
    'If-None-Match', 'If-Modified-Since', 'Last-Modified', 'max-age', 'no-store',
    'private', 'public', '再検証', 'CDN', '帯域削減',
  ],
  '/api/rest-design/idempotency': [
    'べき等キー', 'Idempotency-Key', 'べき等性', 'リトライ', '安全な再送', '二重作成防止',
    'POST', 'ネットワーク障害', 'タイムアウト', '重複排除', '決済',
  ],
  '/api/build/rate-limiting': [
    'レート制限', 'スロットリング', '429', 'Too Many Requests', 'Retry-After',
    'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'トークンバケット', '固定ウィンドウ',
    'スライディングウィンドウ', 'クォータ', 'DoS 対策',
  ],
  '/api/build/webhooks': [
    'Webhook', '非同期 API', 'イベント駆動', 'コールバック', 'HMAC 署名', '署名検証',
    'リトライ', '冪等性', 'イベント配信', 'ペイロード', 'ポーリング', '202 Accepted',
  ],
  '/api/quality/observability': [
    '可観測性', 'Observability', 'ロギング', 'トレーシング', 'メトリクス', '相関 ID',
    'Correlation ID', 'リクエスト ID', '分散トレーシング', 'OpenTelemetry', 'SLI', 'SLO',
  ],
  '/api/openapi/what-is-openapi': [
    'OpenAPI', 'Swagger', 'OpenAPI Specification', 'OAS', 'API 仕様', '契約', 'スキーマ',
    'YAML', 'JSON', 'ドキュメント', 'openapi.json', '正本', 'Source of Truth',
  ],
  '/api/openapi/document-structure': [
    'OpenAPI ドキュメント', 'openapi', 'info', 'paths', 'components', 'servers',
    'operation', 'parameters', 'requestBody', 'responses', 'tags', 'YAML 構造',
  ],
  '/api/openapi/schema-components': [
    'スキーマ', 'components', 'schemas', '$ref', '再利用', 'JSON Schema', 'type', 'properties',
    'required', 'enum', 'allOf', 'oneOf', 'nullable', 'モデル定義',
  ],
  '/api/openapi/swagger-ui': [
    'Swagger UI', 'Redoc', 'API ドキュメント', 'Try it out', 'Execute', 'Authorize',
    'インタラクティブ', 'docs', 'ドキュメント生成', 'スキーマ表示',
  ],
  '/api/openapi/schema-first': [
    'スキーマファースト', 'デザインファースト', 'コードファースト', '型生成',
    'openapi-typescript', 'コード生成', '契約駆動', 'モック', 'SDK 生成', 'ワークフロー',
  ],
  '/api/build/mock-server': [
    'モックサーバー', 'Prism', 'スタブ', 'モック', 'フロントエンド先行', '並行開発',
    'example', 'レスポンス例', 'API シミュレーション',
  ],
  '/api/build/validation': [
    'バリデーション', '入力検証', 'スキーマ検証', 'Zod', 'JSON Schema', '422',
    'リクエスト検証', '型安全', 'サニタイズ', '境界値', '防御的設計',
  ],
  '/api/build/auth': [
    '認証', '認可', 'Authentication', 'Authorization', 'API キー', 'Bearer トークン',
    'JWT', 'OAuth 2.0', 'スコープ', '401', '403', 'securityScheme',
  ],
  '/api/build/versioning': [
    'バージョニング', 'API バージョン', 'URL バージョニング', 'ヘッダーバージョニング',
    'v1', '後方互換', '破壊的変更', '非推奨', 'Deprecation', 'Sunset',
  ],
  '/api/quality/contract-testing': [
    '契約テスト', 'Contract Testing', 'Pact', 'コンシューマ駆動契約', 'CDC',
    'プロバイダ', 'コンシューマ', '契約のズレ', '型契約', 'スキーマ検証', 'CI',
  ],
  '/api/quality/linting': [
    'Lint', 'Spectral', 'スタイルガイド', 'API ガバナンス', 'ルールセット', '命名規則チェック',
    'OpenAPI 検証', '静的解析', 'CI 連携', '一貫性',
  ],
  '/api/quality/security': [
    'API セキュリティ', 'OWASP API Security Top 10', 'BOLA', '認可不備', 'レート制限',
    'マスアサインメント', '入力検証', 'HTTPS', 'CORS', 'セキュリティヘッダー',
  ],
  '/api/quality/debugging-tools': [
    'デバッグ', '検証ツール', 'curl', 'httpie', 'Postman', 'Bruno', 'Insomnia',
    'DevTools', 'Network パネル', 'Swagger UI', '障害切り分け', 'CORS', '再現', 'ログ',
  ],
  '/api/collaboration/backend-frontend': [
    'バックエンド', 'フロントエンド', 'BE', 'FE', '協業', '観点の違い', '契約駆動',
    'RESTful', 'OpenAPI 共有', '型生成', '並行開発', '責務分担', 'モック',
  ],
  '/api/collaboration/design-and-api': [
    'デザイン', '情報設計', 'IA', '情報アーキテクチャ', 'デザイナー', 'UX',
    'ローディング', 'エラー状態', '空状態', 'ページネーション', 'デザインシステム', 'API レスポンス',
  ],
  '/api/practice/react': [
    'React', 'fetch', 'useEffect', 'TanStack Query', 'React Query', 'useQuery',
    'openapi-typescript', 'openapi-fetch', 'AbortController', 'ローディング', 'エラー処理', '型安全',
  ],
  '/api/practice/nextjs': [
    'Next.js', 'App Router', 'Server Components', 'Route Handlers', 'Server Actions',
    'fetch', 'キャッシュ', 'revalidate', 'use client', 'データフェッチ',
  ],
  '/api/practice/vue': [
    'Vue', 'Composition API', 'ref', 'onMounted', 'VueUse', 'useFetch', 'Pinia',
    'TanStack Query Vue', '型生成', 'リアクティブ', 'ローディング', 'エラー処理',
  ],
  '/api/practice/nuxt': [
    'Nuxt', 'useFetch', 'useAsyncData', '$fetch', 'ofetch', 'server/api', 'Nitro',
    'SSR', 'データフェッチ', '型安全', 'BFF', '重複排除',
  ],
  '/api/advanced/beyond-rest': [
    'GraphQL', 'gRPC', 'REST 以外', 'クエリ言語', 'スキーマ', 'Protocol Buffers',
    'オーバーフェッチ', 'アンダーフェッチ', 'tRPC', 'WebSocket', '使い分け',
  ],
  '/api/advanced/summary': [
    'まとめ', 'チェックリスト', 'API 設計レビュー', 'ベストプラクティス', '設計原則',
    '一貫性', '次のステップ', '振り返り',
  ],

  // ===== vue-manual =====
  '/vue': [
    'このマニュアルについて', 'Vue', 'Nuxt', 'Composition API', 'Pinia', 'カリキュラム', '学習の進め方',
    'なぜVueなのか', '作りたいもので選ぶ', 'どれくらい使われているか', '使い分け', '技術の選び方', '使用率', 'シェア', '需要',
  ],
  '/vue/basics/setup': [
    '環境構築', 'create-vue', 'Vite', 'プロジェクト作成', 'pnpm', 'npm', 'ディレクトリ構成',
    'main.ts', 'App.vue', 'vue-tsc', 'TypeScript', 'SFC',
  ],
  '/vue/basics/template-syntax': [
    'テンプレート構文', 'ディレクティブ', 'v-if', 'v-for', 'v-bind', 'v-on', 'v-model',
    'マスタッシュ', '補間', 'イベント', '条件分岐', 'リスト', 'key',
  ],
  '/vue/basics/reactivity': [
    'リアクティビティ', 'ref', 'reactive', 'computed', '.value', 'リアクティブ', 'toRefs',
    'shallowRef', 'リアクティブの罠', '分割代入', 'watch',
  ],
  '/vue/basics/components': [
    'コンポーネント', 'SFC', 'template', 'script setup', 'style', '登録', 'slot', 'スロット',
    '親子', 'コンポーネント設計', '再利用',
  ],
  '/vue/basics/props-emits': [
    'Props', 'Emits', 'defineProps', 'defineEmits', 'defineModel', '親子通信', 'v-model',
    '型定義', 'デフォルト値', 'reactive props destructure', '双方向バインディング',
  ],
  '/vue/composition/script-setup': [
    'script setup', 'Composition API', 'TypeScript', 'defineProps', 'defineEmits',
    'lang ts', 'コンパイラマクロ', 'Options API との違い', 'setup',
  ],
  '/vue/composition/computed-watch': [
    'computed', 'watch', 'watchEffect', '算出プロパティ', '依存', 'キャッシュ',
    'watchEffect', 'onWatcherCleanup', '副作用', 'immediate', 'deep',
  ],
  '/vue/composition/lifecycle': [
    'ライフサイクル', 'onMounted', 'onUnmounted', 'onUpdated', 'onBeforeMount',
    'マウント', 'アンマウント', 'クリーンアップ', 'フック', 'SSR',
  ],
  '/vue/composition/composables': [
    'Composables', '再利用ロジック', 'use プレフィックス', 'カスタムフック', 'useMouse',
    'VueUse', 'ロジック分離', 'リアクティブ', '共通化',
  ],
  '/vue/composition/provide-inject': [
    'provide', 'inject', '依存性注入', 'Props ドリリング', '深いネスト', 'InjectionKey',
    '型安全', 'テーマ', 'グローバル状態', 'リアクティブ',
  ],
  '/vue/state-routing/router': [
    'Vue Router', 'ルーティング', 'router-link', 'router-view', 'useRoute', 'useRouter',
    '動的ルート', 'ネストルート', 'ナビゲーションガード', 'パラメータ', '遅延読み込み',
  ],
  '/vue/state-routing/pinia': [
    'Pinia', '状態管理', 'defineStore', 'store', 'state', 'getters', 'actions',
    'useStore', 'Vuex', 'グローバル状態', 'storeToRefs', '永続化',
  ],
  '/vue/styling/sfc-styling': [
    'SFC', 'scoped', 'style scoped', 'CSS Modules', 'Tailwind', ':deep', 'v-bind in css',
    'スタイリング', 'スコープ', 'UI ライブラリ', 'Vuetify', 'Nuxt UI',
  ],
  '/vue/nuxt-basics/what-is-nuxt': [
    'Nuxt', 'メタフレームワーク', 'SSR', 'create nuxt-app', 'nuxt.config', 'app ディレクトリ',
    'Nuxt 4', 'srcDir', 'auto import', '規約', 'Nitro',
  ],
  '/vue/nuxt-basics/routing-layouts': [
    'ファイルベースルーティング', 'pages', 'layouts', 'NuxtPage', 'NuxtLayout', '動的ルート',
    '[id]', 'definePageMeta', 'ネストレイアウト', 'navigateTo', 'NuxtLink',
  ],
  '/vue/nuxt-basics/data-fetching': [
    'useFetch', 'useAsyncData', '$fetch', 'ofetch', 'データ取得', 'SSR', '重複排除',
    'pending', 'error', 'refresh', 'lazy', 'getCachedData', 'ssr true',
  ],
  '/vue/nuxt-server/server-api': [
    'server/api', 'Nitro', 'defineEventHandler', 'BFF', 'API ルート', 'プロキシ', 'CORS 回避',
    'useRuntimeConfig', 'getQuery', 'readBody', 'h3', 'サーバールート',
  ],
  '/vue/nuxt-server/rendering-modes': [
    'レンダリングモード', 'SSR', 'SSG', 'ISR', 'CSR', 'SPA', 'プリレンダリング',
    'nuxt generate', 'routeRules', 'ハイブリッド', 'ssr false', 'hydration',
  ],
  '/vue/nuxt-server/middleware-plugins': [
    'ミドルウェア', 'プラグイン', 'モジュール', 'defineNuxtRouteMiddleware', 'defineNuxtPlugin',
    'ルートミドルウェア', '認証ガード', 'Nuxt モジュール', 'auto import', 'フック',
  ],
  '/vue/nuxt-server/deploy': [
    'デプロイ', 'Vercel', 'Netlify', 'Nitro プリセット', 'nuxt build', 'node-server',
    'static', 'エッジ', '環境変数', 'runtimeConfig', 'CI',
  ],
  '/vue/advanced/latest-features': [
    'Vue 3.5', 'Nuxt 4', '最新機能', 'reactive props destructure', 'defineModel', 'useId',
    'useTemplateRef', 'compatibilityVersion', 'まとめ', '次のステップ',
  ],

  // ===== infra-manual =====
  '/infra': [
    'このマニュアルについて', 'バックエンド', 'インフラ', 'DevOps', 'カリキュラム', '前提知識',
  ],
  '/infra/foundations/landscape': [
    'クラウド', 'インフラ', 'IaaS', 'PaaS', 'SaaS', 'オンプレミス', 'AWS', 'GCP', 'Azure',
    'リージョン', '責任共有モデル', 'マネージドサービス',
  ],
  '/infra/foundations/compute-models': [
    'サーバー', 'サーバーレス', 'エッジ', 'VM', 'コンテナ', 'FaaS', 'Lambda', 'コールドスタート',
    'エッジコンピューティング', '実行モデル', 'スケーリング',
  ],
  '/infra/foundations/choosing': [
    'アーキテクチャ', '選択軸', 'SSR', 'SSG', 'CSR', 'モノリス', 'マイクロサービス',
    'コスト', 'スケーラビリティ', '運用負荷', 'トレードオフ',
  ],
  '/infra/hosting/vercel': [
    'Vercel', 'Next.js', 'デプロイ', 'プレビューデプロイ', 'Edge Functions', 'Serverless Functions',
    '環境変数', 'ドメイン', 'ISR', 'ビルド', 'CI',
  ],
  '/infra/hosting/netlify': [
    'Netlify', 'デプロイ', 'Netlify Functions', 'Edge Functions', 'Forms', 'ビルド設定',
    'netlify.toml', 'リダイレクト', '環境変数',
  ],
  '/infra/hosting/cloudflare-pages': [
    'Cloudflare Pages', 'Workers', 'デプロイ', 'エッジ', 'wrangler', 'Functions',
    'KV', 'D1', 'R2', 'バインディング',
  ],
  '/infra/hosting/comparison': [
    'ホスティング比較', 'Vercel', 'Netlify', 'Cloudflare', '選び方', '料金', 'ベンダーロックイン',
    'パフォーマンス', '用途別',
  ],
  '/infra/edge/cdn-basics': [
    'CDN', 'キャッシュ', 'エッジ', 'オリジン', 'TTL', 'キャッシュ無効化', 'Cache-Control',
    'stale-while-revalidate', 'PoP', 'レイテンシ',
  ],
  '/infra/edge/cloudflare': [
    'Cloudflare', 'DNS', 'プロキシ', 'WAF', 'DDoS', 'SSL', 'CDN', 'Zero Trust',
    'ネットワーク', 'セキュリティ',
  ],
  '/infra/edge/edge-functions': [
    'エッジ関数', 'Edge Functions', 'Cloudflare Workers', 'V8 isolate', 'ミドルウェア',
    'エッジコンピューティング', 'WinterCG', '地理的分散', 'レイテンシ',
  ],
  '/infra/baas/what-is-baas': [
    'BaaS', 'Backend as a Service', 'mBaaS', '認証', 'データベース', 'ストレージ',
    'リアルタイム', 'サーバーレス', 'メリット', 'デメリット',
  ],
  '/infra/baas/supabase': [
    'Supabase', 'PostgreSQL', 'Auth', 'Row Level Security', 'RLS', 'Realtime', 'Storage',
    'Edge Functions', 'supabase-js', 'オープンソース',
  ],
  '/infra/baas/firebase': [
    'Firebase', 'Firestore', 'Realtime Database', 'Authentication', 'Cloud Functions',
    'Hosting', 'NoSQL', 'セキュリティルール', 'Google Cloud',
  ],
  '/infra/baas/comparison': [
    'Supabase', 'Firebase', '比較', 'SQL', 'NoSQL', 'RLS', 'セキュリティルール',
    '料金', 'ベンダーロックイン', '選び方',
  ],
  '/infra/database/relational': [
    'リレーショナルデータベース', 'PostgreSQL', 'RDB', 'SQL', 'テーブル', 'インデックス',
    'トランザクション', 'ACID', '正規化', 'JOIN', 'マイグレーション',
  ],
  '/infra/database/serverless-db': [
    'サーバーレス DB', 'Neon', 'PlanetScale', 'Turso', '接続管理', 'コネクションプール',
    'サーバーレス', 'エッジ', 'ブランチング', 'スケール',
  ],
  '/infra/database/orm': [
    'ORM', 'Prisma', 'Drizzle', '型安全', 'スキーマ', 'マイグレーション', 'クエリビルダー',
    'N+1', 'TypeScript', 'リレーション',
  ],
  '/infra/database/beyond-relational': [
    'KV', 'Key-Value', 'Redis', 'ベクトルデータベース', 'pgvector', 'オブジェクトストレージ',
    'S3', 'R2', 'NoSQL', '埋め込み', 'キャッシュ',
  ],
  '/infra/bff/what-is-bff': [
    'BFF', 'Backend for Frontend', 'API集約', 'プロキシ', 'BFFパターン', 'マイクロサービス',
    'オーケストレーション', 'フロントエンド最適化',
  ],
  '/infra/bff/auth': [
    '認証', '認可', 'JWT', 'セッション', 'OAuth', 'OpenID Connect', 'シークレット管理',
    '環境変数', 'トークン', 'Cookie', 'CSRF',
  ],
  '/infra/bff/api-gateway': [
    'API Gateway', 'ゲートウェイ', 'ルーティング', 'レート制限', '認証', 'バックエンド構成',
    'リバースプロキシ', 'マイクロサービス',
  ],
  '/infra/devops/cicd': [
    'CI/CD', '継続的インテグレーション', '継続的デリバリー', 'GitHub Actions', 'パイプライン',
    'ビルド', 'テスト', 'デプロイ', 'ワークフロー', '自動化',
  ],
  '/infra/devops/iac': [
    'IaC', 'Infrastructure as Code', 'Terraform', 'Pulumi', '宣言的', 'べき等',
    '状態管理', 'プロビジョニング', '再現性',
  ],
  '/infra/devops/containers': [
    'コンテナ', 'Docker', 'イメージ', 'Dockerfile', 'Kubernetes', 'オーケストレーション',
    '仮想化', '実行環境', 'コンテナレジストリ',
  ],
  '/infra/observability/monitoring': [
    'モニタリング', 'ログ', 'メトリクス', 'トレース', '可観測性', 'Observability',
    'アラート', 'Sentry', 'Datadog', '構造化ログ',
  ],
  '/infra/observability/sre': [
    'SRE', '信頼性', 'SLI', 'SLO', 'SLA', 'エラーバジェット', 'トイル',
    'インシデント', '可用性', 'ポストモーテム',
  ],
  '/infra/aws/overview': [
    'AWS', 'Amazon Web Services', 'マネジメントコンソール', 'リージョン', 'アベイラビリティゾーン',
    '主要サービス', 'EC2', 'S3', 'Lambda', 'RDS', 'IAM', 'グローバルインフラ',
  ],
  '/infra/aws/iam-account': [
    'IAM', 'アカウント設計', 'ルートユーザー', 'IAMユーザー', 'ロール', 'ポリシー',
    '最小権限', 'MFA', 'AWS Organizations', 'マルチアカウント', 'IAM Identity Center',
  ],
  '/infra/aws/network-vpc': [
    'VPC', 'ネットワーク', 'サブネット', 'パブリックサブネット', 'プライベートサブネット',
    'セキュリティグループ', 'ルートテーブル', 'インターネットゲートウェイ', 'NAT', 'CIDR',
  ],
  '/infra/aws/compute': [
    'コンピュート', 'EC2', 'ECS', 'Fargate', 'Lambda', 'Auto Scaling', 'ロードバランサー',
    'ALB', 'コンテナ', 'サーバーレス', 'AMI',
  ],
  '/infra/aws/storage-cdn': [
    'S3', 'オブジェクトストレージ', 'EBS', 'EFS', 'CloudFront', 'CDN', '静的サイトホスティング',
    'バケット', '署名付きURL', 'ストレージクラス', 'OAC',
  ],
  '/infra/aws/database': [
    'RDS', 'Aurora', 'DynamoDB', 'ElastiCache', 'リレーショナル', 'NoSQL', 'マネージドDB',
    'リードレプリカ', 'マルチAZ', 'バックアップ',
  ],
  '/infra/aws/cost-ops': [
    'コスト管理', 'Billing', 'Cost Explorer', 'Budgets', 'CloudWatch', 'Well-Architected',
    'タグ', '従量課金', '無料利用枠', 'コスト最適化', 'CloudTrail',
  ],

  // ===== go-manual =====
  '/go': ['このマニュアルについて', 'Go', 'Go入門', 'Golang', '更新チェッカー', 'RSS', 'フィード', 'フィードリーダー', 'お気に入りのサイト', '新着記事', 'ブログ', 'ニュース', '通知', 'なぜGoなのか', '作りたいもので選ぶ', 'どれくらい使われているか', '使い分け', '技術の選び方', '使用率', 'シェア', '需要'],
  '/go/basics/setup': ['環境構築', 'インストール', 'go version', 'go mod init', 'go.mod', 'go run', 'package main', 'import', 'fmt.Println', 'gofmt', 'gopls', 'VS Code', '使っていないimport', 'モジュール'],
  '/go/basics/syntax': ['変数', ':=', 'const', '型', '型変換', 'switch', 'case', 'time.Time', 'time.Duration', '日付の書式', '2006年1月2日', 'fmt.Sprintf', '%d', 'int', 'float64', '何時間前'],
  '/go/basics/functions': ['関数', '複数戻り値', 'error', 'if err != nil', 'nil', 'defer', '後始末', 'os.Open', 'bufio.Scanner', 'for', 'strings.Cut', 'ファイルを読む', 'os.Exit', 'sites.txt'],
  '/go/basics/collections': ['配列', 'スライス', 'slice', 'マップ', 'map', 'append', 'make', 'len', 'range', 'nil map', 'nilスライス', 'panic', '重複を除く', '既読'],
  '/go/types/structs-methods': ['構造体', 'struct', 'メソッド', 'レシーバ', 'ポインタ', 'ポインター', '&', '*', 'XML', 'encoding/xml', 'xml.Unmarshal', '構造体タグ', 'RSS 2.0', 'RSS', 'フィード', 'cmp.Or', 'ゼロ値', 'pubDate'],
  '/go/types/interfaces': ['インターフェース', 'interface', '暗黙の実装', 'ポインタレシーバ', 'io.Reader', 'Atom', 'RSS 1.0', 'RDF', 'xml.Decoder', 'slices.SortStableFunc', 'フィードの形式'],
  '/go/types/errors': ['エラー処理', 'エラーハンドリング', 'errors.New', 'errors.Is', 'errors.As', 'errors.AsType', 'fmt.Errorf', '%w', 'エラーを包む', 'panic', 'continue', '文字コード', 'Shift_JIS', 'try/catch'],
  '/go/concurrency/fetch': ['HTTP', 'net/http', 'http.Get', 'fetch', 'User-Agent', 'ステータスコード', '404', 'io.LimitReader', 'resp.Body', 'net/url', '相対URL', 'CORS', 'フィードの探し方', '練習用のサイト'],
  '/go/concurrency/goroutines-channels': ['ゴルーチン', 'goroutine', 'go文', 'チャネル', 'channel', '<-', '並行処理', '並列', 'デッドロック', 'deadlock', 'Promise.all', 'async/await', 'バッファ付きチャネル'],
  '/go/concurrency/context-sync': ['context', 'context.WithTimeout', 'cancel', 'タイムアウト', '時間切れ', 'DeadlineExceeded', 'sync.WaitGroup', 'wg.Go', '同時実行数', 'セマフォ', 'AbortSignal', '返事の無いサイト'],
  '/go/types/generics': ['ジェネリクス', 'generics', '型パラメータ', 'any', '型推論', 'JSON', 'encoding/json', 'json.Unmarshal', 'json.MarshalIndent', '構造体タグ', 'ファイルに保存', 'history.json', '未読'],
  '/go/practice/testing': ['テスト', 'testing', 'go test', '_test.go', 't.Run', 't.Errorf', 't.Fatal', 'テーブル駆動テスト', 'httptest', 't.Cleanup', 't.Context', '日付の読み取り', 'Vitest'],
  '/go/practice/http-server': ['サーバー', 'net/http', 'http.ServeMux', 'HandleFunc', 'ListenAndServe', 'JSON API', 'REST API', 'sync.Mutex', 'ロック', '排他制御', 'CrossOriginProtection', 'CSRF', 'http.FileServerFS', 'localhost', 'textContent', 'Express'],
  '/go/practice/notify': ['通知', 'Notification', 'ブラウザの通知', '定期実行', 'time.NewTicker', 'select', 'signal.NotifyContext', 'Ctrl+C', 'flag', 'コマンドの設定', 'http.Server', 'Shutdown', 'setInterval'],
  '/go/practice/modules-tooling': ['go build', 'go install', '実行ファイル', 'クロスコンパイル', 'GOOS', 'GOARCH', 'embed', 'go:embed', 'go vet', 'gofmt', 'go get', 'go.sum', 'go mod tidy', 'govulncheck', '自動起動', 'LaunchAgent', 'スタートアップ', 'os.UserConfigDir'],
  '/go/practice/discover': ['フィードの自動検出', 'rel="alternate"', 'application/rss+xml', 'application/atom+xml', '正規表現', 'regexp', 'raw文字列', 'html.UnescapeString', 'io.ReadAll', 'スクレイピング', '更新チェッカーの完成'],

  // ===== rust-manual =====
  '/rust': ['このマニュアルについて', 'Rust', 'Rust入門', '明細', '明細アプリ', 'クレジットカード', '家計', '家計簿', 'サブスク', '固定費', 'CSV', 'WebAssembly', 'wasm', 'なぜRustなのか', '作りたいもので選ぶ', 'どれくらい使われているか', '使い分け', '技術の選び方', '使用率', 'シェア', '需要'],
  '/rust/ownership/move': ['所有権', '所有者', 'ownership', '移動', 'ムーブ', 'move', '借用', 'borrow', '参照', 'clone', 'Copy', 'String', 'ヒープ', 'E0382', 'E0308', 'コンパイルエラー', 'Rust Playground'],
  '/rust/ownership/borrow': ['借用の決まり', '借用', '参照', 'borrow', '&', '&mut', '可変参照', '不変参照', 'スライス', '&str', '&[T]', '借用チェッカー', 'E0502', 'E0499', 'E0596', 'E0308'],
  '/rust/model/setup': ['自分のPCで動かす', 'インストール', 'rustup', 'cargo', 'cargo new', 'cargo run', 'Cargo.toml', 'Hello World', 'VS Code', 'rust-analyzer', 'リンカー', 'xcode-select', 'Visual Studio', 'println!', 'let', 'mut', 'E0384', 'E0070', '環境構築'],
  '/rust/model/split': ['CSVの1行を分ける', 'CSV', 'split', 'match', 'String', '&str', 'chars', '文字とバイト', 'UTF-8', 'include_str!', 'モジュール', 'mod', 'pub', 'Vec', 'E0004'],
  '/rust/model/struct': ['明細の型を作る', 'struct', '構造体', 'impl', 'メソッド', 'derive', 'Debug', 'Clone', 'Copy', 'parse', 'unwrap', 'interface', 'E0507', 'format!'],
  '/rust/errors/option': ['読めない行で止まらない', 'Option', 'Some', 'None', '?', 'match', 'panic', 'unwrap', 'undefined', 'null', '読めない行', 'if let', 'E0277'],
  '/rust/errors/result': ['失敗の理由を伝える', 'Result', 'Ok', 'Err', 'enum', '列挙型', 'Display', 'ok_or', 'エラー', '見出し', 'ヘッダー', '例外', 'try/catch', 'E0277'],
  '/rust/errors/file': ['自分の明細を読む', 'ファイル', 'std::fs', 'Shift_JIS', '文字コード', '文字化け', 'UTF-8', 'encoding_rs', 'クレート', 'cargo add', 'コマンドライン引数', 'Box<dyn Error>', 'env::args', 'if let', 'E0277', '数字だけの日付'],
  '/rust/summary/totals': ['月と店で合計する', '集計', '合計', 'BTreeMap', 'HashMap', 'クロージャー', 'closure', 'イテレーター', 'iterator', 'map', 'collect', 'sort_by_key', 'entry', 'reduce', 'E0507', 'E0308'],
  '/rust/summary/recurring': ['毎月続いている支払いを見つける', 'サブスク', '固定費', '毎月の支払い', 'BTreeSet', 'タプル', 'トレイト境界', 'Ord', 'PartialOrd', 'derive', 'let else', 'E0277'],
  '/rust/summary/tests': ['テストで見落としを直す', 'テスト', '#[test]', 'cargo test', 'assert_eq!', 'PartialEq', '#[cfg(test)]', '年をまたぐ', 'バグ', 'E0369', 'E0277'],
  '/rust/web/wasm': ['ブラウザで動く形にする', 'WebAssembly', 'wasm', 'wasm-pack', 'wasm-bindgen', 'serde', 'serde_json', 'JSON', 'ライブラリ', 'lib.rs', 'cdylib', 'JsError'],
  '/rust/web/page': ['画面を作る', '画面', 'HTML', 'JavaScript', 'textContent', 'ファイル選択', 'input type="file"', 'ローカルサーバー', 'ESモジュール', 'Vite', 'React'],
  '/rust/web/publish': ['公開する', '公開', 'デプロイ', 'GitHub Pages', 'GitHub', 'URL', 'スマホ', '開発者ツール', 'Network', '個人情報', '.gitignore'],
  '/rust/web/raises': ['値上げを見つける', '値上げ', 'サブスク', '機能追加', 'テスト', 'find_raises', '数字だけの日付', 'スライス', 'filter', 'collect', '完成', 'E0282', 'E0277', 'E0599'],

  // ===== laravel-rust-manual =====
  '/laravel-rust': [
    'このマニュアルについて', 'Laravel Rust', 'Laravel for Rust', 'Rust', 'Laravel', 'ベータ', '業務アプリ', 'PHPとの対応',
    'なぜLaravel Rustなのか', '作りたいもので選ぶ', 'どれくらい使われているか', '使い分け', '技術の選び方', '使用率', 'シェア', '需要',
  ],
  '/laravel-rust/build/hello-world': [
    'Hello World', 'Laravel CLI', 'laravel new', 'laravel dev', 'laravel migrate', 'route:list', 'SQLite', 'PostgreSQL', '.env', 'Cargo.toml', 'database-sqlite', 'cargo test', '#[laravel::test]', '500',
  ],
  '/laravel-rust/build/customers': [
    '顧客管理のCRUD', 'マイグレーション', '#[model]', 'ファクトリー', 'resource!', 'ページ送り', 'paginate', 'appends', '絞り込み', '#[laravel::query]', '#[laravel::input]', 'fills', 'Valid', '入力チェック', 'unique', 'ignore', '.message()', 'Inertia', 'noValidate', 'CRUD',
  ],

  // ===== security-manual =====
  '/security': ['このマニュアルについて', 'Webセキュリティ', 'セキュリティ', 'ホワイトハッカー', '模擬演習', 'ハンズオン', 'OWASP'],
  '/security/intro/overview': ['セキュリティの全体像', 'OWASP Top 10:2025', 'CIA', '機密性', '完全性', '可用性', 'リスク', '脅威', '脆弱性', 'KEV', 'CWE'],
  '/security/intro/law-ethics': ['法律と倫理', '不正アクセス禁止法', '不正指令電磁的記録', 'Coinhive', '脆弱性の届出', 'IPA', 'JPCERT', '責任ある開示', 'バグバウンティ'],
  '/security/basics/http-session': ['HTTPとセッション', 'Cookie', 'Set-Cookie', 'HttpOnly', 'Secure', 'SameSite', 'セッションID', 'ステートレス'],
  '/security/basics/origin-site': ['オリジンとサイト', '同一オリジンポリシー', 'CORS', 'Fetch Metadata', 'Sec-Fetch-Site', 'SameSite', 'スキーム', 'eTLD+1'],
  '/security/injection/sql-injection': ['SQLインジェクション', 'プレースホルダ', 'UNION', 'information_schema', 'ログインの突破', 'CWE-89', 'A05 Injection'],
  '/security/injection/xss': ['クロスサイトスクリプティング', 'XSS', '保存型', '反射型', 'DOM型', 'エスケープ', '符号化', 'CSP', 'Content-Security-Policy', 'dangerouslySetInnerHTML', 'textContent', 'CWE-79'],
  '/security/injection/os-command': ['OSコマンドインジェクション', 'シェル', 'execFile', 'exec', 'spawn', '許可リスト', 'SSTI', 'CWE-78'],
  '/security/access/idor': ['IDOR', 'BOLA', '認可', '認証', 'アクセス制御', 'A01 Broken Access Control', '403', '404', 'マスアサインメント', 'CVE-2025-29927', 'CWE-639'],
  '/security/access/path-traversal': ['パストラバーサル', 'ディレクトリトラバーサル', '../', 'path.resolve', 'path.join', '正規化', 'アップロード', 'CWE-22'],
  '/security/access/csrf': ['CSRF', 'クロスサイトリクエストフォージェリ', 'CSRFトークン', 'Fetch Metadata', 'Sec-Fetch-Site', 'Origin', 'SameSite', 'CWE-352'],
  '/security/access/ssrf': ['SSRF', 'サーバーサイドリクエストフォージェリ', 'メタデータ', '169.254.169.254', 'IMDSv2', 'DNSリバインディング', 'リダイレクト', 'Webhook', 'CWE-918'],
  '/security/auth/session': ['セッション管理', 'セッション固定', 'セッションハイジャック', 'regenerate', '__Host-', 'HttpOnly', 'ログアウト', 'CWE-384'],
  '/security/auth/jwt': ['JWT', 'JSON Web Token', '署名', 'alg none', 'HS256', 'jwt.verify', 'jwt.decode', 'exp', 'クレーム', 'CWE-347'],
  '/security/auth/passwords': ['パスワードの保存', 'ハッシュ', 'ソルト', 'ストレッチング', 'Argon2id', 'bcrypt', 'scrypt', 'PBKDF2', 'パスキー', '多要素認証', 'クレデンシャルスタッフィング'],
  '/security/ops/supply-chain': ['サプライチェーン', '依存関係', 'npm', 'lockfile', 'xz', 'polyfill.io', 'tj-actions', 'Shai-Hulud', 'SBOM', 'provenance', 'GitHub Actions'],
  '/security/ops/ai-agents': ['AIエージェント', 'プロンプトインジェクション', 'LLM Top 10', 'MCP', '間接プロンプトインジェクション', 'EchoLeak', '最小権限', '人の確認'],
  '/security/ops/logging-errors': ['ログとエラー', '監視', 'エラーメッセージ', 'スタックトレース', 'ログインジェクション', '個人情報', 'A09'],
  '/security/ops/lifecycle': ['設計から運用まで', '脅威モデリング', 'セキュリティヘッダー', 'HSTS', '脆弱性診断', 'インシデント対応', 'パッチ', 'KEV'],

  // ===== devflow-manual =====
  '/devflow': [
    'このマニュアルについて', '開発フロー', 'チーム', 'DesignOps', 'カリキュラム', 'アジャイル',
  ],
  '/devflow/agile/what-is-agile': [
    'アジャイル', 'アジャイルソフトウェア開発宣言', 'ウォーターフォール', '反復', 'インクリメンタル',
    '価値', '原則', '適応', '顧客協調',
  ],
  '/devflow/agile/scrum': [
    'スクラム', 'スプリント', 'プロダクトオーナー', 'スクラムマスター', '開発者',
    'スクラムイベント', 'プロダクトバックログ', '透明性', '検査', '適応',
  ],
  '/devflow/agile/sprint': [
    'スプリント', 'スプリントプランニング', 'デイリースクラム', 'スプリントレビュー',
    'レトロスペクティブ', 'スプリントゴール', 'ベロシティ', 'バーンダウン',
  ],
  '/devflow/agile/kanban': [
    'カンバン', 'WIP制限', 'フロー効率', 'リードタイム', 'サイクルタイム', 'ボード',
    'プル型', '可視化', '継続的フロー',
  ],
  '/devflow/pm/backlog': [
    'バックログ', 'ユーザーストーリー', 'INVEST', '受け入れ基準', 'エピック',
    'バックログリファインメント', '優先順位', 'プロダクトオーナー',
  ],
  '/devflow/pm/estimation': [
    '見積もり', 'ストーリーポイント', 'プランニングポーカー', '相対見積もり', 'ベロシティ',
    'Tシャツサイズ', '不確実性', 'コーンオブアンサーティンティ',
  ],
  '/devflow/pm/roadmap': [
    'ロードマップ', '優先順位付け', 'RICE', 'MoSCoW', '価値', 'アウトカム',
    'マイルストーン', 'ナウネクストレイター', 'ステークホルダー',
  ],
  '/devflow/devops/culture': [
    'DevOps', '文化', 'CALMS', 'Culture', 'Automation', 'Lean', 'Measurement', 'Sharing',
    'サイロ', 'コラボレーション', '責任共有',
  ],
  '/devflow/devops/dora': [
    'DORA', 'Four Keys', 'デプロイ頻度', 'リードタイム', '変更失敗率', '平均復旧時間',
    'MTTR', '開発生産性', 'エリートパフォーマー', 'SPACE',
  ],
  '/devflow/devops/branching': [
    'ブランチ戦略', 'Git Flow', 'GitHub Flow', 'trunk-based', 'リリースフロー', 'フィーチャーフラグ',
    'マージ', 'デプロイ', '継続的デリバリー',
  ],
  '/devflow/review/why-review': [
    'コードレビュー', '目的', '品質', '知識共有', 'バス係数', '欠陥検出',
    '共同所有', 'フィードバック', 'メリット',
  ],
  '/devflow/review/pull-request': [
    'Pull Request', 'PR', 'マージリクエスト', 'ドラフト', 'レビュアー', 'PRサイズ',
    'セルフレビュー', 'テンプレート', 'CI', '小さなPR',
  ],
  '/devflow/review/perspectives': [
    'レビュー観点', 'チェックリスト', '正確性', '可読性', '設計', 'セキュリティ',
    'テスト', 'パフォーマンス', 'ノンブロッキング', '指摘',
  ],
  '/devflow/review/culture': [
    'レビュー文化', 'コミュニケーション', '心理的安全性', 'コンベンショナルコメント',
    'nit', '人ではなくコード', 'フィードバック', '建設的',
  ],
  '/devflow/designops/what-is-designops': [
    'DesignOps', 'デザインオペレーション', 'デザインシステム', 'デザイン負債', 'プロセス',
    'スケール', 'ワークフロー', 'ツール', 'ガバナンス',
  ],
  '/devflow/designops/design-review': [
    'デザインレビュー', 'クリティーク', 'フィードバック', 'デザイン批評', 'ヒューリスティック評価',
    'アクセシビリティ', '一貫性', '観点', 'デザイン QA',
  ],
  '/devflow/designops/handoff': [
    'ハンドオフ', 'デザインとエンジニア', '協業', 'Figma', 'デザイントークン', 'Dev Mode',
    'Storybook', 'デザインシステム', '実装ギャップ', 'Code Connect',
  ],
  '/devflow/team/documentation': [
    'ドキュメンテーション', 'ADR', 'Architecture Decision Record', '意思決定記録', 'README',
    'ランブック', 'ナレッジ共有', 'ドキュメント駆動',
  ],
  '/devflow/team/retrospective': [
    'ふりかえり', 'レトロスペクティブ', 'KPT', 'YWT', '継続的改善', 'カイゼン',
    'アクションアイテム', 'タイムライン', 'Fun Done Learn',
  ],
  '/devflow/team/incident': [
    'インシデント対応', 'ポストモーテム', '障害対応', '非難なきポストモーテム', 'RCA',
    '根本原因分析', 'インシデント指揮官', 'タイムライン', '再発防止',
  ],
  '/git/flow-automation/notifications': [
    'Slack 通知連携', 'Slack', 'GitHub Slack アプリ', '通知設計', '購読', 'subscribe',
    'unsubscribe', '/github subscribe', '/github subscribe list features', '/github signin',
    '/github settings', 'pulls', 'issues', 'commits', 'releases', 'deployments',
    'reviews', 'comments', 'branches', 'workflows', 'discussions',
    'ラベルフィルタ', '+label', 'ブランチフィルタ', 'commits:*', 'チャンネル設計',
    'プライベートチャンネル', '/invite @github', '通知疲れ', 'コーディングチャレンジ',
  ],
  '/git/flow-automation/templates': [
    'Issue / PR テンプレート', 'なぜ入口を標準化するのか', 'Issue テンプレート', 'PR テンプレート',
    'テンプレート', 'template', 'templates', 'Issue Forms', 'ISSUE_TEMPLATE', 'PULL_REQUEST_TEMPLATE',
    'config.yml', 'blank_issues_enabled', 'contact_links', 'validations', 'チェックリスト',
    '入口の標準化', 'バグ報告', '機能リクエスト', 'コーディングチャレンジ',
  ],
  '/git/github-actions/secrets-permissions': [
    'トークン・シークレット・権限の実務', 'まず全体地図 どの認証をいつ使うか',
    'PAT', 'Personal Access Token', 'アクセストークン', 'token', 'トークン',
    'fine-grained', 'classic', 'secrets', 'シークレット', 'secret 登録',
    'GITHUB_TOKEN', 'permissions', '権限', '最小権限', 'Workflow permissions',
    '認証', 'SSH', 'HTTPS', 'gh auth', 'GitHub App', 'OIDC', 'Dependabot secret',
    '有効期限', '期限切れ', '403', 'fork の PR', 'よくあるハマり', 'コーディングチャレンジ',
  ],
  '/react/testing/overview': [
    'テストの全体像とテストピラミッド', 'なぜテストを書くのか', 'テストピラミッド',
    'test pyramid', '単体テスト', '統合テスト', 'E2E', '振る舞いをテストする',
    '実装詳細に依存しない', 'フレームワーク非依存', '疎結合', 'テスト戦略',
    'unit', 'integration', 'end-to-end', 'テストの ROI', 'どこまでテストするか',
  ],
  '/react/testing/vitest-unit': [
    'Vitestで単体テスト', 'Vitest', 'vitest', 'describe', 'it', 'test', 'expect',
    'アサーション', 'AAA パターン', 'Arrange Act Assert', '純粋関数のテスト',
    'カバレッジ', 'coverage', 'jsdom', 'モック', 'mock', 'vi.fn', 'test.each',
    '任意の TS/JS に効く', 'フレームワーク非依存', '単体テスト',
  ],
  '/react/testing/rtl-components': [
    'React コンポーネントのテスト', 'React Testing Library', 'RTL', 'testing-library',
    'render', 'screen', 'getByRole', 'getByText', 'userEvent', 'fireEvent',
    'ユーザー視点', '実装詳細に依存しないテスト', 'アクセシブルなクエリ',
    'クエリ優先順位', 'findBy', 'waitFor', '疎結合なテスト', 'コンポーネント単体テスト',
  ],
  '/react/testing/playwright-e2e': [
    'PlaywrightでE2Eテスト', 'Playwright', 'playwright', 'E2E', 'end-to-end',
    'ブラウザ自動化', 'page.goto', 'locator', 'getByRole', 'expect', 'webServer',
    'playwright.config', 'axe-core', 'a11y 自動チェック', 'フレームワーク非依存',
    '任意の Web アプリを駆動', 'CI 連携', 'トレース', 'リトライ', 'フレーキーテスト',
  ],
  '/react/testing/snapshot-visual': [
    'スナップショットとビジュアルリグレッション', 'スナップショットテスト', 'snapshot',
    'toMatchSnapshot', 'toMatchInlineSnapshot', 'toHaveScreenshot', 'ビジュアルリグレッション',
    'visual regression', 'Chromatic', 'Storybook', 'いつ使うか いつ使わないか',
    'スナップショットの陳腐化', '差分検出', 'ピクセル比較', 'ベースライン更新',
  ],

  // ===== p5js-manual =====
  "/p5js": ["このマニュアルについて", "p5.js", "ジェネラティブアート", "メディアアート", "クリエイティブコーディング", "Processing", "スケッチ", "カリキュラム", "進め方", "作例", "なぜp5.jsなのか", "作りたいもので選ぶ", "どれくらい使われているか", "使い分け", "技術の選び方", "使用率", "シェア", "需要"],
  "/p5js/basics/first-sketch": ["はじめてのスケッチ", "setup", "draw", "createCanvas", "background", "fill", "circle", "座標", "原点", "mouseX", "mouseY", "width", "height", "フレーム", "軌跡", "p5.js Web Editor"],
  "/p5js/basics/shapes-color": ["図形と色", "基本図形", "circle ellipse rect square", "triangle arc line", "stroke strokeWeight noFill", "rectMode CENTER", "beginShape vertex endShape", "RGB HSB", "colorMode", "色相 彩度 明るさ", "透明度 不透明度", "lerpColorグラデーション", "blendMode ADD MULTIPLY SCREEN", "加算合成 乗算", "色相環", "配色"],
  "/p5js/basics/motion-interaction": ["動きとインタラクション", "変数で動かす", "frameCount", "速度vx vy", "壁で跳ね返る", "残像 半透明のbackground", "mouseIsPressed", "mousePressed", "keyIsDown", "keyPressed", "矢印キーLEFT_ARROW", "dist距離", "波紋 クリック", "アニメーション", "余り%"],
  "/p5js/basics/loops-patterns": ["繰り返しとパターン", "for文", "二重ループ", "グリッド 格子", "条件分岐if", "市松模様", "10 PRINT", "迷路 斜線", "Truchetタイル", "Sébastien Truchet", "random乱数", "noLoop redraw", "noise", "模様 タイル ポスター", "Commodore 64 BASIC"],
  "/p5js/basics/transform": ["座標変換", "translate原点", "rotate回転", "scale拡大 縮小", "push pop", "変換の順序", "angleMode DEGREES", "ラジアン 度", "回転対称", "曼荼羅", "万華鏡", "鏡映 反転", "スピログラフ 入れ子の回転", "花 模様"],
  "/p5js/math/functions-easing": ["関数とイージング", "一次関数 二次関数", "グラフを描く", "yの反転", "放物線", "ボールを投げる 噴水", "map範囲を移す", "constrain範囲に収める", "lerp補間", "lerpColor", "イージングease in ease out", "smoothstep", "追従target", "緩急 減速 加速"],
  "/p5js/math/trigonometry": ["三角関数と波", "sin cos", "単位円", "ラジアンTWO_PI PI HALF_PI", "radians度", "円運動", "波 振幅 周期 位相", "波の合成 重ね合わせ 干渉", "極座標", "バラ曲線rose curve", "リサージュ図形Lissajous", "atan2マウスの方を向く", "うなり"],
  "/p5js/math/vectors-forces": ["ベクトルと力", "createVector p5.Vector", "位置 速度 加速度", "add sub mult", "mag normalize setMag limit", "heading", "力を加えるapplyForce", "運動の第2法則 質量", "重力 風 摩擦", "引力 引き寄せる", "万有引力 軌道", "The Nature of Code", "copy書き換わる"],
  "/p5js/random/randomness": ["乱数と確率", "random範囲 配列から選ぶ", "randomSeed seed再現", "一様分布", "正規分布randomGaussian", "ヒストグラム", "確率if random", "重み付きの選択", "ランダムウォークrandom walk", "制約のある偶然", "生成ポスター", "noLoop redraw", "floor整数"],
  "/p5js/random/noise": ["ノイズ", "noise random違い", "Perlin noise Ken Perlin", "縮尺 なめらかさ", "noise(x, y) 2次元", "時間3次元", "noiseDetail octaves", "noiseSeed", "山並み 稜線", "雲", "フローフィールドflow field", "値の範囲 中央に集まる", "流れ 粒子"],
  "/p5js/random/particles": ["パーティクルと群れ", "class constructor", "update showメソッド", "newインスタンス", "配列で管理", "寿命life", "splice削除 後ろから走査", "エミッタemitter", "花火 火花", "Boids群れ", "分離 整列 結合", "Separation Alignment Cohesion", "Craig Reynolds", "パーティクルシステム"],
  "/p5js/media/image-pixels": ["画像とピクセル", "image tint noTint", "createGraphicsコードで描いた絵", "createFileInput手元の写真", "loadImage await async setup", "preload 2.x", "get色を拾う", "brightness明るさ", "loadPixels pixels updatePixels", "pixelDensity画素密度", "点描", "ハーフトーン 網点", "モザイク", "ピクセルソート 並べ替え", "filter GRAY POSTERIZE BLUR THRESHOLD INVERT", "データURL file.data"],
  "/p5js/media/typography": ["文字とタイポグラフィ", "text textSize", "textAlign LEFT CENTER RIGHT", "textFont serif sans-serif monospace", "総称ファミリー 書体 フォント", "fontWidth textWidth 1文字ずつ", "波打つ文字", "円周に沿わせる", "文字のグリッド", "キネティックタイポグラフィ", "createInput入力欄", "文字から粒子 パーティクル", "textToPoints loadFont", "日本語 ひらがな 漢字", "textStyle BOLD"],
  "/p5js/media/camera": ["カメラ", "createCapture VIDEO", "createButtonカメラを使う", "権限 許可HTTPS", "getUserMedia", "鏡像 ミラー 左右反転", "translate scale(-1, 1)", "低解像度createGraphics", "アスキーアート 文字で描く映像", "明るさで大きさ ドット", "フレーム差分 動きの検出", "スリットスキャンcopy", "Webカメラ 映像", "hide"],
  "/p5js/media/sound": ["音", "Web Audio API", "AudioContext", "OscillatorNode発振器", "GainNode音量", "周波数Hz", "音階 平均律 半音440Hz", "鍵盤 キーボード", "シーケンサー", "AnalyserNode", "getByteTimeDomainData波形", "getByteFrequencyDataスペクトル", "マイクgetUserMedia", "自動再生の制限autoplay", "ビジュアライザ", "p5.sound", "サイン波 矩形波 のこぎり波"],
  "/p5js/systems/fractals": ["フラクタル", "自己相似", "再帰 再帰関数", "終了条件", "再帰の木branch", "コッホ曲線 コッホ雪片", "Helge von Koch", "シェルピンスキーのギャスケット", "カオスゲーム", "バーンズリーのシダ", "アフィン変換 確率", "マンデルブロ集合", "z = z² + c", "pixels loadPixels", "海岸線 ロマネスコ", "push pop rotate", "createSlider"],
  "/p5js/systems/lsystem-automata": ["L-systemとセルオートマトン", "L-system Lindenmayer", "文字列の書き換え規則", "公理axiom", "タートルグラフィックス", "F + - [ ]", "The Algorithmic Beauty of Plants", "1次元セルオートマトン", "ルール30ルール90ルール110", "Wolfram規則番号2進数", "ライフゲームConway", "B3/S23誕生 生存", "グライダー", "世代 近傍", "植物 庭"],
  "/p5js/systems/composition": ["美しく仕上げる", "配色 色相を絞る", "類似色 補色", "パレット 配列 重み", "彩度 明度", "余白 マージン", "構図 三分割", "大小の対比", "質感 粒 グレイン", "紙の地 線のゆらぎ", "重ね 半透明blendMode MULTIPLY", "円充填circle packing", "棄却サンプリング", "randomSeedシリーズseed", "いつ止めるか", "createGraphics", "ポスター"],
  "/p5js/three-d/webgl-basics": ["WEBGLの基礎", "createCanvas WEBGL", "3D立体", "原点は中央z軸", "box sphere torus", "cylinder cone plane", "rotateX rotateY rotateZ", "orbitControlドラッグで回転", "ambientLight環境光", "directionalLight平行光", "pointLight点光源", "normalMaterial ambientMaterial", "specularMaterial shininess", "emissiveMaterial", "camera perspective視野角", "noStroke", "Three.jsとの使い分け"],
  "/p5js/three-d/shaders": ["形を作る・シェーダー", "beginShape TRIANGLE_STRIP", "vertex(x, y, z)頂点", "noiseの地形 地形生成", "buildGeometry model", "シェーダーshader", "頂点シェーダー フラグメントシェーダー", "p5.strands", "buildMaterialShader", "worldInputs objectInputs", "finalColor pixelInputsフック", "sharedFloat uniformFloat", "GLSL", "createFilterShader filter", "buildFilterShader", "gl_FragColor texture2D", "GPU"],
  "/p5js/game/game-loop": ["ゲームの骨格", "ひかりうけ", "ゲームを作る3つの要素", "状態 入力 更新と描画", "自分を動かす", "keyIsDown", "矢印キー", "deltaTime", "フレームレート", "落ちてくる物を出す", "配列filter", "当たり判定", "dist", "AABB矩形", "スコアと終了", "難易度", "resetGame"],
  "/p5js/game/game-polish": ["手ざわりを仕上げる", "画面遷移", "状態機械state", "タイトル画面", "リトライ", "ハイスコア 最高点", "storeItem getItem", "localStorage", "画面の揺れ", "パーティクル", "イージング スコア表示", "残像", "効果音", "OscillatorNode AudioContext", "難易度曲線", "一時停止", "アクセシビリティ 点滅"],
  "/p5js/lab/falling-bodies": ["オイラー法", "数値積分", "deltaTime", "刻み幅と誤差", "解析解", "半陰的オイラー法", "エネルギー保存", "自由落下", "標準重力加速度", "空気抵抗", "抗力", "終端速度", "反発係数", "落下試験", "落下塔", "createSlider"],
  "/p5js/lab/fluids": ["流体シミュレーション", "Stable Fluids", "Jos Stam", "格子法", "オイラー的・ラグランジュ的", "ナビエ–ストークス方程式", "拡散", "移流", "セミラグランジュ法", "射影", "発散", "渦", "粘性", "レイノルズ数", "数値流体力学CFD", "煙"],
  "/p5js/lab/seismic": ["建物の揺れ", "固有周期", "共振", "減衰比", "1自由度系", "多質点系", "せん断型モデル", "振動モード", "免震", "制振", "層間変形", "応答スペクトル", "長周期地震動", "E-ディフェンス", "振動台実験", "ばね・質点・ダンパー"],
  "/p5js/lab/acoustics": ["音響解析", "フーリエ級数", "フーリエ変換", "FFT", "AnalyserNode", "fftSize", "frequencyBinCount", "ビン幅", "スペクトログラム", "矩形波", "倍音", "定在波", "節と腹", "クラドニ図形", "残響時間", "セイビンの式", "ギブズ現象"],
  "/p5js/publish/export": ["書き出す", "saveCanvas PNG保存", "randomSeed seed再現", "ファイル名にseed", "pixelDensity", "高解像度", "印刷dpi", "A4 2480×3508", "createGraphics", "saveGif", "ループGIF", "saveFrames連番", "動画MediaRecorder", "saveSVG", "SVGペンプロッタ", "noiseSeed"],
  "/p5js/publish/share": ["公開する", "公開先を選ぶ", "p5.js Web Editor共有", "埋め込みEmbed", "OpenProcessing", "index.html scriptタグ", "SNS", "Genuary", "つぶやきProcessing", "Processing Community Day", "ライセンスLGPL", "Creative Commons CC BY", "クレジット", "describe説明文", "describeElement", "textOutput gridOutput", "連作 シリーズ", "署名 題名"],
};
