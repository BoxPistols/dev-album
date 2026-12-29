// 教材の更新履歴・お知らせ。新しいものを配列の先頭に追加する。

export type AnnouncementCategory =
  | "feature" // 新機能・新ページ追加
  | "update" // 既存ページの内容更新
  | "fix" // バグ修正・誤記訂正
  | "release"; // バージョンリリース・大型変更

export interface Announcement {
  // YYYY-MM-DD-kebab-case-slug 形式
  id: string;
  // YYYY-MM-DD
  date: string;
  title: string;
  description?: string;
  category: AnnouncementCategory;
  // 関連ページへの内部リンク（任意、wouter の path）
  link?: string;
}

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: "2026-12-29-jev-116-images",
    date: "2026-12-29",
    title: "Jev講座を1.16と画像入力に対応",
    description:
      "長期サポートの対象になったJev 1.16の単価・上限・固定のしかたと、実験的な画像入力・boxの位置づけを加えた。",
    category: "update",
    link: "/ai-ml/jev/jev-primitives",
  },
  {
    id: "2026-12-29-prompt-thinking-models",
    date: "2026-12-29",
    title: "思考するモデルへのプロンプトの書き方を追加",
    description:
      "「ステップごとに考えて」が役立つ場面と、思考が常にオンのモデルへの伝え方を分けて説明した。",
    category: "update",
    link: "/ai-ml/lmops/llm-basics",
  },
  {
    id: "2026-12-29-pandas-stringio",
    date: "2026-12-29",
    title: "pandasで表を読み込む例を更新",
    description:
      "HTMLやJSONの文字列をStringIOで包んで渡す、今のpandasで動く書き方にした。",
    category: "fix",
    link: "/ai-ml/python-ml/python-practice",
  },
  {
    id: "2026-12-29-api-openapi-32",
    date: "2026-12-29",
    title: "OpenAPI 3.2の位置づけと、3.1での例の書き方を追加",
    description:
      "3.0・3.1・3.2の違いと、この講座が3.1を基準にする理由を整理した。スキーマの例はexamplesの配列で書く。",
    category: "update",
    link: "/api/openapi/what-is-openapi",
  },
  {
    id: "2026-12-29-api-ratelimit-draft",
    date: "2026-12-29",
    title: "レート制限のヘッダーを現行のドラフトの書き方に",
    description:
      "429の応答例をRateLimit-PolicyとRateLimitの書き方に直し、それぞれが何を伝えるかを説明した。",
    category: "update",
    link: "/api/quality/security",
  },
  {
    id: "2026-12-29-api-next-update-tag",
    date: "2026-12-29",
    title: "Next.jsの再検証をupdateTagに",
    description:
      "Server ActionではupdateTag、Route Handlerなどでは第2引数付きのrevalidateTagを使う。Next.js 16での使い分けを載せた。",
    category: "update",
    link: "/api/practice/nextjs",
  },
  {
    id: "2026-12-29-orm-prisma-8",
    date: "2026-12-29",
    title: "ORMのページをPrisma 8の流れに",
    description:
      "型の生成、マイグレーションの作成と適用までのコマンドと、クエリの書き方をPrisma 8に合わせた。Prisma 7との違いも載せた。",
    category: "update",
    link: "/infra/database/orm",
  },
  {
    id: "2026-12-29-edge-next-proxy",
    date: "2026-12-29",
    title: "エッジ関数のページをNext.jsのproxyに対応",
    description:
      "middleware.tsの例と演習をproxy.tsに替え、使えるNode.jsのAPIをVercelとCloudflare Workersで分けて説明した。",
    category: "update",
    link: "/infra/edge/edge-functions",
  },
  {
    id: "2026-12-29-supabase-rls-grant",
    date: "2026-12-29",
    title: "SupabaseのRLSの例にgrantを追加",
    description:
      "表への許可とポリシーを組で書く例にし、APIキーを新しいpublishable keyに替えた。",
    category: "update",
    link: "/infra/baas/supabase",
  },
  {
    id: "2026-12-29-next-ppr-cache-components",
    date: "2026-12-29",
    title: "PPRのページをNext.js 16の書き方に",
    description:
      "cacheComponentsでの有効化と、paramsをSuspenseの内側で待つ書き方に直した。動的なデータを外側で待つとビルドが止まることも、クイズで確かめられる。",
    category: "update",
    link: "/react/nextjs-advanced/next15-ppr",
  },
  {
    id: "2026-12-29-next-proxy",
    date: "2026-12-29",
    title: "ミドルウェアのページをproxy.tsに対応",
    description:
      "コード例をproxy.tsに替えた。認証は、proxyを入口のチェックとし、データを読む側でも確かめる形で説明している。",
    category: "update",
    link: "/react/nextjs-practice/middleware",
  },
  {
    id: "2026-12-29-nuxt-get-cached-data",
    date: "2026-12-29",
    title: "NuxtのgetCachedDataの例を更新",
    description:
      "refresh()で新しい値を取り直せるように、最初の取得のときだけキャッシュを使う書き方にした。",
    category: "fix",
    link: "/vue/nuxt-basics/data-fetching",
  },
  {
    id: "2026-12-29-storybook-11",
    date: "2026-12-29",
    title: "StorybookのページをStorybook 11に対応",
    description:
      "導入の手順、Next.jsでの使い方、MSWでのAPIのモックを、Storybook 11で動く書き方に替えた。",
    category: "update",
    link: "/react/storybook/setup",
  },
  {
    id: "2026-12-29-design-qa-vitest-addon",
    date: "2026-12-29",
    title: "デザインQAのCIの例を更新",
    description:
      "アクセシビリティの自動チェックをVitest addonで、Storyの撮影をPlaywrightで行う手順に替えた。",
    category: "update",
    link: "/react/cdd-flow/design-qa",
  },
  {
    id: "2026-12-29-react-design-tokens-format",
    date: "2026-12-29",
    title: "デザイントークンの例を標準の書き方に",
    description:
      "$valueと$typeの形式にそろえ、Style Dictionary 5で動く実行の手順に替えた。",
    category: "update",
    link: "/react/cdd-flow/design-code-sync",
  },
  {
    id: "2026-12-29-react-setup-mise",
    date: "2026-12-29",
    title: "環境構築の手順をmiseに変更",
    description:
      "Node.jsとpnpmの導入を、保守が続いているmiseを使う手順に替えた。",
    category: "update",
    link: "/react/intro/setup",
  },
  {
    id: "2026-12-29-shadcn-base-ui",
    date: "2026-12-29",
    title: "shadcn/uiの導入手順を更新",
    description:
      "Tailwind CSSと@/の別名の設定を足し、Dialogの例を既定のBase UIの書き方に合わせた。",
    category: "update",
    link: "/react/tailwind/shadcn",
  },
  {
    id: "2026-12-29-react-compiler-vite-8",
    date: "2026-12-29",
    title: "React Compilerの設定をVite 8に対応",
    description:
      "@vitejs/plugin-react 6で効く書き方に替えた。Emotionとstyled-componentsのBabelの設定も同じ形にそろえた。",
    category: "update",
    link: "/react/react19/features",
  },
  {
    id: "2026-12-29-git-react-push-flow",
    date: "2026-12-29",
    title: "Reactの実践編を、GitHubへのPushまで通る手順に",
    description:
      "依存のインストールと、GitHubのリポジトリを登録してmainを送る手順を足した。プロジェクトの作成からPull Requestまで、順に進められる。",
    category: "update",
    link: "/git/react/modify",
  },
  {
    id: "2026-12-29-github-actions-refresh",
    date: "2026-12-29",
    title: "GitHub Actionsの例を今のバージョンに",
    description:
      "actionのバージョン、Node.js 24、ubuntu-latestの中身、cronのタイムゾーンを2026年12月時点の仕様に合わせた。合成アクションを$/で呼ぶ例も足した。",
    category: "update",
    link: "/git/github-actions/reference",
  },
  {
    id: "2026-12-29-designops-handoff-tokens",
    date: "2026-12-29",
    title: "デザイントークンとCode Connectの例を現行の書き方に",
    description:
      "DTCG 2025.10の色と寸法の形式と、Code Connectのテンプレートファイルの例に差し替えた。",
    category: "update",
    link: "/devflow/designops/handoff",
  },
  {
    id: "2026-12-29-laravel-rust-0-7",
    date: "2026-12-29",
    title: "Laravel Rust講座を0.7に対応",
    description:
      "データベースの設定とマイグレーションの書き方を、いま作られるアプリに合わせた。2つのstepのアプリも0.7に上げ、テストと画面の動きを確かめ直した。",
    category: "update",
    link: "/laravel-rust/build/hello-world",
  },
  {
    id: "2026-12-28-three-cli-flow",
    date: "2026-12-28",
    title: "「Claude Code・Codex・agyの連携フロー」を追加",
    description:
      "設計・実装・レビュー・不具合の調査で、誰が何を渡すかを、場面と困りごとを選んで見られる。届いた指摘を、直す・直さない・人が決めるに分ける演習も付けた。",
    category: "feature",
    link: "/claude-code/multi-ai/three-cli-flow",
  },
  {
    id: "2026-12-28-three-cli-review-script",
    date: "2026-12-28",
    title: "「2つのCLIのレビューを1つにまとめる」を追加",
    description:
      "Codexとagyに同じ差分を同時に読ませ、指摘を1つの一覧にするスクリプトと、Claude Codeから呼ぶスキルを載せた。片方が止まったときの扱いも決めてある。",
    category: "feature",
    link: "/claude-code/multi-ai/three-cli-review-script",
  },
  {
    id: "2026-12-28-antigravity-cli",
    date: "2026-12-28",
    title: "Gemini CLIのページを、Antigravity CLI（agy）のページに改訂",
    description:
      "導入とログイン、確認なしで進む範囲、agy -pの結果の読み方、Gemini CLIからの移り方をまとめた。これまでの学習記録は、新しいページに自動で写す。",
    category: "release",
    link: "/claude-code/ai-coding-agents/antigravity-cli",
  },
  {
    id: "2026-12-28-openai-codex-0180",
    date: "2026-12-28",
    title: "OpenAI Codexのページを、0.180.0の内容に更新",
    description:
      "承認とサンドボックスの組み合わせ、codex exec、スキルとフック、クラウドでの作業を加えた。廃止された書き方には、置き換え先を並べている。",
    category: "update",
    link: "/claude-code/ai-coding-agents/openai-codex",
  },
  {
    id: "2026-12-28-copilot-instructions",
    date: "2026-12-28",
    title: "GitHub Copilotの実行環境と指示ファイルの説明を訂正",
    description:
      "作業を頼む場所で実行環境が変わること、読まれる指示ファイルが機能ごとに違うことを反映した。",
    category: "fix",
    link: "/claude-code/ai-coding-agents/github-copilot",
  },
  {
    id: "2026-12-28-choosing-ai-tools",
    date: "2026-12-28",
    title: "AIツールの選び方を、今の製品と料金に更新",
    description:
      "比較の対象をAntigravity CLIに替え、無料で始められる範囲と、契約ごとに使えるツールを直した。Gitマニュアルの予備ツールのページも同じ内容にそろえている。",
    category: "update",
    link: "/claude-code/ai-coding-agents/choosing-tools",
  },
  {
    id: "2026-12-28-claude-code-commands-permissions",
    date: "2026-12-28",
    title: "Claude Codeのコマンドと権限の説明を、現行の動きに更新",
    description:
      "/code-reviewや/changelogへの移行、autoモードが既定になったこと、自動要約の目安と/autocompactを反映した。早見表も同じ内容にそろえている。",
    category: "update",
    link: "/claude-code/claude-intro/slash-commands",
  },
  {
    id: "2026-12-28-multi-ai-shared-skills",
    date: "2026-12-28",
    title: "複数のAIツールで、規約とスキルを共有する構成を更新",
    description:
      "Gemini CLIに代わるAntigravity CLIの設定ファイルを加え、スキルの実体を.agents/skills/に1つだけ置く形にした。DESIGN.mdのページは、検査ツールの0.5.0で測り直している。",
    category: "update",
    link: "/claude-code/multi-ai/multi-ai-coexistence",
  },
  {
    id: "2026-12-28-agent-teams-worktree",
    date: "2026-12-28",
    title: "エージェントチームとIDE連携の手順を更新",
    description:
      "人数の目安、ワークツリーの作り方、有効にしたときに普段の委任も変わる点を加えた。JetBrainsのプラグインで使える機能も、公式の説明に合わせている。",
    category: "update",
    link: "/claude-code/ide-agent-teams/agent-orchestration",
  },
  {
    id: "2026-12-28-claude-code-hook-examples",
    date: "2026-12-28",
    title: "Hookの設定例を、貼り付けてそのまま使える形に修正",
    description:
      "書式が崩れていた3つの例を直し、ファイル保護と自動整形が既存ファイルの編集（Edit）でも働くようにした。promptタイプとagentタイプの説明も、合否を判定する仕組みとして書き直した。",
    category: "fix",
    link: "/claude-code/hooks-advanced/hooks-recipes",
  },
  {
    id: "2026-12-28-claude-code-github-actions-setup",
    date: "2026-12-28",
    title: "GitHub Actions連携の手順と例を、現行の公式手順に更新",
    description:
      "GitHub Appの導入、認証に要るid-tokenの権限、リポジトリの取得、レビュー結果をPRに投稿する指定を加えた。CIでの権限の決め方と、Dockerで動かす例も直した。",
    category: "fix",
    link: "/claude-code/ci-cd/github-actions",
  },
  {
    id: "2026-12-27-blender-crane",
    date: "2026-12-27",
    title: "模型づくり編に「AIと動くクレーンを作り、動かして検査する」を追加",
    description:
      "壊れたクレーンをスライダーで動かして見分ける演習、原点と親子の決め方、64の姿勢で行う検査、荷物をつかんで船に積む操作画面を1ページにまとめた。",
    category: "feature",
    link: "/threejs/modeling/crane",
  },
  {
    id: "2026-12-27-blender-lighthouse",
    date: "2026-12-27",
    title: "Three.jsに「模型づくり編」を追加：AIとBlenderで灯台を作り、検査する",
    description:
      "壊れた灯台を3Dで回して見分ける演習から始めて、仕様の書き方、AIのCLIに渡す文、書き出したGLBの検査、Three.jsでの表示までを1ページで試せる。検査のほうが間違っていた実例も載せた。",
    category: "feature",
    link: "/threejs/modeling/lighthouse",
  },
  {
    id: "2026-12-25-card-text",
    date: "2026-12-25",
    title: "段組みのカードや横に並ぶ図で、文字が枠の外に出る所を直した",
    description:
      "タブレットの幅や、文字サイズを「大」にしたときに、見出しや箇条書きの文字がカードの右へ出ていた所を、各マニュアルで直した。幅の足りない間は、カードと流れ図を縦に並べる。",
    category: "fix",
    link: "/devflow/devops/dora",
  },
  {
    id: "2026-12-25-search-joined-number",
    date: "2026-12-25",
    title: "検索で「Vue3」「React19」のように、空白を入れずに書いても見つかる",
    description:
      "教材の側で「Vue 3」「React 19」のように空白を入れて書いているページも、結果に出る。",
    category: "fix",
    link: "/vue",
  },
  {
    id: "2026-12-25-narrow-width",
    date: "2026-12-25",
    title: "狭い画面や、文字を「大」にしたときの、ページの横のはみ出しを直した",
    description:
      "スマートフォンとタブレットの幅で、ページが横に動いたり、表の右側が切れたりする所を、トップと各マニュアルで直した。設定で文字サイズを「大」にしても横にはみ出さず、Reactの入口などでカードの文字が隣に隠れていた所も読める。OSで動きを減らす設定にしていると図が小さく描かれていたのも、ふだんと同じ大きさにした。",
    category: "fix",
    link: "/react",
  },
  {
    id: "2026-12-25-security-lab-back",
    date: "2026-12-25",
    title: "セキュリティの演習ページから、「戻る」1回で前のページに戻れるようにした",
    description:
      "SQLインジェクションやXSSなど、演習のある9ページで、「戻る」を2〜3回押さないと前のページに戻れなかったのを直した。あわせて、ログインの画面が無い4つの演習で、押すと「404 Not Found」になっていた「ログイン」のリンクを外した。",
    category: "fix",
    link: "/security/injection/sql-injection",
  },
  {
    id: "2026-12-25-search-manual-names",
    date: "2026-12-25",
    title: "検索に講座名を入れると、その講座のページが出るようにした",
    description:
      "サイドバーの検索で、「学び方」「Vue / Nuxt」「ClaudeCode」のような講座名から、その講座のページを探せるようにした。「React Props」のように語を足すとその講座の中を絞り、題名が合うページから順に並べる。",
    category: "fix",
    link: "/learning",
  },
  {
    id: "2026-12-25-nextjs-lab-back",
    date: "2026-12-25",
    title: "Next.jsの枠で、待っている間に「戻る」を押しても、戻った画面が残るようにした",
    description:
      "「Next.jsを書き換えて動かす枠」で、終わらない処理を直した直後に「戻る」を押しても、元の画面に引き戻されないようにした。正しく操作しても達成の印が付かないことがあった不具合も直し、next.config.tsの終わらない処理は、前より早く知らせるようにした。",
    category: "fix",
    link: "/react/nextjs-basics/layout",
  },
  {
    id: "2026-12-24-nextjs-lab-missions",
    date: "2026-12-24",
    title: "Next.jsの枠のミッションで、自分で決めた文や別の書き方でも印が付くようにした",
    description:
      "「Next.jsを書き換えて動かす枠」で、待つ画面や404の画面の文、見出しの囲み方、Suspenseの分け方を自分で決めても、達成の印が付くようにした。書き換えただけで画面を見る前に印が付く動きも直した。",
    category: "fix",
    link: "/react/nextjs-server/loading-error",
  },
  {
    id: "2026-12-24-nextjs-lab-server-stop",
    date: "2026-12-24",
    title: "Next.jsの枠で、サーバーが途中で止まったときに待ち続けないようにした",
    description:
      "「Next.jsを書き換えて動かす枠」で、書いたコードが止まらないとき、待っている送信や画面の移動が失敗として終わり、エラーの画面に進むようにした。ビルドを続けて押したときは、最後に押した分の画面が開く。",
    category: "fix",
    link: "/react/nextjs-practice/route-handlers",
  },
  {
    id: "2026-12-24-cloud-hash-credit",
    date: "2026-12-24",
    title: "雲の部品の乱数に、元のコードの作者とライセンスを載せた",
    description:
      "「空と雲を計算で描く」の雲の部品で、整数だけで作る乱数の元になった公開コードpcg3dの作者と、MIT Licenseの表示を足した。",
    category: "fix",
    link: "/threejs/ocean/sky",
  },
  {
    id: "2026-12-24-react-router-lab",
    date: "2026-12-24",
    title: "React Routerを、ページの中で動かせるようにした",
    description:
      "URL欄のある小さなブラウザで、ルートの追加、aタグとLinkの違い、URLの値の受け取り、共通の枠を試せる。",
    category: "feature",
    link: "/react/practice-app/routing",
  },
  {
    id: "2026-12-24-api-states-lab",
    date: "2026-12-24",
    title: "APIの返事を選んで、画面の出し分けを試せるようにした",
    description:
      "API連携のページで、成功・0件・失敗を切り替えながら、待機中の表示、再読み込み、データの送信を書ける。",
    category: "update",
    link: "/react/practice-app/api",
  },
  {
    id: "2026-12-24-portfolio-lab",
    date: "2026-12-24",
    title: "ポートフォリオを、自分の名前と作品で組み立てられるようにした",
    description:
      "書き換えた名前と作品が次のページの枠にも引き継がれ、絞り込み、詳細ページ、お問い合わせフォームまで作り進められる。",
    category: "update",
    link: "/react/practice-app/portfolio",
  },
  {
    id: "2026-12-24-architecture-placement",
    date: "2026-12-24",
    title: "ファイルの置き場所を決めると、importの向きが見える図を足した",
    description:
      "アーキテクチャの総論で、app・features・sharedのどこに置くかを選ぶと、向きの違反が線と文で分かる。検索の言葉を1つ上の部品へ移し、2つの部品で使う練習も足した。",
    category: "update",
    link: "/react/architecture/overview",
  },
  {
    id: "2026-12-24-token-ripple-lab",
    date: "2026-12-24",
    title: "色のトークンを1行変えて、部品への広がりを見られるようにした",
    description:
      "デザインシステムのページで、付いてくる部品と取り残される部品が分かる。Buttonのpropsの設計も書いて試せる。",
    category: "update",
    link: "/react/architecture/design-system",
  },
  {
    id: "2026-12-24-release-desk",
    date: "2026-12-24",
    title: "変更を選んで、次のバージョン番号を決める練習を足した",
    description:
      "長期運用とチーム開発のページで、修正・機能の追加・破壊的変更を選ぶと、次のバージョンと変更履歴が決まる。古い名前を残したまま、Buttonを新しい名前へ移す練習も足した。",
    category: "update",
    link: "/react/architecture/maintenance",
  },
  {
    id: "2026-12-24-next15-lab",
    date: "2026-12-24",
    title: "Next.js 15の変更点を、書き換えて確かめられるようにした",
    description:
      "paramsをawaitする形への直し方、fetchのキャッシュの既定、after()が動く順番を試せる。",
    category: "update",
    link: "/react/nextjs-advanced/next15-features",
  },
  {
    id: "2026-12-24-next16-lab",
    date: "2026-12-24",
    title: "同じコードが14・15・16でどう動くかを、切り替えて比べる図を足した",
    description:
      "Next.js 16のページで、proxy.tsへの改称とCache Componentsを書き換えて動かせる。",
    category: "update",
    link: "/react/nextjs-advanced/next16-features",
  },
  {
    id: "2026-12-24-ppr-lab",
    date: "2026-12-24",
    title: "PPRのページに、Suspenseの境界を動かす枠を足した",
    description:
      "先に届く部分と後から届く部分を時間の帯で見られ、境界の位置を変えると先に届く範囲が変わる。",
    category: "update",
    link: "/react/nextjs-advanced/next15-ppr",
  },
  {
    id: "2026-12-24-rsc-lab",
    date: "2026-12-24",
    title: "\"use client\"を付け外しして、届くコードを見比べられるようにした",
    description:
      "Server Componentsのページに、ブラウザに届くコードの変わり方を見る枠を置いた。鍵をサーバーにとどめる書き方と、サーバーでデータを読む書き方も試せる。",
    category: "update",
    link: "/react/nextjs-server/rsc",
  },
  {
    id: "2026-12-24-client-components-lab",
    date: "2026-12-24",
    title: "Client Componentsのページに、エラーを見てから直す枠を足した",
    description:
      "サーバーの部品にonClickを書いたときのエラーを読み、小さな部品に切り出して直せる。childrenで渡す形と、propsで渡せる値も確かめられる。",
    category: "update",
    link: "/react/nextjs-server/client",
  },
  {
    id: "2026-12-24-data-fetching-lab",
    date: "2026-12-24",
    title: "データの待ち時間とキャッシュを、記録で比べる枠を足した",
    description:
      "データ取得のページで、順番に待つときと並べて待つときの時間や、読み込み直したときの返事の使い回しを見比べられる。",
    category: "update",
    link: "/react/nextjs-server/data-fetching",
  },
  {
    id: "2026-12-24-loading-error-lab",
    date: "2026-12-24",
    title: "APIをわざと失敗させて、エラーの画面から戻る枠を足した",
    description:
      "Loading / Error UIのページで、loading.tsxの有無も比べられる。エラーから戻る関数の説明は、Next.js 16.3で安定したretryに直した。",
    category: "update",
    link: "/react/nextjs-server/loading-error",
  },
  {
    id: "2026-12-24-route-handlers-lab",
    date: "2026-12-24",
    title: "route.tsを書いて、リクエストを送れるようにした",
    description:
      "Route Handlersのページで、GET・POST・DELETEの番号と本文を確かめられる。APIが返した入力の誤りを、フォームに出すところまで試せる。",
    category: "update",
    link: "/react/nextjs-practice/route-handlers",
  },
  {
    id: "2026-12-24-server-actions-lab",
    date: "2026-12-24",
    title: "Server Actionsのページに、フォームを送って試す枠を足した",
    description:
      "revalidatePathの有無で一覧の変わり方を比べ、送っている間の表示と入力の誤りを出せる。届いた値をサーバーで確かめる書き方も試せる。",
    category: "update",
    link: "/react/nextjs-practice/server-actions",
  },
  {
    id: "2026-12-24-proxy-lab",
    date: "2026-12-24",
    title: "proxy.tsで通り道を変える枠を足した",
    description:
      "ミドルウェアと認証のページで、Cookieの有無による行き先と、redirectとrewriteの違いを見比べられる。ヘッダーとCookieのコード例は、値がページに届く順番に直した。",
    category: "update",
    link: "/react/nextjs-practice/middleware",
  },
  {
    id: "2026-12-24-image-metadata-lab",
    date: "2026-12-24",
    title: "sizesで届く画像の幅が変わる様子を見られるようにした",
    description:
      "画像最適化とメタデータのページで、検索結果とSNSのカードの見本も書き換えられる。priorityの説明は、Next.js 16のpreloadに直した。",
    category: "update",
    link: "/react/nextjs-practice/optimization",
  },
  {
    id: "2026-12-24-nextjs-rendering-timeline",
    date: "2026-12-24",
    title: "CSR・SSR・SSGを、同じ時刻で見比べる帯を足した",
    description:
      "Next.jsとはのページで、いつ画面が見えて、いつボタンが押せるようになるかを3つの作り方で比べられる。1行書き換えて動かす枠も置いた。",
    category: "update",
    link: "/react/nextjs-basics/what-is-nextjs",
  },
  {
    id: "2026-12-24-create-next-app-files",
    date: "2026-12-24",
    title: "create-next-appの質問に答えると、できるファイルが見えるようにした",
    description:
      "プロジェクト作成のページで、答えを変えるとファイルの木と中身が変わる。16.5.3で実際に作った結果を使っている。",
    category: "update",
    link: "/react/nextjs-basics/project-setup",
  },
  {
    id: "2026-12-24-nextjs-layout-lab",
    date: "2026-12-24",
    title: "layoutとtemplateで、残る状態を比べる枠を足した",
    description:
      "レイアウトのページで、同じボタンを両方に置き、ページを移ったあとに残る数と0に戻る数を確かめられる。",
    category: "update",
    link: "/react/nextjs-basics/layout",
  },
  {
    id: "2026-12-24-nextjs-tailwind-lab",
    date: "2026-12-24",
    title: "Next.jsでのTailwind CSSとMUIのページに、書き換える枠を足した",
    description:
      "@themeの色を1か所変えて全体の変化を見る枠と、部品をどこから使うかを試す枠を置いた。手動で入れる手順も、いまの公式の方法に直した。",
    category: "update",
    link: "/react/nextjs-css/tailwind-mui",
  },
  {
    id: "2026-12-24-nextjs-css-first-html",
    date: "2026-12-24",
    title: "4つの書き方で、最初のHTMLに色が付くかを比べる枠を足した",
    description:
      "CSS Modulesとstyled-componentsのページで、同じ名前のクラスがぶつかる所も直して試せる。レジストリが要る場面の説明を、実測に合わせて書き直した。",
    category: "update",
    link: "/react/nextjs-css/css-modules-sc",
  },
  {
    id: "2026-12-24-vercel-release-lab",
    date: "2026-12-24",
    title: "pushからロールバックまでを、画面の中で試せるようにした",
    description:
      "Vercelのページで、プレビューと本番の画面がどう変わるかを見られる。NEXT_PUBLIC_の有無で、値がどこに届くかを確かめる枠も置いた。",
    category: "update",
    link: "/react/deploy/vercel",
  },
  {
    id: "2026-12-24-nextjs-summary-practice",
    date: "2026-12-24",
    title: "Next.jsの総まとめに、3か所の間違いを直す枠を足した",
    description:
      "買い物メモを仕上げる問題と、復習先のページが分かるクイズも置いた。",
    category: "update",
    link: "/react/deploy/summary",
  },
  {
    id: "2026-12-24-copy-button",
    date: "2026-12-24",
    title: "コードのコピーが失敗したときに、そう知らせるようにした",
    description:
      "クリップボードを使えないブラウザでも「コピーしました」と出ていたのを直した。コピーできなかったときは×の印と案内を出す。",
    category: "fix",
    link: "/react/accessibility/semantic-aria",
  },
  {
    id: "2026-12-24-shortcut-table",
    date: "2026-12-24",
    title: "ReactとThree.jsのトップの、キー操作の表を直した",
    description:
      "矢印キーの組み合わせなど、押しても動かないキーが書いてあった。実際に使えるキーに書き直した。",
    category: "fix",
    link: "/threejs",
  },
  {
    id: "2026-12-24-challenge-lines",
    date: "2026-12-24",
    title: "コード問題で、書き換える行と、まだ済んでいない行を示すようにした",
    description:
      "すべてのコード問題とVueの空欄の問題で、エディタの書き換える行に印と番号を付けた。「チェックする」を押すと、見直す行が一覧で出て、押すとその行へ動ける。",
    category: "update",
    link: "/threejs/ocean/voyage",
  },
  {
    id: "2026-12-24-nextjs-routing-playground",
    date: "2026-12-24",
    title: "Next.jsのファイルを書き換えて動かす枠を足した",
    description:
      "ページとルーティングのページで、フォルダとファイルを足すとURLが増える様子を、小さなブラウザとサーバーの記録で確かめられる。[slug]、layoutの入れ子、404の画面、リンクの移動も試せる。",
    category: "feature",
    link: "/react/nextjs-basics/routing",
  },
  {
    id: "2026-12-24-text-contrast",
    date: "2026-12-24",
    title: "読み取りにくかった文字の色を直した",
    description:
      "明るいテーマで薄すぎた「対応」「推奨」などの文字と、ほとんど見えなかった一覧の✓を、背景に対して4.5:1以上の濃さにした。暗いテーマで地の色が明るいまま残っていた枠も直した。",
    category: "fix",
    link: "/git/markdown-prompt/prompt-engineering",
  },
  {
    id: "2026-12-24-git-terminal",
    date: "2026-12-24",
    title: "Gitのコマンドを打てる練習用の端末を足した",
    description:
      "コミットのページなどに、Gitのコマンドを打つと本物と同じ形の結果が返る端末を置いた。作業ツリー・ステージ・コミットの履歴の図が、1行ごとに変わる。",
    category: "feature",
    link: "/git/workflow/commit",
  },
  {
    id: "2026-12-24-git-push-pull",
    date: "2026-12-24",
    title: "PushとPullを、画面の中で試せるようにした",
    description:
      "PushとPullのページで、手元とGitHubのどちらに新しいコミットがあるかを図で見ながら、送る・取り込む操作を試せる。",
    category: "update",
    link: "/git/workflow/push-pull",
  },
  {
    id: "2026-12-24-git-undo",
    date: "2026-12-24",
    title: "変更を取り消す手順を足した",
    description:
      "差分・履歴確認のページに、git restore・git reset・git revertの使い分けの表と、実際に取り消してみる端末を置いた。",
    category: "update",
    link: "/git/workflow/history",
  },
  {
    id: "2026-12-24-git-conflict",
    date: "2026-12-24",
    title: "コンフリクトを直す練習を足した",
    description:
      "ブランチの基本のページに、コンフリクトの印の読み方と、マージを最後まで仕上げる端末を置いた。",
    category: "update",
    link: "/git/workflow/branch",
  },
  {
    id: "2026-12-24-git-entrance",
    date: "2026-12-24",
    title: "Gitマニュアルの入口を整理した",
    description:
      "トップに小さな端末を置き、所要時間と画面の説明を実物に合わせた。Macの表示では、WSL2のページからGitHub CLIのページへ直接進める。",
    category: "update",
    link: "/git",
  },
  {
    id: "2026-12-24-git-markdown",
    date: "2026-12-24",
    title: "Markdown入門を、書くところから始められるようにした",
    description:
      "書く問題をページの先頭側へ移した。記号を入れると、プレビューがすぐ変わる。",
    category: "update",
    link: "/git/github/markdown",
  },
  {
    id: "2026-12-24-vue-playground",
    date: "2026-12-24",
    title: "Vueマニュアルで、.vueを書き換えて結果をすぐ見られるようにした",
    description:
      "Vue / Nuxtマニュアルの各ページに、単一ファイルコンポーネントを書き換えると結果が変わる枠を置いた。間違えた行には、行番号と日本語の説明が出る。",
    category: "feature",
    link: "/vue/basics/reactivity",
  },
  {
    id: "2026-12-24-vue-challenges",
    date: "2026-12-24",
    title: "Vueマニュアルに、動かして答え合わせをする空欄の問題を足した",
    description:
      "空欄を埋めて「答え合わせ」を押すと、書いた部品を実際に動かし、ボタンを押した結果で確かめる。解いた問題は、ほかのコード問題と同じように学習の記録に残る。",
    category: "update",
    link: "/vue/basics/components",
  },
  {
    id: "2026-12-24-vue-router-pinia",
    date: "2026-12-24",
    title: "PiniaとVue Routerを、ページの中で動かせるようにした",
    description:
      "ストアの計算やルートの定義を書き換えて、カートの表示やURLの変わり方を確かめられる。Piniaの導入コマンドも、Pinia 4に合わせて直した。",
    category: "update",
    link: "/vue/state-routing/pinia",
  },
  {
    id: "2026-12-24-nuxt-rendering",
    date: "2026-12-24",
    title: "Nuxtの描画方式を、操作して比べる図を足した",
    description:
      "SSR・SSG・ISR・SPAで、HTMLがいつ作られるかを1手ずつ動かして比べる。ファイル名からURLが決まる変換、ミドルウェアの通り道、useFetchの状態も、模擬で試せる。",
    category: "update",
    link: "/vue/nuxt-server/rendering-modes",
  },
  {
    id: "2026-12-24-nuxt-docs",
    date: "2026-12-24",
    title: "Nuxtの設定とデプロイの説明を、公式文書に合わせた",
    description:
      "compatibilityVersionの書き場所、runtimeConfig.publicの値が届く経路、本番での.envの扱い、Cloudflareのプリセット名を、Nuxt 4.7.1の内容に直した。",
    category: "fix",
    link: "/vue/nuxt-server/deploy",
  },
  {
    id: "2026-12-24-vue-ref-const",
    date: "2026-12-24",
    title: "リアクティビティのページで、count++の説明を直した",
    description:
      "constで宣言したrefに.valueを付けずにcount++と書くと、代入のエラーになる。本文とクイズの解説を、実際の動きに合わせた。",
    category: "fix",
    link: "/vue/basics/reactivity",
  },
  {
    id: "2026-12-24-ux-labs",
    date: "2026-12-24",
    title: "UXデザインの全ページに、触って確かめる見本を足した",
    description:
      "つまみや切り替えで結果がすぐ変わる見本を、全ページに置いた。トップでは、余白・文字の大きさ・色の濃さの3つのスイッチで、同じ案内の読む順番が変わる。",
    category: "update",
    link: "/ux-design",
  },
  {
    id: "2026-12-24-ux-visual-labs",
    date: "2026-12-24",
    title: "余白・コントラスト・色の見え方・文字の階層を、動かして確かめられるようにした",
    description:
      "ビジュアルデザインの原則のページで、余白の比とまとまり、コントラスト比とAA・AAAの判定、色の見え方の違い、文字の倍率を自分で動かせる。",
    category: "update",
    link: "/ux-design/ui-design/visual-design",
  },
  {
    id: "2026-12-24-ux-token-lab",
    date: "2026-12-24",
    title: "デザイントークンの参照をたどる見本を足した",
    description:
      "1つの色を変えると複数の部品が同時に変わる様子を、原液・用途名・部品専用のつながりと一緒に見られる。できた値はDTCG形式で写せる。",
    category: "update",
    link: "/ux-design/for-designers/design-tokens-for-designers",
  },
  {
    id: "2026-12-24-ux-card-sort",
    date: "2026-12-24",
    title: "カードソートと木構造テストを、ページの中で体験できるようにした",
    description:
      "情報アーキテクチャのページで、8枚のカードを3つの箱に分け、その箱の名前だけを頼りに目的の項目へ着けるかを試せる。クリックとキーボードだけでも操作できる。",
    category: "update",
    link: "/ux-design/ia-wireframe/information-architecture",
  },
  {
    id: "2026-12-24-ux-usability-lab",
    date: "2026-12-24",
    title: "使いにくい画面で予約し、つまずきを記録する体験を足した",
    description:
      "ユーザビリティテストのページで、参加者として予約の画面を操作し、見つけた問題に影響と頻度を付けて、直した画面と比べられる。",
    category: "update",
    link: "/ux-design/evaluation/usability-testing",
  },
  {
    id: "2026-12-24-ux-research-lab",
    date: "2026-12-24",
    title: "観察メモの仕分けと、質問の選び方を練習できるようにした",
    description:
      "ユーザーリサーチのページで、メモを事実と解釈に分けて、解釈を事実で支える練習ができる。返事に出来事が入る聞き方も比べられる。",
    category: "update",
    link: "/ux-design/research/user-research",
  },
  {
    id: "2026-12-24-ux-motion-lab",
    date: "2026-12-24",
    title: "画面の遷移の種類と時間を比べる見本を足した",
    description:
      "Figmaプロトタイピングのページで、ディゾルブ・プッシュ・スマートアニメートなどの動きを、時間と調子を変えて比べられる。端末で動きを減らす設定にしていると、止まった状態で始まる。",
    category: "update",
    link: "/ux-design/prototyping/figma-prototype",
  },
  {
    id: "2026-12-24-api-console",
    date: "2026-12-24",
    title: "API設計に、リクエストを送って返事を見る画面を足した",
    description:
      "HTTPの基礎やREST設計のページで、メソッド・ヘッダー・本文を書き換えて送り、生のレスポンスとサーバー側のデータの変化をその場で見られる。通信はページの中だけで終わる。",
    category: "update",
    link: "/api/basics/http",
  },
  {
    id: "2026-12-24-api-idempotency-caching",
    date: "2026-12-24",
    title: "同じ注文を2回送る場面と、304の返事を試せるようにした",
    description:
      "冪等性のページでは、Idempotency-Keyの有無で注文が何件できるかを見比べる。キャッシュのページでは、ETagを付けて304を受け取り、Cache-Controlの値ごとに控えの使われ方を見る。",
    category: "update",
    link: "/api/rest-design/idempotency",
  },
  {
    id: "2026-12-24-api-openapi-lab",
    date: "2026-12-24",
    title: "OpenAPIのページに、直すとすぐ検証される欄を足した",
    description:
      "誤りの入った仕様書を直すと、行番号つきの指摘と操作の一覧がその場で変わる。スキーマとデータの突き合わせと、仕様書から作った画面での実行も試せる。",
    category: "update",
    link: "/api/openapi/document-structure",
  },
  {
    id: "2026-12-24-api-react-states",
    date: "2026-12-24",
    title: "React連携のページで、待機・成功・0件・失敗を切り替えられるようにした",
    description:
      "返事を届ける順番と中身を選び、loading・error・dataと画面の対応を見られる。中断したリクエストが待機中の表示を消さないように、コード例も直した。",
    category: "update",
    link: "/api/practice/react",
  },
  {
    id: "2026-12-24-api-debugging-quiz",
    date: "2026-12-24",
    title: "壊れたリクエストの原因を当てる演習を足した",
    description:
      "デバッグのページで、4つの症状についてリクエストを送って返事を読み、URL・ヘッダー・本文などのどこに原因があるかを選んで確かめる。",
    category: "update",
    link: "/api/quality/debugging-tools",
  },
  {
    id: "2026-12-24-preview-links",
    date: "2026-12-24",
    title: "結果の枠の中のリンクを押すと、行き先が出るようにした",
    description:
      "コードを書き換える枠でリンクを押しても、結果が消えずに行き先が出る（#で始まるリンクは、枠の中のその場所へ移る）。フォームの教材の登録フォームは、送信の結果にパスワードを出さない。",
    category: "fix",
    link: "/react/state-events/forms",
  },
  {
    id: "2026-12-24-narrow-width",
    date: "2026-12-24",
    title: "スマートフォンの幅で、ページが横に動かないようにした",
    description:
      "長いコードや見出しが画面の外へ出ていた21ページを直した。長いコードは枠の中だけが横に動き、行より長い見出しやURLは途中で折り返す。",
    category: "fix",
    link: "/react/nextjs-basics/what-is-nextjs",
  },
  {
    id: "2026-12-24-react-challenge-results",
    date: "2026-12-24",
    title: "Reactのコード問題すべてに、動く結果を付けた",
    description:
      "関数だけ・CSSだけを書く問題にも、書いたコードを使う小さな画面を付けた。ToDoの追加と削除、カート、キー操作、横に動く表などを、答えを書いてすぐ操作できる。",
    category: "update",
    link: "/react/state-events/use-state",
  },
  {
    id: "2026-12-24-split-portfolio",
    date: "2026-12-24",
    title: "ポートフォリオ制作を3ページに分けた",
    description:
      "設計とレイアウト、トップページの組み立て、詳細ページとフォームの仕上げに分けた。1ページで1つの区切りまで進む。完了の記録とブックマークは、1ページ目に残る。",
    category: "update",
    link: "/react/practice-app/portfolio",
  },
  {
    id: "2026-12-24-split-nextjs-versions",
    date: "2026-12-24",
    title: "Next.js 15と16の変更点を、別のページに分けた",
    description:
      "15の変更点と、16の変更点（Turbopackの既定化、proxyへの改称、Cache Components、React Compiler）を、それぞれのページで読めるようにした。",
    category: "update",
    link: "/react/nextjs-advanced/next16-features",
  },
  {
    id: "2026-12-24-react-step-numbers",
    date: "2026-12-24",
    title: "ページのSTEP番号と、ほかのページへの案内を直した",
    description:
      "ページの上と下で違っていた番号をそろえ、Reactの古い番号の案内を、行き先の題名が付いたリンクに替えた。Reactのトップの一覧には、デザイントークン・コンポーネント駆動開発・テスト戦略の章を足した。",
    category: "fix",
    link: "/react",
  },
  {
    id: "2026-12-24-preview-form-submit",
    date: "2026-12-24",
    title: "結果の枠の中で、フォームの送信とalert()が動くようにした",
    description:
      "枠の設定で止められていて、送信ボタンを押しても何も起きない見本があった。入力の誤りの表示や、送信した後の結果まで確かめられる。",
    category: "fix",
    link: "/react/state-events/forms",
  },
  {
    id: "2026-12-24-fold-long-code",
    date: "2026-12-24",
    title: "長いコードを畳んで出すようにした",
    description:
      "40行を超えるコードは、はじめの20行ほどを見せ、ボタンで全体を開く。本文の流れを追いながら読める。コピーのボタンは、畳んだままでも全体を写す。",
    category: "update",
    link: "/react/practice-app/portfolio",
  },
  {
    id: "2026-12-24-resume-from-top",
    date: "2026-12-24",
    title: "トップから、前に開いていたページの続きへ戻れるようにした",
    description:
      "最後に開いたページと、完了したステップ・解いた問題・連続日数をトップに出す。はじめて開いた人には、最初の行き先を3つ示す。すぐ書ける問題も、お知らせより上へ移した。",
    category: "feature",
    link: "/",
  },
  {
    id: "2026-12-24-react-first-line",
    date: "2026-12-24",
    title: "Reactの最初のページに、1か所だけ書き換える問題を足した",
    description:
      "説明を読む前に、名前を書いて画面に出す問題と、部品をもう1つ置く問題を解ける。環境構築のページには、インストールを後回しにして進む道順を書いた。",
    category: "update",
    link: "/react/react-basics/hello-react",
  },
  {
    id: "2026-12-24-solved-challenges",
    date: "2026-12-24",
    title: "解いたコード問題が記録に残るようにした",
    description:
      "解いた問題に「解答済み」と出て、前に解いたコードを開き直せる。UIトレーニングでは、40問のうち何問を解いたかと、まだ解いていない問題へ移るボタンを出した。問題を解いた日も、連続記録に数える。",
    category: "feature",
    link: "/training",
  },
  {
    id: "2026-12-24-challenge-check",
    date: "2026-12-24",
    category: "update",
    title: "コード問題の判定とヒントを、使いやすく直した",
    description:
      "引用符の種類が違っても正解になる。動かないコードには直す場所の手がかりを、空欄が残っていれば残りの数を出す。クイズの選択肢は、正解の位置が偏らない並びにした。",
    link: "/training",
  },
  {
    id: "2026-12-24-search-jumps-to-text",
    date: "2026-12-24",
    title: "検索で選んだ語が載っている所へ、直接移るようにした",
    description:
      "これまでは、語が見出しと同じときだけその場所へ移っていた。今は、その語を含む見出しへ、無ければ本文の載っている所へ移る。",
    category: "update",
    link: "/react/react-basics/components",
  },
  {
    id: "2026-12-23-ocean-wave-formula-source",
    date: "2026-12-23",
    title: "海の波のコードを、出典の式と見比べられる書き方にした",
    description:
      "Gerstner波の位置と、法線を求める式を、ページの下の出典に載っている式の順に書き直した。変数の名前も、出典に合わせてthetaとomegaにした。波の見た目は変わらない。",
    category: "update",
    link: "/threejs/ocean/normals",
  },
  {
    id: "2026-12-23-ocean-tools-and-page-zoom",
    date: "2026-12-23",
    title: "海のデモの上でも、Ctrlキーとホイールでページを拡大できるようにした",
    description:
      "デモを1回押した後は視点の拡大に使われていた操作を、ページの拡大に戻した。船のページの部品の一覧では、物を作る道具と、日差しと影を2つに分けた。前の部品だけを、海や空の無い場面でも使える。",
    category: "update",
    link: "/threejs/ocean/voyage",
  },
  {
    id: "2026-12-23-page-sources-everywhere",
    date: "2026-12-23",
    category: "fix",
    title: "登録してある出典を、すべてのページの下に出した",
    description:
      "React・Git・AI・Claude Code・p5.jsの一部のページで、出典の一覧が抜けていた。ページの下の「このページの出典」から、本文が根拠にした資料へ進める。Markdown版にも同じ一覧が入る。",
    link: "/p5js/basics/first-sketch",
  },
  {
    id: "2026-12-23-threejs-page-sources",
    date: "2026-12-23",
    title: "Three.jsの全ページの下に、参考にした資料の一覧を出した",
    description:
      "式や仕組みの元になった公開資料へ、各ページの「このページの出典」から進める。海のシェーダー編の最初の3ページには資料を新しく付け、波の広がり方や海底の光の揺らぎの資料も足した。",
    category: "update",
    link: "/threejs/ocean/gerstner",
  },
  {
    id: "2026-12-23-codex-plans",
    date: "2026-12-23",
    title: "Codexのプラン別の使える範囲と利用枠を、12月時点の料金ページに合わせた",
    description:
      "FreeとGoはデスクトップアプリでの利用、CLIやIDE拡張はPlus以上とされるようになった。利用枠の目安、Proの価格、上限に達したあとの続け方も更新した。",
    category: "fix",
    link: "/claude-code/ai-coding-agents/openai-codex",
  },
  {
    id: "2026-12-23-chromatic-turbosnap",
    date: "2026-12-23",
    title: "ChromaticのTurboSnapが既定で有効になったことを反映した",
    description:
      "Chromatic CLI 19.0.0以降のStorybookのビルドでは、CIで10回ビルドを終えたあと、変更の影響を受けるストーリーだけの撮影が自動で有効になる。pull_requestでの実行には対応していないので、CIの設定例もpushに直した。",
    category: "fix",
    link: "/react/storybook/figma",
  },
  {
    id: "2026-12-23-edge-runtime-deprecated",
    date: "2026-12-23",
    title: "Next.js 16.3からのEdge Runtimeの扱いを書き直した",
    description:
      "runtimeにedgeを指定する書き方は非推奨になり、指定を外してNode.jsランタイムで動かすよう案内されている。",
    category: "fix",
    link: "/infra/edge/edge-functions",
  },
  {
    id: "2026-12-23-stack-guide",
    date: "2026-12-23",
    title: "8つの講座の1ページ目に、技術の使い分けを追加",
    description:
      "Go・Rust・Laravel Rust・React・Vue・Three.js・p5.js・AI/MLの講座で、選ばれる理由、使われている現場、別の技術が合う場面を、学び始める前に確かめられる。使用率の推移のグラフは、年を動かして比べられる。",
    category: "update",
    link: "/go",
  },
  {
    id: "2026-12-23-claude-code-models-december",
    date: "2026-12-23",
    title: "Claude Codeの既定モデルとeffort、Fast Modeの説明を、12月時点の公式ドキュメントに合わせた",
    description:
      "既定モデルはPro / Max / Ultra / TeamとAPIでOpus 5.6、EnterpriseでOpus 5.5。effortの既定がmediumになる範囲、ユーザー設定のeffortLevelが無視される範囲、ultrathinkの働き、Fast Modeの対応モデルと料金も更新した。",
    category: "fix",
    link: "/claude-code/claude-core/extended-thinking",
  },
  {
    id: "2026-12-23-claude-code-sandbox-boundary",
    date: "2026-12-23",
    title: "サンドボックスの説明に、セキュリティ境界ではないことを書き足した",
    description:
      "公式ドキュメントの説明が変わったので、できることを「書き込み先と接続先の制限」に書き直した。確実に隔離したいときは、コンテナか仮想マシンの中で動かす。",
    category: "fix",
    link: "/claude-code/claude-core/security-permissions",
  },
  {
    id: "2026-12-23-claude-code-setup-and-tools",
    date: "2026-12-23",
    title: "Claude Codeの導入要件と、プラグイン・Hooks・Chrome連携の説明を更新した",
    description:
      "npmで入れるときの要件はNode.js 18以上。/pluginの画面のタブ、Setupで使えるHookの種類、MCPの出力の上限、Chrome連携が使えない構成も、いまの公式ドキュメントに合わせた。",
    category: "fix",
    link: "/claude-code/claude-intro/install-setup",
  },
  {
    id: "2026-12-23-claude-api-thinking-blocks",
    date: "2026-12-23",
    title: "Claude APIのコード例を、思考のブロックが返るモデルでも動く形にした",
    description:
      "モデルをclaude-sonnet-5-6にし、応答から種類がtextのブロックを選んで取り出すようにした。max_tokensは思考の分も含むので、余裕を持たせている。",
    category: "fix",
    link: "/ai-ml/lmops/llm-basics",
  },
  {
    id: "2026-12-23-go-koshin",
    date: "2026-12-23",
    title: "Go入門を、更新チェッカーを作る講座に作り直した",
    description:
      "お気に入りのサイトを見に行き、新しい記事だけを知らせるアプリを、最初のページから組み立てる。完成形はページの中で触れて、できあがったものは自分のPCで毎日使える。ページのURLと、読み終えた印は変わらない。",
    category: "release",
    link: "/go",
  },
  {
    id: "2026-12-23-go-feed",
    date: "2026-12-23",
    title: "Go: 3つの形のフィードを読む",
    description:
      "RSS 2.0・RSS 1.0・Atomを見分けて、同じ記事の一覧にする。フィードを貼ると、講座で書くGoのコードがその場で読む。読めないサイトは、理由を出して先へ進む。",
    category: "update",
    link: "/go/types/interfaces",
  },
  {
    id: "2026-12-23-go-fetch",
    date: "2026-12-23",
    title: "Go: サイトから取ってくる",
    description:
      "練習用のサイトを自分のPCで動かし、記事を取ってくる。そのあと、同時に取りに行く書き方と、待つ時間の決め方へ進む。棒の図で、かかる時間を比べられる。",
    category: "feature",
    link: "/go/concurrency/fetch",
  },
  {
    id: "2026-12-23-go-notify",
    date: "2026-12-23",
    title: "Go: 新しい記事を通知で知らせる",
    description:
      "決めた間隔で確かめて、増えたらブラウザの通知を出す。Ctrl+Cできれいに止める書き方も扱う。",
    category: "feature",
    link: "/go/practice/notify",
  },
  {
    id: "2026-12-23-go-discover",
    date: "2026-12-23",
    title: "Go: サイトのURLから、フィードを見つける",
    description:
      "ページの中のリンクと、よく使われる場所を順に探し、サイトのURLを入れるだけで足せるようにする。1つのファイルにして自動で動かす手順は、1つ前のページにある。",
    category: "feature",
    link: "/go/practice/discover",
  },
  {
    id: "2026-12-23-threejs-basics-scene",
    date: "2026-12-23",
    title: "はじめの1ページを、立方体から灯台までつながる内容に改訂",
    description:
      "平らな四角を、カメラの向き・光・影を足して立体に見せ、続けて灯台の模型で親子関係を試せる。基礎編と応用編のデモは、同じ灯台の模型を中心に組み立てている。",
    category: "update",
    link: "/threejs/basics/scene",
  },
  {
    id: "2026-12-23-threejs-basics-camera",
    date: "2026-12-23",
    title: "カメラのページに、写る範囲を外から見るデモとレンズのぼけを追加",
    description:
      "画角・距離・手前と奥の限界を動かすと、カメラの外から見た図と、撮った絵が一緒に変わる。遠くの面がちらつく理由と、nearの決め方も数値で示している。",
    category: "update",
    link: "/threejs/basics/camera",
  },
  {
    id: "2026-12-23-threejs-basics-renderer",
    date: "2026-12-23",
    title: "レンダラーのページに、設定の見比べと、重ねて描く仕組みを追加",
    description:
      "画素の比・輪郭・影・トーンマッピングを、左右に並べた灯台で見比べられる。位置を少しずつずらして何枚も描き、平均して輪郭と影をなめらかにする方法も扱う。",
    category: "update",
    link: "/threejs/basics/renderer",
  },
  {
    id: "2026-12-23-threejs-basics-geometry",
    date: "2026-12-23",
    title: "ジオメトリのページで、灯台を部品までばらせるように",
    description:
      "三角形の網と面の向きを見ながら分割数を変え、続けて灯台を部品に分けて、どの形でできているかを調べられる。角を丸めた形の作り方も載せた。",
    category: "update",
    link: "/threejs/basics/geometry",
  },
  {
    id: "2026-12-23-threejs-basics-material",
    date: "2026-12-23",
    title: "マテリアルのページに、粗さと金属らしさの一覧を追加",
    description:
      "粗さと金属らしさを変えた球を並べ、周りの映り込みを消したときの差も確かめられる。塗料・ガラス・金属などの作り分けは、同じ形を並べて示している。",
    category: "update",
    link: "/threejs/basics/material",
  },
  {
    id: "2026-12-23-threejs-basics-light",
    date: "2026-12-23",
    title: "ライトのページに、昼・夕方・夜の照らし分けを追加",
    description:
      "光の種類を1つずつ当てて影の形を比べ、同じ灯台を3つの時間帯で照らせる。強さの単位を表で比べ、影に要る5つの設定と、縞の直し方も説明している。",
    category: "update",
    link: "/threejs/basics/light",
  },
  {
    id: "2026-12-23-threejs-applied-textures",
    date: "2026-12-23",
    title: "テクスチャのページに、石と木の画像を1枚ずつ足すデモを追加",
    description:
      "色・凹凸・粗さの画像を順に貼り、灯台の足もとが変わる様子を見比べられる。画像の点と面の点の対応（UV）と、使うメモリの求め方も扱う。",
    category: "update",
    link: "/threejs/applied/textures",
  },
  {
    id: "2026-12-23-threejs-applied-model-loading",
    date: "2026-12-23",
    title: "モデル読み込みのページを、灯台守の家を題材に改訂",
    description:
      "自作のglTFの模型を読み込み、部品の一覧・風見の動き・夜の明かりを試せる。大きさの合わせ方と、ファイルを軽くする手順も載せた。",
    category: "update",
    link: "/threejs/applied/model-loading",
  },
  {
    id: "2026-12-23-threejs-applied-interaction",
    date: "2026-12-23",
    title: "インタラクションのページに、部品の説明が出るデモを追加",
    description:
      "灯台の部品に触れると名前が、選ぶと説明が出る。マウス・指・キーボードのどれでも選べる作り方を、当たりを調べる形と一緒に説明している。",
    category: "update",
    link: "/threejs/applied/interaction",
  },
  {
    id: "2026-12-23-threejs-applied-responsive",
    date: "2026-12-23",
    title: "レスポンシブのページに、枠の幅を変えられるデモを追加",
    description:
      "縦横比の更新と、カメラの距離の調整を別々に切り替え、3基の灯台が枠に収まる条件を確かめられる。",
    category: "update",
    link: "/threejs/applied/responsive",
  },
  {
    id: "2026-12-23-threejs-applied-orbit-controls",
    date: "2026-12-23",
    title: "OrbitControlsのページに、カメラの動きを外から見るデモを追加",
    description:
      "慣性・距離・角度の範囲を変えると、カメラが動ける面が一緒に変わる。スマートフォンでページを送れる設定と、キーボードでの操作も扱う。",
    category: "update",
    link: "/threejs/applied/orbit-controls",
  },
  {
    id: "2026-12-23-threejs-applied-post-processing",
    date: "2026-12-23",
    title: "ポストプロセスのページに、にじみの途中の絵を見るデモを追加",
    description:
      "夜の灯台を題材に、明るい所の抜き出し・ぼかし・足し合わせを1段ずつ見られる。強さ・広がり・しきい値の役割を、途中の絵と対応させている。",
    category: "update",
    link: "/threejs/applied/post-processing",
  },
  {
    id: "2026-12-23-threejs-ocean-sky-clouds",
    date: "2026-12-23",
    title: "海のシェーダー編の雲を、輪郭のはっきりした積雲に改訂",
    description:
      "雲の並びを地図にしておき、外形までの距離だけ一気に進む描き方に変えた。スライダーを動かしている間は粗い絵で応え、離すと細かくなる仕組みもコードで読める。",
    category: "update",
    link: "/threejs/ocean/sky",
  },
  {
    id: "2026-12-23-threejs-ocean-surface-foam",
    date: "2026-12-23",
    title: "海面の泡を、量と同じ割合の面積だけ塗る方法に改訂",
    description:
      "模様の濃い所から順に塗るので、泡の量と見た目の白さがそろう。風速を上げると、泡が風下へ伸びる筋になる。",
    category: "update",
    link: "/threejs/ocean/surface",
  },
  {
    id: "2026-12-23-threejs-practical-r3f-basics",
    date: "2026-12-23",
    title: "React Three Fiber入門を、航路の浮きに灯をともす場面で改訂",
    description:
      "ボタンでも3Dのクリックでも灯がつく夕暮れの航路で、状態と3Dのつながりを確かめられる。タグと素のThree.jsの対応表と、書き換えて試せる小さな海も載せた。",
    category: "update",
    link: "/threejs/practical/r3f-basics",
  },
  {
    id: "2026-12-23-threejs-practical-portfolio-scene",
    date: "2026-12-23",
    title: "ポートフォリオの3Dシーンを、夕暮れの海に立つ灯台の島に改訂",
    description:
      "空・海・岩・草・水しぶき・明かりが、太陽の高さと風の強さから決まる場面を、部品ごとのファイルに分けて載せた。値の置き場所、描く順番、公開前に整えることも扱う。",
    category: "update",
    link: "/threejs/practical/portfolio-scene",
  },
  {
    id: "2026-12-23-rust-publish",
    date: "2026-12-23",
    title: "Rust入門: 作ったアプリを自分のURLで公開する",
    description:
      "Rustの集計をWebAssemblyにして画面から呼び、GitHub Pagesに置くまでを進める。公開したあとも、明細はブラウザの外へ出ない。最後に値上げを見つける機能を足す。",
    category: "feature",
    link: "/rust/web/publish",
  },
  {
    id: "2026-12-23-rust-recurring",
    date: "2026-12-23",
    title: "Rust入門: 毎月続いている支払いを見つける",
    description:
      "月と店ごとの合計を出し、同じ店・同じ金額が続く支払いを探す。月のマスを押すと、アプリと同じ集計が結果と理由を返す。見落としはテストを書いて直す。",
    category: "feature",
    link: "/rust/summary/recurring",
  },
  {
    id: "2026-12-23-rust-file",
    date: "2026-12-23",
    title: "Rust入門: 自分のカードの明細を読む",
    description:
      "読めない行、カード会社ごとに違う列の名前と順番、Shift_JISの文字コードに対応し、手元の明細のファイルで動かす。困ったときの直し方も載せた。",
    category: "feature",
    link: "/rust/errors/file",
  },
  {
    id: "2026-12-23-rust-ownership",
    date: "2026-12-23",
    title: "Rust入門: 所有権と借用を図で確かめる",
    description:
      "コードを1行ずつ進めながら、値の持ち主が移る様子と、貸し借りが重なる範囲を図で見る。コンパイルエラーの直し方を選ぶと、実際のrustcの結果が出る。",
    category: "feature",
    link: "/rust/ownership/move",
  },
  {
    id: "2026-12-23-rust-manual",
    date: "2026-12-23",
    title: "Rust入門のマニュアルを公開した",
    description:
      "カードの明細から毎月続いている支払いを見つけるアプリを、作りながら学ぶ。最初のページで、完成したアプリを自分の明細でも試せる。",
    category: "release",
    link: "/rust",
  },
  {
    id: "2026-12-23-open-from-top",
    date: "2026-12-23",
    title: "読んだことのあるページへ移っても、一番上から表示するようにした",
    description:
      "前後のページやサイドバーのリンクで移ると、直前に見ていた高さのまま、途中から表示されることがあった。いまは一番上から始まる。ブラウザーの「戻る」では、読んでいた位置に戻る。",
    category: "fix",
    link: "/",
  },
  {
    id: "2026-12-23-threejs-dataviz-overview",
    date: "2026-12-23",
    title: "データ可視化編の題材を、段階を追って組み立てる港の模型に改訂",
    description:
      "計測した水深から作った石こうの模型に、色・影・水・町を順に足して見比べられるようにした。どの段階をどのページで作るかも、一覧で示している。",
    category: "update",
    link: "/threejs/dataviz/overview",
  },
  {
    id: "2026-12-23-threejs-dataviz-grid-terrain",
    date: "2026-12-23",
    title: "格子データの地形に、細かさと三角形の辺を見る操作を追加",
    description:
      "4×4の小さな格子で1マスを2つの三角形で埋める手順を確かめてから、港の地形で細かさと高さの強調を動かせる。細かさごとに見えるものの表と、切り口の作り方も足した。",
    category: "update",
    link: "/threejs/dataviz/grid-terrain",
  },
  {
    id: "2026-12-23-threejs-dataviz-color-mapping",
    date: "2026-12-23",
    title: "水深の色分けを、凡例と同じ色で読める形に改訂",
    description:
      "光を当てても塗った色からずれにくいように、光の強さを決める手順を足した。等深線は、データをならし、1本の線につないで深さの数字を付けるところまで扱う。",
    category: "update",
    link: "/threejs/dataviz/color-mapping",
  },
  {
    id: "2026-12-23-threejs-dataviz-shading",
    date: "2026-12-23",
    title: "陰影と影のページに、環境光とくぼみの暗さを追加",
    description:
      "光を1つずつ足しながら、砂の波・港の壁・底の隅が順に読めるようになる様子を見比べられる。影の縞とずれは、解像度とbiasを動かして確かめられる。",
    category: "update",
    link: "/threejs/dataviz/shading",
  },
  {
    id: "2026-12-23-threejs-dataviz-glsl-basics",
    date: "2026-12-23",
    title: "GLSL入門に、板を波打たせて水に見せるデモを追加",
    description:
      "平らな板の頂点を動かし、空と太陽を映して、海から切り出した水に見せる。海底の色・光・等深線・光る帯を1つのシェーダーで描くデモも、役割ごとに分けて説明している。",
    category: "update",
    link: "/threejs/dataviz/glsl-basics",
  },
  {
    id: "2026-12-23-threejs-dataviz-underwater",
    date: "2026-12-23",
    title: "水面と水中の表現に、海へ潜るデモを追加",
    description:
      "色の失われ方・光の揺らぎ・光の筋を1つずつ切り替えて、水中の見え方を決める光を確かめられる。模型の水は、屈折と、深さに応じて濃くなる色を計算する作りにした。",
    category: "update",
    link: "/threejs/dataviz/underwater",
  },
  {
    id: "2026-12-23-threejs-dataviz-particles",
    date: "2026-12-23",
    title: "粒子と光の筋に、頂点シェーダーで泳がせる魚の群れを追加",
    description:
      "魚の数と速さを変えながら、群れの向きと体のくねりを時刻だけで決める書き方を確かめられる。漂う粒のデモでは、動きをCPUとGPUのどちらで計算するかを切り替えて、処理の時間を比べられる。",
    category: "update",
    link: "/threejs/dataviz/particles",
  },
  {
    id: "2026-12-23-threejs-dataviz-picking",
    date: "2026-12-23",
    title: "クリックで読むページに、断面図とキーボードの操作を追加",
    description:
      "2点の間の断面を3Dと図の両方に出し、必要な水深に足りない区間を斜線と文字で示す。地点は、Shift+矢印キーとEnterでも選べる。",
    category: "update",
    link: "/threejs/dataviz/picking",
  },
  {
    id: "2026-12-23-threejs-dataviz-react",
    date: "2026-12-23",
    title: "ReactとThree.jsの分担を、ページの中で動く港の模型で改訂",
    description:
      "作成・値の受け渡し・破棄のどれが起きたかを、操作のたびに記録で確かめられる。GPUに残る形の数も出るので、片付けの漏れが数字で分かる。",
    category: "update",
    link: "/threejs/dataviz/react",
  },
  {
    id: "2026-12-23-threejs-dataviz-performance",
    date: "2026-12-23",
    title: "測って軽くするページに、描画の工夫ごとの負荷の表を追加",
    description:
      "格子の細かさ・影・水・画素の密度を1つずつ変えて、fpsやドローコールを記録できる。影・環境光・屈折・後処理が、どの仕事をどれだけ増やすかも並べている。",
    category: "update",
    link: "/threejs/dataviz/performance",
  },
  {
    id: "2026-12-23-threejs-dataviz-workflow",
    date: "2026-12-23",
    title: "業務の画面に組み込むページを、3つのデータを重ねるデモで改訂",
    description:
      "漁船・測量船・推定の値を、色と斜線で描き分けた模型で見られる。計測した日数を変えると、使うデータと区画の判定が切り替わる。",
    category: "update",
    link: "/threejs/dataviz/workflow",
  },
  {
    id: "2026-12-23-threejs-practical-r3f-drei",
    date: "2026-12-23",
    title: "dreiの部品を、灯台守の家の模型で試せる形に改訂",
    description:
      "周りの光・接地の影・模型の読み込み・3Dに重ねるHTMLを、1つずつ付け外しして見比べられるようにした。動いているファイルを、そのまま本文に載せている。",
    category: "update",
    link: "/threejs/practical/r3f-drei",
  },
  {
    id: "2026-12-23-threejs-basics-animation",
    date: "2026-12-23",
    title: "アニメーションのページを、回る灯台の灯と小さな海で改訂",
    description:
      "1秒に描く枚数を変えても同じ速さで動く書き方を、灯台の灯を回して確かめられる。書き換えて試せる短いコードと、水面を波打たせる例を足した。",
    category: "update",
    link: "/threejs/basics/animation",
  },
  {
    id: "2026-12-23-threejs-ocean-surface-reflection",
    date: "2026-12-23",
    title: "海面に映る空のぼかし方を改善",
    description:
      "手前の海に散っていた細かい点を抑え、映り込みがなめらかにつながるようにした。空の画像の作りに合わせてぼかす量を決める考え方も、本文に足している。",
    category: "update",
    link: "/threejs/ocean/surface",
  },
  {
    id: "2026-12-23-threejs-game-hud-gameloop",
    date: "2026-12-23",
    title: "島を一周する飛行ゲームを遊べる形に改訂",
    description:
      "輪をくぐって島の周りを飛ぶゲームを、キー・マウス・指のどれでも始めて操縦できるようにした。状態の持ち方、輪を抜けたかの判定、計器の描き方、読み上げへの伝え方を、動いているコードから抜き出して説明している。",
    category: "update",
    link: "/threejs/game-dev/hud-gameloop",
  },
  {
    id: "2026-12-23-threejs-game-terrain",
    date: "2026-12-23",
    title: "島の地形を、溝・植生・影まで作るように改訂",
    description:
      "ノイズで作った山に、斜面に沿った溝を刻み、岩・草・森・砂に塗り分け、山の影とかすみを重ねるまでを4段階で見られる。山の高さと溝の深さはスライダーで変えられる。",
    category: "update",
    link: "/threejs/game-dev/terrain",
  },
  {
    id: "2026-12-23-threejs-game-aircraft",
    date: "2026-12-23",
    title: "飛行機の模型を、断面と翼型から作るように改訂",
    description:
      "胴体は断面を並べ、翼は実在する翼型の式から作る。箱と円柱の機体・形だけの機体・塗装まで済ませた機体を切り替えて、作り込みの効果を比べられる。",
    category: "update",
    link: "/threejs/game-dev/aircraft",
  },
  {
    id: "2026-12-23-threejs-game-physics",
    date: "2026-12-23",
    title: "飛行の物理を、4つの力の矢印で確かめる形に改訂",
    description:
      "推力・抗力・揚力・重力の矢印を機体に重ね、出力・揚力係数・重力を変えたときの動きを真横から見られる。旋回・失速・計算の刻みによる違いも、計算した値で説明している。",
    category: "update",
    link: "/threejs/game-dev/physics",
  },
  {
    id: "2026-12-23-threejs-game-camera",
    date: "2026-12-23",
    title: "追うカメラ・操縦席・見送るカメラの改訂",
    description:
      "同じ飛行を3つの視点で見比べられる。向きを遅らせる作り方、1秒に描く回数が違っても同じ速さで近づける式、動きを減らす設定への対応を扱う。",
    category: "update",
    link: "/threejs/game-dev/camera",
  },
  {
    id: "2026-12-23-threejs-game-overview",
    date: "2026-12-23",
    title: "飛行ゲームの設計を、部品と順番から見る形に改訂",
    description:
      "自動操縦で島を一周するデモを見ながら、ゲームを部品に分ける考え方と、1フレームの中の処理の順番を学べる。太陽の高さ・雲・もやも変えられる。",
    category: "update",
    link: "/threejs/game-dev/overview",
  },
  {
    id: "2026-12-23-threejs-ocean-sky",
    date: "2026-12-23",
    title: "空と雲を計算で描く",
    description:
      "空気とちりで光が散る量を計算し、昼の青空から夕焼けまでを1つの式で描くページを、海のシェーダー編に追加した。雲は立体の濃さから光の届き方を求め、太陽の高さ・もやの濃さ・雲の量をスライダーで変えられる。",
    category: "feature",
    link: "/threejs/ocean/sky",
  },
  {
    id: "2026-12-23-threejs-ocean-fft",
    date: "2026-12-23",
    title: "風から波を作る（FFT）",
    description:
      "風速と吹き渡る距離から数万本の波の強さを決め、逆FFTでまとめて足すページを、海のシェーダー編に追加した。波の強さ・高さ・泡の途中の画像を、海と並べて見られる。",
    category: "feature",
    link: "/threejs/ocean/fft",
  },
  {
    id: "2026-12-23-threejs-ocean-surface",
    date: "2026-12-23",
    title: "海面の光",
    description:
      "空の映り込み・太陽の反射・波を透ける光・泡を1つずつ切り替えるページを、海のシェーダー編に追加した。画素より細かい波を、ばらつきとして残す方法も確かめられる。",
    category: "feature",
    link: "/threejs/ocean/surface",
  },
  {
    id: "2026-12-23-threejs-ocean-hdr",
    date: "2026-12-23",
    title: "HDRと後処理",
    description:
      "画面の範囲を超える明るさのまま描き、にじみ・自動露出・トーンマッピングで画面の色に直すページを、海のシェーダー編に追加した。処理を1つずつ外して、役割を見比べられる。",
    category: "feature",
    link: "/threejs/ocean/hdr",
  },
  {
    id: "2026-12-23-threejs-ocean-voyage",
    date: "2026-12-23",
    title: "船を浮かべて仕上げる",
    description:
      "GPUで作った波の高さを受け取って船を揺らし、水面に船を映し、航跡の泡を残すページを、海のシェーダー編に追加した。昼・朝・夕方・荒れた海を切り替えられる。",
    category: "feature",
    link: "/threejs/ocean/voyage",
  },
  {
    id: "2026-12-23-threejs-ocean-gerstner-slab",
    date: "2026-12-23",
    title: "Gerstner波のデモを、断面の見える海に変えた",
    description:
      "波の形が横からも読み取れるように、海を四角く切り出した。重ねる波を増やし、動きを止めるボタンと全画面のボタンも付けた。",
    category: "update",
    link: "/threejs/ocean/gerstner",
  },
  {
    id: "2026-12-23-threejs-ocean-normals-slab",
    date: "2026-12-23",
    title: "波の法線のデモを、断面の見える海に変えた",
    description:
      "Gerstner波のページと同じ切り出した海にそろえ、法線の求め方を切り替えたときの陰影の違いを見やすくした。動きを止めて見比べられる。",
    category: "update",
    link: "/threejs/ocean/normals",
  },
  {
    id: "2026-12-23-threejs-ocean-color-horizon",
    date: "2026-12-23",
    title: "海の色のデモを、水平線まで続く海に変えた",
    description:
      "海の広さを、80m四方の板から水平線まで広げ、重ねる波も4本から16本に増やした。「止める」を押した状態で設定を行き来すると、同じ瞬間の波で見比べられる。",
    category: "update",
    link: "/threejs/ocean/color",
  },
  {
    id: "2026-12-23-threejs-ocean-finish-lod",
    date: "2026-12-23",
    title: "細部と仕上げのデモで、手前ほど細かく分割するようにした",
    description:
      "板の頂点を手前に集めて、同じ三角形の数で近くの波を細かく描く。動きを止める手段についての説明と、次のページへのつながりも足した。",
    category: "update",
    link: "/threejs/ocean/finish",
  },
  {
    id: "2026-12-22-os-command-comment",
    date: "2026-12-22",
    title: "OSコマンドインジェクションのコード例の説明を、実際の検証に合わせた",
    description:
      "「シェルを通さない呼び方」の例のコメントが、確かめている範囲より広い説明になっていた。文字種と先頭のハイフンを確かめるコードだと分かる書き方にした。",
    category: "fix",
    link: "/security/injection/os-command",
  },
  {
    id: "2026-12-22-security-visual-guide",
    date: "2026-12-22",
    title: "Webセキュリティ入門に攻撃の流れの図と演習の手順を追加した",
    description:
      "各演習ページで、攻撃が通るときと直したあとの流れを図で比べられ、演習の先頭にはインストール不要の手順を示した。コードには「読むための例」「自分のプロジェクトで使う例」の印を付け、出典が多いページでは一覧を閉じて表示する。",
    category: "update",
    link: "/security/injection/sql-injection",
  },
  {
    id: "2026-12-22-calm-update-screen",
    date: "2026-12-22",
    title: "サイトの更新を読み込む途中に、エラー画面が一瞬出ないようにした",
    description:
      "古いページから最新のページへ自動で切り替わるとき、赤いアイコンのエラー画面が一瞬見えていた。いまは読み込み中であることだけを表示する。",
    category: "fix",
    link: "/",
  },
  {
    id: "2026-12-22-blank-after-deploy",
    date: "2026-12-22",
    title: "サイトの更新後に開くと、画面が真っ黒になる問題を直した",
    description:
      "以前に開いたことのあるブラウザーが古いページを表示しようとして、必要なファイルを読み込めずに止まっていた。いまは常に最新のページを読み込み、オフラインのときだけ保存済みのページを使う。",
    category: "fix",
    link: "/",
  },
  {
    id: "2026-12-19-storage-quota-safe",
    date: "2026-12-19",
    title: "保存の容量がいっぱいのときも、ページが表示されるようにした",
    description:
      "ブラウザーの保存領域が書き込めない状態だと、テーマやレイアウトを保存しようとしてページが表示されなかった。いまは表示され、ステップの完了やブックマークはタブを開いている間だけ覚える。",
    category: "fix",
    link: "/policy/privacy",
  },
  {
    id: "2026-12-19-preview-storage-fallback",
    date: "2026-12-19",
    title: "サイトのデータを遮断したブラウザーでも、localStorageを使う教材のデモが動くようにした",
    description:
      "カスタムHooksやダークモードの実装など、localStorageに保存するデモがプレビューの中でエラーになっていた。いまはタブを開いている間だけ値を覚えて動く。",
    category: "fix",
    link: "/react/hooks-deep/custom-hooks",
  },
  {
    id: "2026-12-19-security-manual",
    date: "2026-12-19",
    title: "Webセキュリティ入門のマニュアルを追加した",
    description:
      "SQLインジェクション、XSS、IDOR、CSRF、SSRF、JWTなどの模擬演習で、入力がサーバーの中でどう解釈されるかを観察し、コードを直してテストで確かめられる。概論、法律と倫理、サプライチェーン、AIとプロンプトインジェクションも扱う。",
    category: "feature",
    link: "/security",
  },
  {
    id: "2026-12-19-blocked-storage-startup",
    date: "2026-12-19",
    title: "サイトのデータを遮断したブラウザーでも、ページが表示されるようにした",
    description:
      "ブラウザーの設定でサイトのデータの保存を止めていると、どのページも真っ白になっていた。いまは表示され、学習記録はタブを開いている間だけ覚える（閉じると消える）。",
    category: "fix",
    link: "/policy/privacy",
  },
  {
    id: "2026-12-19-jev-deploy",
    date: "2026-12-19",
    title: "公開と修了チェックのページを追加",
    description:
      "Jevセクションの最後に、jev-appsをVercelへ上げて本番のキーを渡す手順、公開したAPIの守り方、予算上限、修了チェック、次に学ぶことをまとめた。",
    category: "feature",
    link: "/ai-ml/jev/jev-deploy",
  },
  {
    id: "2026-12-19-jev-triage-app-ui",
    date: "2026-12-19",
    title: "問い合わせの選別に、画面・一覧・規則のテストを追加",
    description:
      "STEP 18で振り分けの規則をAPIにつなぎ、app/triage/page.tsxと5本へのリンク一覧、vitestで規則を確かめる例を足した。503のときにログから原因をたどる方法も載せた。",
    category: "update",
    link: "/ai-ml/jev/jev-triage-app",
  },
  {
    id: "2026-12-19-jev-chart-picker-full",
    date: "2026-12-19",
    title: "図の自動選択のコードを、貼れば動く全文にした",
    description:
      "lib/chart.tsとapp/api/chart/route.tsを1ファイルずつの全文にし、データを送って描画の計画を見る画面app/chart/page.tsxを足した。",
    category: "update",
    link: "/ai-ml/jev/jev-chart-picker-app",
  },
  {
    id: "2026-12-19-jev-dashboard-full",
    date: "2026-12-19",
    title: "画面の自動強調に、Route Handlerの全文と画面を追加",
    description:
      "20個の指標を1リクエストで採点するapp/api/dashboard/route.tsと、型と並べ方をまとめたlib/dashboard.ts、帯ごとにカードを並べる画面を全文で載せた。curlでの確認も足した。",
    category: "update",
    link: "/ai-ml/jev/jev-dashboard-app",
  },
  {
    id: "2026-12-19-jev-design-search-full",
    date: "2026-12-19",
    title: "デザイン案の探索で、Jevを実際に呼ぶコードを追加",
    description:
      "案ごとに観点を採点するapp/api/design/route.tsと、型をそろえたlib/design.ts、案をボタンの見た目のまま並べる画面を足した。決められないときの返し方も同じ形にした。",
    category: "update",
    link: "/ai-ml/jev/jev-design-search-app",
  },
  {
    id: "2026-12-19-jev-flight-full",
    date: "2026-12-19",
    title: "フライトの自動操縦を、手元で動かせる形にした",
    description:
      "判断を返すapp/api/flight/route.ts、機体と回避の規則をまとめたlib/flight.ts、判断の周期と描画の周期を分けた2Dの画面を全文で載せた。",
    category: "update",
    link: "/ai-ml/jev/jev-flight-app",
  },
  {
    id: "2026-12-19-jev-setup-node22",
    date: "2026-12-19",
    title: "Jevの開発環境を、SDK 0.7.0とNode.js 22に合わせた",
    description:
      "@typesafe-ai/sdk 0.7.0はNode.js 22以上、typesafe-sdk 0.7.6はPython 3.11以上が前提になった。作業フォルダの作り方と、.envをtsx・Pythonに読ませる方法も足した。",
    category: "update",
    link: "/ai-ml/jev/jev-setup",
  },
  {
    id: "2026-12-19-jev-app-ideas-five",
    date: "2026-12-19",
    title: "講座で作る5本の紹介を、実際のサンプルアプリに合わせた",
    description:
      "STEP 17の「講座で作る5本」とリンク先を、問い合わせの選別・図の自動選択・画面の自動強調・デザイン案の探索・フライトの自動操縦にそろえた。",
    category: "fix",
    link: "/ai-ml/jev/jev-app-ideas",
  },
  {
    id: "2026-12-19-jev-overview-roadmap",
    date: "2026-12-19",
    title: "Jevセクションの進み方を、いまの14ページに合わせた",
    description:
      "STEP 13のアカウント登録からSTEP 25の公開までを道しるべに載せ、前提になるNext.jsのRoute Handlerのページへのリンクを足した。",
    category: "fix",
    link: "/ai-ml/jev/jev-overview",
  },
  {
    id: "2026-12-19-threejs-ocean-sky-follows-camera",
    date: "2026-12-19",
    title: "海の色・空・泡のデモで、背景の太陽と海面に映る太陽の位置をそろえた",
    description:
      "空の球の中心を原点に置いたままだったため、カメラを動かすと背景の太陽と映り込みの太陽がずれていた。球をカメラに付いていかせ、太陽が画面に収まるよう視点を少し上げた。",
    category: "fix",
    link: "/threejs/ocean/color",
  },
  {
    id: "2026-12-19-threejs-ocean-finish-sky",
    date: "2026-12-19",
    title: "細部と仕上げのデモで、背景の太陽と海面に映る太陽の位置をそろえた",
    description:
      "海の色・空・泡と同じ直し。空の球をカメラに付いていかせ、太陽が画面に収まるよう視点を少し上げた。",
    category: "fix",
    link: "/threejs/ocean/finish",
  },
  {
    id: "2026-12-11-claude-code-permission-plan",
    date: "2026-12-11",
    title: "パーミッションモードとプランモードの説明を、現行の公式ドキュメントに合わせた",
    description:
      "defaultとbypassPermissionsで確認なしに動く範囲、プランモードで止められる編集の範囲、クリティカルパスへの削除の扱いを直した。プランモード中でも、シェルコマンドはファイルを変えることがある。",
    category: "fix",
    link: "/claude-code/claude-core/permission-modes",
  },
  {
    id: "2026-12-11-claude-code-computer-use",
    date: "2026-12-11",
    title: "computer useの利用条件を直した",
    description:
      "ブラウザ検証のページで、research previewの表記を外し、Team / Enterpriseでも公開ベータで使えることを書いた。有効化の範囲と、必要なmacOSのバージョンも現行に合わせた。",
    category: "fix",
    link: "/claude-code/best-practices/browser-verification",
  },
  {
    id: "2026-12-11-claude-code-ide-shortcuts",
    date: "2026-12-11",
    title: "VS Code拡張のショートカットと、Shift+Enterの対応状況を直した",
    description:
      "IDE連携のページで、Focus InputとOpen in New TabのWindowsとLinuxの割り当てを直した。Shift+Enterが設定なしで動くターミナルの一覧も、現行の表に合わせた。",
    category: "fix",
    link: "/claude-code/ide-agent-teams/ide-integration",
  },
  {
    id: "2026-12-11-claude-code-fable-skills-sessions",
    date: "2026-12-11",
    title: "Fable 5.2、スキルのmodelとeffort、セッションの同時再開の説明を直した",
    description:
      "fableエイリアスの解決先をFable 5.2にし、スキルのmodelとeffortが効く範囲、同じセッションを同時に再開したときの挙動を現行の説明に合わせた。公式ドキュメントから消えた循環リンクの記述を外し、LMOpsのモデル比較の表にFableの行を足した。",
    category: "fix",
    link: "/claude-code/claude-core/extended-thinking",
  },
  {
    id: "2026-12-11-storybook-11-test-runner",
    date: "2026-12-11",
    title: "Storybook 11でtest-runnerが使えない件と、styled-components v7の変更を追記した",
    description:
      "Storybookのページに、test-runnerがStorybook 11に対応せず、Vitest addonへの移行が案内されていることを追記した。styled-componentsのページには、v7（2026年12月時点でアルファ）でレジストリ経由に変わることを追記した。",
    category: "fix",
    link: "/react/storybook/structure",
  },
  {
    id: "2026-12-11-content-export-llms-skills",
    date: "2026-12-11",
    title: "各ページの本文をMarkdownで配る（llms.txtとAgent Skills）",
    description:
      "ページのURLの末尾に.mdを付けると、本文をMarkdownで取得できる。目次は/llms.txt、分野ごとの全文は/llms-full/<分野>.mdにある。コードブロック、理解度チェックの正解と解説、演習の解答例を含む。ReactとUXデザインだけのように、選んだ分野のAgent Skillを作るスクリプトも足した（READMEの「AIエージェントへの配布」）。",
    category: "feature",
  },
  {
    id: "2026-12-11-monthly-api-credits",
    date: "2026-12-11",
    title: "Max・Ultra・Teamプランの月次APIクレジットの説明を足した",
    description:
      "Cursor + Cline導入のページに、Consoleの組織をプランに連携すると毎月のAPIクレジットをClaude APIの利用に使えることを足した。対象のプランと、使い切ったときの扱いも書いた。",
    category: "update",
    link: "/git/ai-agent/cursor-cline",
  },
  {
    id: "2026-12-11-actions-versions",
    date: "2026-12-11",
    title: "GitHub Actionsのコード例のバージョンをそろえた",
    description:
      "ページによってv4とv7が混ざっていたactions/checkoutとactions/setup-nodeをv7に、pnpm/action-setupをv6にそろえた。2026年12月時点で最新のメジャーバージョン。",
    category: "update",
    link: "/git/github-actions/intro",
  },
  {
    id: "2026-12-10-threejs-ocean-gerstner",
    date: "2026-12-10",
    title: "Gerstner波で海面を作る",
    description:
      "Three.jsマニュアルに「海のシェーダー編」を追加した。頂点を横にも動かして峰の尖った波を作り、向きと波長の違う波を重ねて外洋の海面にする。",
    category: "feature",
    link: "/threejs/ocean/gerstner",
  },
  {
    id: "2026-12-10-threejs-ocean-normals",
    date: "2026-12-10",
    title: "波の法線と光",
    description:
      "頂点を動かした後の法線を、画素の差分・式の微分・有限差分の3つの方法で求め、陰影の違いを切り替えて見比べる。",
    category: "feature",
    link: "/threejs/ocean/normals",
  },
  {
    id: "2026-12-10-threejs-ocean-color",
    date: "2026-12-10",
    title: "海の色・空・泡",
    description:
      "空をシェーダーで描いて海面に映し、波の峰に泡を足す。ShaderMaterialの出力にトーンマッピングと色空間の変換をかける方法も扱う。",
    category: "feature",
    link: "/threejs/ocean/color",
  },
  {
    id: "2026-12-10-threejs-ocean-finish",
    date: "2026-12-10",
    title: "細部と仕上げ",
    description:
      "GLSLで書いたノイズでさざ波を足し、分割数と解像度の負荷を数値で確かめる。動きを減らす設定への対応と、FFTの海やaddonsへの進み方もまとめた。",
    category: "feature",
    link: "/threejs/ocean/finish",
  },
  {
    id: "2026-12-10-threejs-animation-timer-note",
    date: "2026-12-10",
    title: "アニメーション: Timerがプレビューで使えないことを注記",
    description:
      "このサイトのプレビュー（Three.js 0.160.1）にはTimerが入っていないので、プレビューではClockを使うことを書き足した。",
    category: "fix",
    link: "/threejs/basics/animation",
  },
  {
    id: "2026-12-10-claude-code-github-actions-pull-request",
    date: "2026-12-10",
    title: "Claude CodeのGitHub Actions連携の例をpull_requestに直した",
    description:
      "GitHubが2026年12月2日から公開リポジトリのpull_request_targetを既定で止めたので、自動レビューの例と課題の答えをpull_requestに変え、フォークからのPRの扱いを注意書きに書いた。",
    category: "fix",
    link: "/claude-code/ci-cd/github-actions",
  },
  {
    id: "2026-12-10-git-labeler-pull-request",
    date: "2026-12-10",
    title: "ラベルの自動化の例をpull_requestに直した",
    description:
      "labelerの例がpull_request_targetを前提にしていて、公開リポジトリではそのままでは動かないので、pull_requestの例に変え、許可のポリシーが要ることを注意書きとクイズに反映した。自動テスト・リファレンス・Secretsと権限のページにも同じ注記を足した。",
    category: "fix",
    link: "/git/flow-automation/labels",
  },
  {
    id: "2026-12-10-manual-home-shortcut-hints",
    date: "2026-12-10",
    title: "マニュアルのトップのショートカット案内を実際のキーに直した",
    description:
      "API設計・AI/ML・開発フロー・インフラ・Go・Vue/Nuxtのトップにあるキーボードショートカットの案内が、実際には動かないキーを示していたので、ページ送り・ページ検索・テーマ切り替えの実際のキーに直した。",
    category: "fix",
    link: "/go",
  },
  {
    id: "2026-12-08-laravel-rust-customers",
    date: "2026-12-08",
    title: "Laravel Rust入門：顧客管理のCRUD",
    description:
      "顧客の一覧・絞り込み・ページ送り・登録・編集・削除を、マイグレーションからテストまで通して作るページを追加しました。",
    category: "feature",
    link: "/laravel-rust/build/customers",
  },
  {
    id: "2026-12-08-laravel-rust-hello-world",
    date: "2026-12-08",
    title: "Laravel Rust入門：Hello World",
    description:
      "Laravel CLIでアプリを作り、データベースをSQLiteに切り替えて起動するまでの手順を、つまずいた点とともに追加しました。",
    category: "feature",
    link: "/laravel-rust/build/hello-world",
  },
  {
    id: "2026-12-08-laravel-rust-manual",
    date: "2026-12-08",
    title: "Laravel Rust入門マニュアルを追加",
    description:
      "ベータのLaravel Rustで、業務アプリを1本、Hello Worldから本番まで作るマニュアルを始めました。",
    category: "feature",
    link: "/laravel-rust",
  },
  {
    id: "2026-12-02-threejs-dataviz-overview",
    date: "2026-12-02",
    title: "計測データを3Dで読む",
    description:
      "Three.jsマニュアルに「データ可視化編」を追加した。架空の港の海底地形を題材に、格子データを3Dにする所から性能の測り方まで、素のThree.jsで順に組み立てる。",
    category: "feature",
    link: "/threejs/dataviz/overview",
  },
  {
    id: "2026-12-02-threejs-dataviz-grid-terrain",
    date: "2026-12-02",
    title: "格子データから地形を作る",
    description:
      "BufferGeometryの頂点と三角形、法線、高さの強調、値のない目の扱いを、4×4の格子と港の地形で試せる。",
    category: "feature",
    link: "/threejs/dataviz/grid-terrain",
  },
  {
    id: "2026-12-02-threejs-dataviz-color-mapping",
    date: "2026-12-02",
    title: "値を色で表す",
    description:
      "頂点色・色の補間・色空間による明るさのずれ・凡例・等深線（マーチングスクエア）を扱う。",
    category: "feature",
    link: "/threejs/dataviz/color-mapping",
  },
  {
    id: "2026-12-02-threejs-dataviz-shading",
    date: "2026-12-02",
    title: "陰影と影で起伏を読ませる",
    description:
      "法線と光の向きで決まる陰影と、シャドウマップの解像度・biasによる見え方の違いを、スライダーで比べられる。",
    category: "feature",
    link: "/threejs/dataviz/shading",
  },
  {
    id: "2026-12-02-threejs-dataviz-glsl-basics",
    date: "2026-12-02",
    title: "GLSL入門",
    description:
      "ShaderMaterialで地形を塗り、attribute・uniform・varyingの違いと、頂点シェーダーで形を動かす方法を扱う。",
    category: "feature",
    link: "/threejs/dataviz/glsl-basics",
  },
  {
    id: "2026-12-02-threejs-dataviz-underwater",
    date: "2026-12-02",
    title: "水面と水中の表現",
    description:
      "波とフレネルの水面、onBeforeCompileで標準マテリアルに足す光の揺らぎと深さの減光、水中の霧を1つずつ切り替えて比べられる。",
    category: "feature",
    link: "/threejs/dataviz/underwater",
  },
  {
    id: "2026-12-02-threejs-dataviz-particles",
    date: "2026-12-02",
    title: "粒子と光の筋",
    description:
      "Pointsの粒と加算合成の光の筋を扱い、粒の動きをCPUとGPUで計算したときの処理時間を比べられる。",
    category: "feature",
    link: "/threejs/dataviz/particles",
  },
  {
    id: "2026-12-02-threejs-dataviz-picking",
    date: "2026-12-02",
    title: "クリックで読む・断面",
    description:
      "Raycasterで画面の点を格子の目に直し、水深の読み取りと断面図を作る。",
    category: "feature",
    link: "/threejs/dataviz/picking",
  },
  {
    id: "2026-12-02-threejs-dataviz-react",
    date: "2026-12-02",
    title: "ReactとThree.jsの分担",
    description:
      "3Dの側をクラスにまとめ、作成・値の受け渡し・破棄だけをReactから呼ぶhookを、ページの中で動かして確かめられる。",
    category: "feature",
    link: "/threejs/dataviz/react",
  },
  {
    id: "2026-12-02-threejs-dataviz-performance",
    date: "2026-12-02",
    title: "測って軽くする",
    description:
      "格子の細かさと影を変えてfps・ドローコール・三角形を測り、結果をMarkdownの表としてコピーできる。",
    category: "feature",
    link: "/threejs/dataviz/performance",
  },
  {
    id: "2026-12-02-threejs-dataviz-workflow",
    date: "2026-12-02",
    title: "業務の画面に組み込む",
    description:
      "新しさと正確さの違うデータの重ね合わせ、区画の判定、モックAPIの422と409の扱いを扱う。",
    category: "feature",
    link: "/threejs/dataviz/workflow",
  },
  {
    id: "2026-11-21-chat-quota-per-ip",
    date: "2026-11-21",
    title: "AIチャットとJevの利用枠を、IPアドレスごとに数えるようにした",
    description:
      "ブラウザを変えても枠が増えないように、匿名の上限をIPアドレスごとに数える。回線を共有していてほかの人が枠を使い切った場合も、ブラウザごとに一定の回数までは使える。利用ポリシーのページに数え方を追記した。",
    category: "update",
    link: "/policy/chat-quota",
  },
  {
    id: "2026-11-21-tailwind-intro-reference-link",
    date: "2026-11-21",
    title: "Tailwind入門の参考リンクの重複を直した",
    description:
      "公式ドキュメントへのリンクが導入手順のページを指していたので、ユーティリティクラスの使い方を説明するページに直した。",
    category: "fix",
    link: "/react/tailwind/intro",
  },
  {
    id: "2026-11-21-security-permissions-priority-desc",
    date: "2026-11-21",
    title: "設定ファイルの優先順位の説明が表示されていなかったのを直した",
    description:
      "セキュリティと権限設定のページで、優先順位の各段（マネージドポリシー、--settings、プロジェクト、ユーザー）に用意していた説明文が画面に出ていなかった。説明を表示し、順位の並びを番号付きのリストにした。",
    category: "fix",
    link: "/claude-code/claude-core/security-permissions",
  },
  {
    id: "2026-11-21-p5js-manual",
    date: "2026-11-21",
    title: "p5.js / ジェネラティブアート入門のマニュアルを追加した",
    description:
      "ページの中で動くスケッチを編集しながら、図形と色からフラクタル・カメラと音・3D・ゲーム・物理シミュレーションまで進め、作品を公開するところまで扱う。スケッチは一時停止とPNG保存ができ、書き換えた内容はこの端末に下書きとして残る。",
    category: "feature",
    link: "/p5js",
  },
  {
    id: "2026-11-21-p5js-basics-first-sketch",
    date: "2026-11-21",
    title: "はじめてのスケッチのページを追加した",
    description:
      "setup()とdraw()の役割、左上が原点の座標、塗り直さずに軌跡を残す描き方を、マウスで描ける筆を作りながら確かめられる。",
    category: "feature",
    link: "/p5js/basics/first-sketch",
  },
  {
    id: "2026-11-21-p5js-basics-shapes-color",
    date: "2026-11-21",
    title: "p5.js「図形と色」のページを追加した",
    description:
      "基本図形、HSBでの色指定、透明度、blendModeによる光とインクの重なりを、色相環の光のスケッチを書き換えながら確かめられる。",
    category: "feature",
    link: "/p5js/basics/shapes-color",
  },
  {
    id: "2026-11-21-p5js-basics-motion-interaction",
    date: "2026-11-21",
    title: "p5.js「動きとインタラクション」のページを追加した",
    description:
      "変数と速度による動き、壁での跳ね返り、残像、マウスとキーボードへの反応を、跳ね回る光のスケッチで試せる。",
    category: "feature",
    link: "/p5js/basics/motion-interaction",
  },
  {
    id: "2026-11-21-p5js-basics-loops-patterns",
    date: "2026-11-21",
    title: "p5.js「繰り返しとパターン」のページを追加した",
    description:
      "for文と二重ループから、10 PRINTの迷路とTruchetタイルのポスターまでを作れる。クリックで模様を作り直してPNGで保存できる。",
    category: "feature",
    link: "/p5js/basics/loops-patterns",
  },
  {
    id: "2026-11-21-p5js-basics-transform",
    date: "2026-11-21",
    title: "p5.js「座標変換」のページを追加した",
    description:
      "translate・rotate・scaleとpush・popを使い、マウスで描いた線が回転対称に複製される万華鏡と、入れ子の回転による曲線を作れる。",
    category: "feature",
    link: "/p5js/basics/transform",
  },
  {
    id: "2026-11-21-p5js-math-functions-easing",
    date: "2026-11-21",
    title: "p5.js「関数とイージング」のページを追加した",
    description:
      "一次関数と二次関数のグラフ、放物線、map()・lerp()・constrain()、イージングの式を、放物線の噴水のスケッチを書き換えながら確かめられる。",
    category: "feature",
    link: "/p5js/math/functions-easing",
  },
  {
    id: "2026-11-21-p5js-math-trigonometry",
    date: "2026-11-21",
    title: "p5.js「三角関数と波」のページを追加した",
    description:
      "単位円とsin・cosの関係、円運動、波の合成、バラ曲線、リサージュ図形、atan2()を、動く図と波の干渉模様で確かめられる。",
    category: "feature",
    link: "/p5js/math/trigonometry",
  },
  {
    id: "2026-11-21-p5js-math-vectors-forces",
    date: "2026-11-21",
    title: "p5.js「ベクトルと力」のページを追加した",
    description:
      "p5.Vectorで位置・速度・加速度を持ち、重力・風・摩擦・引力を足し算で重ねる書き方を、引力源をめぐる粒子のスケッチで試せる。",
    category: "feature",
    link: "/p5js/math/vectors-forces",
  },
  {
    id: "2026-11-21-p5js-random-randomness",
    date: "2026-11-21",
    title: "p5.js「乱数と確率」のページを追加した",
    description:
      "random()の使い分け、randomSeed()による再現、一様分布と正規分布、確率と重みつきの選択を、seedで絵が変わる生成ポスターで確かめられる。",
    category: "feature",
    link: "/p5js/random/randomness",
  },
  {
    id: "2026-11-21-p5js-random-noise",
    date: "2026-11-21",
    title: "p5.js「ノイズ」のページを追加した",
    description:
      "random()とnoise()の違い、縮尺、2次元と時間、noiseDetail()、フローフィールドを、流れに沿って線が積もる絵と山並みのスケッチで試せる。",
    category: "feature",
    link: "/p5js/random/noise",
  },
  {
    id: "2026-11-21-p5js-random-particles",
    date: "2026-11-21",
    title: "p5.js「パーティクルと群れ」のページを追加した",
    description:
      "classで粒子を定義し、寿命と削除、エミッタ、Boidsの3つの規則までを、マウスに集まって散る群れと花火のスケッチで試せる。",
    category: "feature",
    link: "/p5js/random/particles",
  },
  {
    id: "2026-11-21-p5js-media-image-pixels",
    date: "2026-11-21",
    title: "p5.js「画像とピクセル」のページを追加した",
    description:
      "画像から色を拾って点描・ハーフトーン・モザイク・ピクセルソートに描き直す方法を、手元の写真に差し替えながら試せる。2.x系でのloadImageの待ち方とpixelDensity(1)が要る理由も確認できる。",
    category: "feature",
    link: "/p5js/media/image-pixels",
  },
  {
    id: "2026-11-21-p5js-media-typography",
    date: "2026-11-21",
    title: "p5.js「文字とタイポグラフィ」のページを追加した",
    description:
      "文字を1文字ずつ波打たせる・円周に沿わせる・画素として並べる方法と、打ち込んだ文字の形に粒が集まる作品の作り方が分かる。日本語の文字をそのまま打ち替えて試せる。",
    category: "feature",
    link: "/p5js/media/typography",
  },
  {
    id: "2026-11-21-p5js-media-camera",
    date: "2026-11-21",
    title: "p5.js「カメラ」のページを追加した",
    description:
      "カメラの映像を点や文字に置き換え、動いた所から粒を出し、スリットスキャンで時間を1枚に並べる。カメラを許可しなくても、コードで描いた代わりの絵で全部の技法を試せる。",
    category: "feature",
    link: "/p5js/media/camera",
  },
  {
    id: "2026-11-21-p5js-media-sound",
    date: "2026-11-21",
    title: "p5.js「音」のページを追加した",
    description:
      "Web Audio APIで音を出し、音階・鍵盤・シーケンサーを作り、波形とスペクトルを絵にする。マイクの音で脈打つビジュアライザまで、追加のライブラリなしで動かせる。",
    category: "feature",
    link: "/p5js/media/sound",
  },
  {
    id: "2026-11-21-p5js-systems-fractals",
    date: "2026-11-21",
    title: "p5.js「フラクタル」のページを追加した",
    description:
      "再帰で描く木、コッホ雪片、シェルピンスキーのギャスケット、バーンズリーのシダ、マンデルブロ集合を、風に揺れながら育つ木のスケッチを書き換えながら作れる。",
    category: "feature",
    link: "/p5js/systems/fractals",
  },
  {
    id: "2026-11-21-p5js-systems-lsystem-automata",
    date: "2026-11-21",
    title: "p5.js「L-systemとセルオートマトン」のページを追加した",
    description:
      "文字列の書き換え規則から育つ植物と、ルール30・90・110、マウスで種をまけるライフゲームを試せる。規則を1文字変えると別の絵になることを確かめられる。",
    category: "feature",
    link: "/p5js/systems/lsystem-automata",
  },
  {
    id: "2026-11-21-p5js-systems-composition",
    date: "2026-11-21",
    title: "p5.js「美しく仕上げる」のページを追加した",
    description:
      "配色・余白・質感・密度・止めどころを、手を入れる前と後の絵を並べて見比べられる。円充填のポスターをseedごとに出し分けてシリーズにできる。",
    category: "feature",
    link: "/p5js/systems/composition",
  },
  {
    id: "2026-11-21-p5js-three-d-webgl-basics",
    date: "2026-11-21",
    title: "p5.js「WEBGLの基礎」のページを追加した",
    description:
      "立体・ライト・マテリアル・カメラを扱い、波打つ立方体の群れをドラッグで回して確かめられる。",
    category: "feature",
    link: "/p5js/three-d/webgl-basics",
  },
  {
    id: "2026-11-21-p5js-three-d-shaders",
    date: "2026-11-21",
    title: "p5.js「形を作る・シェーダー」のページを追加した",
    description:
      "頂点から作る流れるnoiseの地形と、p5.strandsによるシェーダー、GLSLで書く画面全体のフィルタを、2.4.0で動作を確かめたスケッチで試せる。",
    category: "feature",
    link: "/p5js/three-d/shaders",
  },
  {
    id: "2026-11-21-p5js-game-game-loop",
    date: "2026-11-21",
    title: "p5.jsマニュアルに「ゲームの骨格」を追加した",
    description:
      "落ちてくる光を受けるゲームを、自分を動かす・物を出す・当たり判定・スコアと終了の4段階で組み立てる。deltaTimeで端末の速さに左右されない動きにする方法も分かる。",
    category: "feature",
    link: "/p5js/game/game-loop",
  },
  {
    id: "2026-11-21-p5js-game-game-polish",
    date: "2026-11-21",
    title: "p5.jsマニュアルに「手ざわりを仕上げる」を追加した",
    description:
      "画面遷移の状態機械、最高点の保存、揺れとパーティクル、発振器で作る効果音、一時停止を、遊べる完成版と部品ごとのスケッチで確かめられる。",
    category: "feature",
    link: "/p5js/game/game-polish",
  },
  {
    id: "2026-11-21-p5js-lab-falling-bodies",
    date: "2026-11-21",
    title: "p5.jsマニュアルに「落下と数値計算」のページを追加した",
    description:
      "オイラー法で落下を計算し、刻み幅による誤差、空気抵抗と終端速度、反発係数をスライダーで確かめられる。真空と空気を切り替える落下実験装置のスケッチつき。",
    category: "feature",
    link: "/p5js/lab/falling-bodies",
  },
  {
    id: "2026-11-21-p5js-lab-fluids",
    date: "2026-11-21",
    title: "p5.jsマニュアルに「流体」のページを追加した",
    description:
      "Jos Stamの格子法を拡散・移流・射影の3段階に分けて動かし、マウスでかき混ぜられる色つきの煙を作る。",
    category: "feature",
    link: "/p5js/lab/fluids",
  },
  {
    id: "2026-11-21-p5js-lab-seismic",
    date: "2026-11-21",
    title: "p5.jsマニュアルに「建物の揺れ」のページを追加した",
    description:
      "建物をばねとおもりで表し、固有周期・共振・免震と制振の違いを、地面の周期のスライダーで比べられる。",
    category: "feature",
    link: "/p5js/lab/seismic",
  },
  {
    id: "2026-11-21-p5js-lab-acoustics",
    date: "2026-11-21",
    title: "p5.jsマニュアルに「音響解析」のページを追加した",
    description:
      "正弦波の足し合わせ、FFTとスペクトログラム、定在波を順に動かし、砂が模様を作るクラドニ図形のシミュレーションまで進む。",
    category: "feature",
    link: "/p5js/lab/acoustics",
  },
  {
    id: "2026-11-21-p5js-publish-export",
    date: "2026-11-21",
    title: "p5.jsマニュアルに「書き出す」を追加した",
    description:
      "PNG・ループGIF・動画・SVGの保存と、印刷に必要なピクセル数の計算（A4・300dpiで2480×3508）を、キーを押すと実際に保存されるスケッチで試せる。",
    category: "feature",
    link: "/p5js/publish/export",
  },
  {
    id: "2026-11-21-p5js-publish-share",
    date: "2026-11-21",
    title: "p5.jsマニュアルに「公開する」を追加した",
    description:
      "公開先の選び方、ライセンスとクレジットの書き方、describe()による説明文の付け方をまとめた。署名入りのポスターを書き換えて、そのまま自分の作品として出せる。",
    category: "feature",
    link: "/p5js/publish/share",
  },
  {
    id: "2026-11-08-lmops-retired-model-id",
    date: "2026-11-08",
    title: "LMOpsのコード例のモデルIDを、引退済みのものから現行のものに替えた",
    description:
      "LMOpsワークフローのコード例が使っていたclaude-sonnet-4-20250514は2026年6月15日に引退し、そのままでは呼び出しが失敗する。公式の移行先のclaude-sonnet-5-5にした。",
    category: "fix",
    link: "/ai-ml/lmops/lmops-workflow",
  },
  {
    id: "2026-11-08-llm-basics-current-models",
    date: "2026-11-08",
    title: "LLMの仕組みのページのモデルとコンテキスト長を現行の世代に合わせた",
    description:
      "コード例のモデルをclaude-sonnet-5-5にし、コンテキストウィンドウの説明をいまのClaude（Fable 5.1 / Opus 5.5 / Sonnet 5.5 / Haiku 5.5はいずれも1M）に合わせた。比較表のGPTは版を付けない表記にした。",
    category: "update",
    link: "/ai-ml/lmops/llm-basics",
  },
  {
    id: "2026-11-08-python-setup-supported-versions",
    date: "2026-11-08",
    title: "Python環境構築の推奨版を、サポートが続いている版に替えた",
    description:
      "Python 3.10は2026年10月にサポートが終わった。インストール例をpyenv latestで3.14系の最新を入れる形にし、推奨を「バグ修正が続いている版」とした。",
    category: "fix",
    link: "/ai-ml/python-ml/python-setup",
  },
  {
    id: "2026-11-08-node-eol-examples",
    date: "2026-11-08",
    title: "コード例のNode.jsを、サポートが終わった20から24にした",
    description:
      "Node.js 20は2026年4月30日にサポートが終わった。コンテナのDockerfile、GitHub Actionsのマトリクス、Claude CodeのDocker実行の例を、サポート中のLTSにした。",
    category: "fix",
    link: "/infra/devops/containers",
  },
  {
    id: "2026-11-08-hooks-exit2-model-switch",
    date: "2026-11-08",
    title: "Hooksの「exit 2で止められるイベント」にPreModelSwitchとWorktreeRemoveを足した",
    description:
      "Hooksガイドの一覧を公式リファレンスの現在の表に合わせた。あわせて、起動時のSessionStartとSetupではmcp_toolのHookが飛ばされることを書いた。",
    category: "update",
    link: "/claude-code/hooks-advanced/hooks-guide",
  },
  {
    id: "2026-11-08-mcp-project-approval-trust",
    date: "2026-11-08",
    title: "MCPの一括承認の設定が効く条件を書いた",
    description:
      "MCPのセットアップのページで、enableAllProjectMcpServersをリポジトリの設定にコミットしても、ワークスペースを信頼するまでは無視されることを補った。",
    category: "update",
    link: "/claude-code/mcp/mcp-setup",
  },
  {
    id: "2026-11-07-jev-live-triage",
    date: "2026-11-07",
    title: "問い合わせの選別のページから、Jevを実際に呼べるようにした",
    description:
      "入力した文章を送ると、担当チーム、confidence、緊急度、応答時間、入力トークン数を表示する。実行はAIチャットと共通の利用枠を使い、文章は外部のAPI（TypeSafe）へ送られる。実行できない環境では理由を示し、実測の記録を札を分けて見せる。",
    category: "feature",
    link: "/ai-ml/jev/jev-triage-app",
  },
  {
    id: "2026-11-07-claude-code-default-model",
    date: "2026-11-07",
    title: "Claude Codeの既定モデルがOpus 5.5になった件と、effortの既定がモデルで分かれる件を反映した",
    description:
      "Pro / Max / Ultra / Team / EnterpriseとAPIの既定モデルはOpus 5.5。Opus 5.5・Sonnet 5.5・Haiku 5.5はeffortの既定がmediumで、ユーザー設定の最上位effortLevelはOpus 5.5に効かない。",
    category: "fix",
    link: "/claude-code/claude-core/extended-thinking",
  },
  {
    id: "2026-11-07-claude-code-max-budget",
    date: "2026-11-07",
    title: "--max-budget-usdがprintモード専用で、見積もりにもとづく上限であることを書いた",
    description:
      "上限は請求額ではなく見積もりで判定され、支出が上限を超えることもある。余裕を持たせて設定するよう、トークン最適化のページに書いた。",
    category: "fix",
    link: "/claude-code/claude-core/token-optimization",
  },
  {
    id: "2026-11-07-claude-code-permission-default",
    date: "2026-11-07",
    title: "auto modeが全プランで既定の開始モードになった件を、パーミッションのページに反映した",
    description:
      "v2.1.283以降、対話型のターミナルとVS Codeはプランに関係なくauto modeで始まる。claude -pとAgent SDKはv2.1.302以降Manual（default）で始まる。",
    category: "fix",
    link: "/claude-code/claude-core/permission-modes",
  },
  {
    id: "2026-11-07-gemini-cli-free-tier",
    date: "2026-11-07",
    title: "Gemini CLIの無料枠の説明を直した",
    description:
      "個人の無料利用が2026-06-18にAntigravity CLIへ移ったので、Gemini CLIを組織のCode Assistライセンス向けとして書き直した。ツール比較のページも同じ内容にした。",
    category: "fix",
    link: "/claude-code/ai-coding-agents/antigravity-cli",
  },
  {
    id: "2026-11-07-cursor-inline-edit",
    date: "2026-11-07",
    title: "CursorのCmd+Kの説明を直した",
    description:
      "インライン編集の廃止に合わせて、選択範囲をAgentへ送る操作として書き直した。",
    category: "fix",
    link: "/git/ai-agent/cursor-cline",
  },
  {
    id: "2026-11-07-jev-docs-recheck",
    date: "2026-11-07",
    title: "Jev講座の応答例と公式ドキュメントの引用を更新した",
    description:
      "ChoiceとScoreの応答例の数値、エラーのステータス一覧、Jev 1.14の単価と上限を公式の現在の記述に合わせた。公式から消えた言語ごとの精度の引用は外した。",
    category: "fix",
    link: "/ai-ml/jev/jev-primitives",
  },
  {
    id: "2026-11-07-actions-runner-pricing",
    date: "2026-11-07",
    title: "GitHub Actionsの課金の説明を分単価に直した",
    description:
      "ランナーの表を消費倍率から1分あたりの単価に改め、無料枠が分数でなく金額で示される現在の説明に合わせた。",
    category: "fix",
    link: "/git/github-actions/reference",
  },
  {
    id: "2026-11-07-copilot-cloud-environment",
    date: "2026-11-07",
    title: "Copilotのクラウド実行環境の説明を直した",
    description:
      "実行環境をGitHub Actionsに限定していた記述を、cloud sandboxなどから選べる現在の説明に改めた。",
    category: "fix",
    link: "/claude-code/ai-coding-agents/github-copilot",
  },
  {
    id: "2026-11-07-vercel-domain-a-record",
    date: "2026-11-07",
    title: "Vercelのドメイン設定のAレコードの説明を直した",
    description:
      "Aレコードの値はプロジェクトごとに違うので、Settings > Domainsに出る値を使う手順にした。",
    category: "fix",
    link: "/react/deploy/vercel",
  },
  {
    id: "2026-11-07-edge-runtime-migration",
    date: "2026-11-07",
    title: "エッジ関数のページにNode.jsへの移行の注記を加えた",
    description:
      "Next.js 16.3以降のruntime指定の扱いと、Vercelが推奨する移行先を本文に足した。",
    category: "fix",
    link: "/infra/edge/edge-functions",
  },
  {
    id: "2026-11-07-merge-rulesets-menu",
    date: "2026-11-07",
    title: "ルールセットのメニュー名を直した",
    description:
      "GitHubの設定画面の項目名をSettings → Rulesetsに揃えた。",
    category: "fix",
    link: "/git/flow-automation/merge-governance",
  },
  {
    id: "2026-11-07-idempotency-draft-status",
    date: "2026-11-07",
    title: "Idempotency-Keyドラフトの状態を直した",
    description:
      "期限切れと書いていたIETFドラフトが更新されてActiveに戻っていたので、参考リンクの説明を改めた。",
    category: "fix",
    link: "/api/rest-design/idempotency",
  },
  {
    id: "2026-11-07-claude-code-agents-md",
    date: "2026-11-07",
    title: "Claude CodeがAGENTS.mdを直接読むようになった件を、マルチAI構成のページに反映した",
    description:
      "v2.1.277からClaude CodeはAGENTS.mdを直接読む。ただしCLAUDE.mdがあるときは読まないので、両方を置く構成では今もCLAUDE.mdからのimportが要る。「AGENTS.mdは読まない」と書いていた4ページを、この条件つきの書き方に直した。",
    category: "fix",
    link: "/claude-code/multi-ai/agent-docs",
  },
  {
    id: "2026-11-07-claude-code-docs-sync",
    date: "2026-11-07",
    title: "Claude Codeの既定モデル・effort・/rewindなどの記述を公式ドキュメントの現状に合わせた",
    description:
      "既定モデルがOpus 5.5になった件、Opus 5.5などのeffortの既定がmediumになった件、/rewindがBashでの変更も条件つきで戻すようになった件、--max-budget-usdがprintモード専用の見積もりである件などを反映した。",
    category: "fix",
    link: "/claude-code/claude-intro/slash-commands",
  },
  {
    id: "2026-11-07-mui-intro-v9",
    date: "2026-11-07",
    title: "MUI入門をv9に照合した",
    description:
      "MUI入門の本文をMUI v9基準に更新した。v8が無いこと、プレビューはv5.18で動かしていること、参考リンクのMaterial Design 2への訂正を載せている。",
    category: "update",
    link: "/react/mui/intro",
  },
  {
    id: "2026-11-07-mui-components-v9",
    date: "2026-11-07",
    title: "MUIコンポーネント活用をv9に照合した",
    description:
      "MUIコンポーネント活用のコード例をv9で削除されたSystem propsからsxへ移した。Gridのsize記法、directionの変更、ListItemIconの最小幅の差を併記している。",
    category: "update",
    link: "/react/mui/components",
  },
  {
    id: "2026-11-07-mui-customization-v9",
    date: "2026-11-07",
    title: "MUIカスタマイズをv9に照合した",
    description:
      "MUIカスタマイズのテーマ例で、v9で削除されたcontainedPrimaryをrootのvariantsへ移した。Switchの名前はFormControlLabelのラベルで付けるようにした。",
    category: "update",
    link: "/react/mui/customization",
  },
  {
    id: "2026-11-07-tailwind-mui-v9",
    date: "2026-11-07",
    title: "Next.js × Tailwind / MUIをv9に照合した",
    description:
      "Next.js × Tailwind / MUIのMUIのコード例をv9の記法に更新した。Tailwind CSS v4との併用はCSSレイヤーを使う公式の手順に、'use client'の説明はパッケージの実体に合わせて訂正した。",
    category: "update",
    link: "/react/nextjs-css/tailwind-mui",
  },
  {
    id: "2026-11-07-nextjs-16-features",
    date: "2026-11-07",
    title: "「Next.js 15 / 16の新機能」にNext.js 16の節を足した",
    description:
      "ページ名を改め、Turbopackの既定化、middlewareからproxyへの改称、cacheComponents、React Compiler、Node.jsの要件を追加した。「Turbopackの本番ビルドは将来」としていた記述も、16の挙動に合わせて直した。",
    category: "update",
    link: "/react/nextjs-advanced/next15-features",
  },
  {
    id: "2026-11-07-nextjs-project-setup-measured",
    date: "2026-11-07",
    title: "Next.jsプロジェクト作成の出力を実測に差し替えた",
    description:
      "create-next-app 16.4.5を実際に流した出力へ差し替え、質問の一覧も現行のものに直した。新規アプリでCache Componentsが既定で有効になる点と、このマニュアルで無効にして進める理由を追記した。",
    category: "update",
    link: "/react/nextjs-basics/project-setup",
  },
  {
    id: "2026-11-07-nextjs-ppr-16",
    date: "2026-11-07",
    title: "PPRのページをNext.js 16の挙動に合わせた",
    description:
      "incrementalモードで段階導入できるとしていた記述を、16での削除に合わせて直した。cacheComponentsの設定例とrevalidateTagの例も更新した。",
    category: "fix",
    link: "/react/nextjs-advanced/next15-ppr",
  },
  {
    id: "2026-11-07-nextjs-history",
    date: "2026-11-07",
    title: "Next.jsの歴史にNext.js 16と16.4を追加した",
    description:
      "「Next.jsとは」の年表をNext.js 15で終わらせず、16と16.4の行を足した。",
    category: "update",
    link: "/react/nextjs-basics/what-is-nextjs",
  },
  {
    id: "2026-11-07-remove-cmux-section",
    date: "2026-11-07",
    title: "Claude Codeマニュアルからcmuxの章を外した",
    description:
      "cmuxの5ページを外し、旧URLは内容が近いページへ転送する。完了・ブックマーク・メモは転送先のページへ自動で写すので消えるものはない。同じ転送先に集まる完了とブックマークは1件にまとまり、メモは既存のメモの後ろに続けて残す。転送先のページは未読でも完了として表示される。",
    category: "update",
    link: "/claude-code/multi-ai/multi-ai-coexistence",
  },
  {
    id: "2026-11-07-react-home-step-count",
    date: "2026-11-07",
    title: "Reactマニュアルの入口の「全77ステップ」を実際の数に直した",
    description:
      "入口ページの見出しが「全77ステップ」のままで、サイドバーや進捗の82と食い違っていた。手書きの数をやめ、ナビゲーションの定義から数えて表示するようにした（UXデザインの入口も同じ形にした）。",
    category: "fix",
    link: "/react",
  },
  {
    id: "2026-11-07-preview-blank-notice",
    date: "2026-11-07",
    title: "空欄を埋める前のプレビューに、赤いエラーではなく「埋めると動く」案内を出すようにした",
    description:
      "穴埋めのチャレンジで、空欄（___）が残ったまま実行して落ちると、学習者が何も書いていない段階で「TypeError: skills.___ is not a function」のような赤いエラーが出ていた。空欄が残っているあいだは「空欄を埋めるとプレビューが動きます」を先に出し、元のメッセージは補足として小さく添える。空欄が無いときのエラー表示は変えていない。",
    category: "fix",
    link: "/react/react-basics/components",
  },
  {
    id: "2026-11-07-semantic-aria-accordion-challenge",
    date: "2026-11-07",
    title: "セマンティックHTMLとARIAのアコーディオン課題が、正解を入れても動かなかったのを直した",
    description:
      "onClickが参照するtoggleがコードのどこにも定義されておらず、空欄を埋めてもプレビューがReferenceErrorで止まっていた。開閉状態をuseStateで持ち、aria-expandedとhiddenが状態に追従する形に書き直した。ボタンを押すと実際に開閉し、属性の値が変わるのを確かめられる。",
    category: "fix",
    link: "/react/accessibility/semantic-aria",
  },
  {
    id: "2026-11-07-playwright-page-ci-claim",
    date: "2026-11-07",
    title: "Playwrightのページの「E2EはCIで走らない」という記述を現状に直した",
    description:
      "ci.ymlにはverifyとe2eの2つのジョブがあり、Playwrightの全スペック（a11y検査3テーマを含む）もPRごとに走っている。ページの記述が古いままだったので、現在のジョブ構成と再試行・レポートの扱いに書き換えた。以後はci.ymlのジョブ名と本文の記述を単体テストで突き合わせ、ずれたら落ちるようにした。",
    category: "fix",
    link: "/react/testing/playwright-e2e",
  },
  {
    id: "2026-10-12-go-manual",
    date: "2026-10-12",
    title: "Goマニュアルを追加した",
    description:
      "TypeScript経験者向けのGo入門を新設した。TSとの対比で文法を押さえ、型・エラー・並行処理を経て、標準ライブラリだけでJSON APIを書くところまで進める。コード例はすべてGo 1.24で実行し、出力を実行結果から写している。",
    category: "release",
    link: "/go",
  },
  {
    id: "2026-09-23-jev-flight-interval-lab",
    date: "2026-09-23",
    title: "Jev: 判断の間隔を動かして試せるようにした",
    description:
      "フライトの自動操縦に、判断の間隔を動かすスライダーを足した。1分あたりの判断の回数と、間隔のうち応答待ちが占める割合が変わる。実測の応答時間（平均400ms、最長738ms）を下回る間隔にすると、その旨が出る。",
    category: "update",
    link: "/ai-ml/jev/jev-flight-app",
  },
  {
    id: "2026-09-23-jev-design-weight-lab",
    date: "2026-09-23",
    title: "Jev: デザイン案の重みをスライダーで動かせるようにした",
    description:
      "12案の採点を実測のまま固定し、4つの観点の重みを連続で動かせるようにした。順位が組み替わり、1位と2位の差が揺れ（0.04）より大きいかどうかが同時に出る。案の数を増やしたときの時間と料金を見る計測パネルも足した。",
    category: "update",
    link: "/ai-ml/jev/jev-design-search-app",
  },
  {
    id: "2026-09-23-jev-dashboard-meter",
    date: "2026-09-23",
    title: "Jev: まとめて送る効果を数字で見る計測パネルを追加",
    description:
      "ダッシュボードのページに、判断の数を増やしたときのリクエスト回数・応答時間・入力トークン・料金を出すパネルを足した。1,000件を1問ずつ送ると11分、20問ずつまとめると15秒になる。実測値の再生で、ページからJevは呼ばない。",
    category: "update",
    link: "/ai-ml/jev/jev-dashboard-app",
  },
  {
    id: "2026-09-23-jev-chart-threshold-lab",
    date: "2026-09-23",
    title: "Jev: 1問で聞くか2問に分けるかを、線を動かして比べられるようにした",
    description:
      "注意書きを出すしきい値を動かすと、まとめて1問で聞いた場合と2問に分けた場合の結果が並んで変わる。狙いどおりになる線の幅が0.07と0.35で違うことが、動かすと分かる。",
    category: "update",
    link: "/ai-ml/jev/jev-chart-picker-app",
  },
  {
    id: "2026-09-23-jev-triage-threshold-lab",
    date: "2026-09-23",
    title: "Jev: しきい値を動かして問い合わせの行き先を見るラボを追加",
    description:
      "実測の緊急度をそのまま使い、2本の線だけを動かす。0.48の1件が線の置き方で3つのどこにでも動くこと、1件ずつの値を記録していない帯の中に線を置くと決められないことが、触って分かる。",
    category: "update",
    link: "/ai-ml/jev/jev-triage-app",
  },
  {
    id: "2026-09-21-preview-silent-errors",
    date: "2026-09-21",
    title: "プレビューが無言で消えず、原因を表示するように",
    description:
      "描画の途中で起きたエラーが拾われず、プレビューが空白のままになることがあった。何が起きたかを枠の中に表示する。あわせて、タグ名が空欄のチャレンジも初期状態から描画されるようにした。",
    category: "fix",
    link: "/react/ui-patterns/form-group",
  },
  {
    id: "2026-09-21-challenge-preview-blanks",
    date: "2026-09-21",
    title: "チャレンジのプレビューが、空欄のままでも動くように",
    description:
      "穴埋めのチャレンジで、空欄が値の位置にあるとプレビューが空のままになっていた。書き始める前に動きを見られるよう、空欄を空の値として宣言してから実行するようにした。あわせて、埋める前は構文が成立しない形だったカウンターの問題を、空欄の位置を変えて直した。",
    category: "fix",
    link: "/ai-ml/jev/jev-triage-app",
  },
  {
    id: "2026-09-21-jev-adoption",
    date: "2026-09-21",
    title: "Jev: 既存のアプリに後から入れるページを追加",
    description:
      "動いているアプリにJevを足すときの順序を、実際に手元のアプリで測った記録から書いた。先に基準を決めてから測ること、すでにLLMを使っているアプリとそうでないアプリで入口が違うこと、入れないと決めた4件の理由を扱う。",
    category: "feature",
    link: "/ai-ml/jev/jev-adoption",
  },
  {
    id: "2026-09-21-jev-flight-app",
    date: "2026-09-21",
    title: "Jevサンプルアプリ5: フライトの自動操縦",
    description:
      "地形を避けて目標へ向かう機体を、2秒ごとの判断で操縦する。判断の周期と描画の周期を分ける組み立てと、取り返しがつかない場面の分岐をコードが持つ理由を、実際に飛ばした記録で示す。判断だけでは衝突し、差し替えを1回入れると到達した。",
    category: "feature",
    link: "/ai-ml/jev/jev-flight-app",
  },
  {
    id: "2026-09-20-jev-design-search-app",
    date: "2026-09-20",
    title: "Jevサンプルアプリ4: デザイン案の探索",
    description:
      "ボタンの案をコードが組み合わせで作り、観点ごとにJevが採点し、重みを掛けて順位を決める。重みを切り替えると順位が変わる様子と、採点の揺れより小さい差は順位として読めないことを、実測値で示す。",
    category: "feature",
    link: "/ai-ml/jev/jev-design-search-app",
  },
  {
    id: "2026-09-20-jev-dashboard-app",
    date: "2026-09-20",
    title: "Jevサンプルアプリ3: ダッシュボードの自動強調",
    description:
      "20個の指標を1リクエストでまとめて採点し、いま見るべきものが大きく前に出る画面を作る。平常時と障害の当日で並びが組み替わる様子と、同点をコードが変化の大きさで並べる方法を実測値で示す。訴求と相手の組を採点する表も同じ形で扱う。",
    category: "feature",
    link: "/ai-ml/jev/jev-dashboard-app",
  },
  {
    id: "2026-09-20-jev-chart-picker-app",
    date: "2026-09-20",
    title: "Jevサンプルアプリ2: データに合わせて図を選ぶ",
    description:
      "コードが計算したデータの要約をJevに渡し、折れ線・棒・散布・積み上げ帯のどれで見せるかと、最初に気づくべき点を決めて画面の図を切り替える。質問を1問1事に分けると何に反応しているかが見えることを、5つのデータの実測で示す。",
    category: "feature",
    link: "/ai-ml/jev/jev-chart-picker-app",
  },
  {
    id: "2026-09-20-jev-triage-app",
    date: "2026-09-20",
    title: "Jevサンプルアプリ1: 問い合わせの選別",
    description:
      "メールやチャットで届く問い合わせを、担当チームと緊急度で振り分ける。選択肢に「どれでもない」を入れる前後の違いと、しきい値の決め方を、実際にJevを呼んで測った値で示す。",
    category: "feature",
    link: "/ai-ml/jev/jev-triage-app",
  },
  {
    id: "2026-09-20-permanent-links",
    date: "2026-09-20",
    title: "API・Vue/Nuxt・インフラの外部リンクを移転先のURLに直した",
    description:
      "週次のリンク点検で見つかった、リダイレクトされる外部リンク9件を移転先のURLに書き換えた。OWASP、TanStack Query、Prisma、Nuxtのドキュメントが対象で、書き換え後のURLが同じページを開くことを確かめている。",
    category: "fix",
    link: "/api/rest-design/error-handling",
  },
  {
    id: "2026-09-19-jev-account",
    date: "2026-09-19",
    title: "Jevのアカウント登録・APIキー・課金の準備ページを追加",
    description:
      "TypeSafe AIと直接契約するルートとVercel AI Gateway経由のルートを比較し、ウェイトリスト、キー発行、支払い方法、予算上限、curlでの疎通確認までをまとめた。公式で確認できた事項と二次情報を分けて書いている。",
    category: "feature",
    link: "/ai-ml/jev/jev-account",
  },
  {
    id: "2026-09-19-jev-app-ideas",
    date: "2026-09-19",
    title: "Jevで作れるサンプルアプリのアイデア20を一覧に",
    description:
      "日常生活・デザイナー・プロダクト作り・医療とマーケティング・運用・ゲームとLLMの6領域で、Jevの3つの質問型で何が判定できるかを1行ずつ示した。講座で実際に作る5本（家計簿・UI文言チェッカー・ユーザーの声の分類・診療所の受付・マーケティングの反応分析）もここから選んでいる。Three.js講座の飛行機ゲームにJevを載せて帰還させる実装例も付けた。",
    category: "feature",
    link: "/ai-ml/jev/jev-app-ideas",
  },
  {
    id: "2026-09-19-jev-advanced",
    date: "2026-09-19",
    title: "Jev応用: 信頼度ゲートとLLMとの組み合わせ",
    description:
      "AI・MLマニュアルのJevセクション最終ページ。confidenceで自動処理と人の確認を分ける設計、LLMの前段・後段にJevを置く構成、しきい値の決め方と評価の回し方、Jevでは扱えないことを整理した。",
    category: "feature",
    link: "/ai-ml/jev/jev-advanced",
  },
  {
    id: "2026-09-19-jev-state-design",
    date: "2026-09-19",
    title: "Jevのstateと質問の設計",
    description:
      "何をstateに入れ、質問をどう分けるか。複数の質問を1リクエストで評価する形、usageの読み方、SDKのリトライとタイムアウトの既定値、エラー型ごとの対処をまとめた。",
    category: "feature",
    link: "/ai-ml/jev/jev-state-design",
  },
  {
    id: "2026-09-19-jev-primitives",
    date: "2026-09-19",
    title: "Jevの3つの質問型と確率の読み方",
    description:
      "noul（はい/いいえ）・choice（選択）・score（段階評価）の応答の形を、公式SDKの型定義から起こした。confidenceとprobabilitiesの違い、scoreの期待値が整数の間に落ちる理由を扱う。",
    category: "feature",
    link: "/ai-ml/jev/jev-primitives",
  },
  {
    id: "2026-09-19-jev-setup",
    date: "2026-09-19",
    title: "Jevの開発環境構築",
    description:
      "APIキーの環境変数、Node.js / Pythonの公式SDKの導入、最初の呼び出しまで。SDKがブラウザからの呼び出しを既定で拒否する理由と、サーバー側に置く構成を先に示した。",
    category: "feature",
    link: "/ai-ml/jev/jev-setup",
  },
  {
    id: "2026-09-19-jev-overview",
    date: "2026-09-19",
    title: "AI・MLマニュアルに「Jev / System Oneモデル」セクションを追加",
    description:
      "TypeSafe AIが公開した、文章を生成せず型付きの判断を確率で返すモデルJevを、ゼロからの解説・環境構築・基礎・設計・サンプルアプリ・応用の順で扱う。初回はLLMとの違いと向いている仕事の見分け方。",
    category: "feature",
    link: "/ai-ml/jev/jev-overview",
  },
  {
    id: "2026-08-23-cmux-source-verified",
    date: "2026-08-23",
    title: "cmux の未確認だった記述を、公開リポジトリのソースで確かめて直した",
    description:
      "アプリを起動しないと分からないとしていた項目のうち、通知リング・サイドバーの表示項目・環境変数・クリップボード画像ペーストを cmux のソースと CHANGELOG で確かめた。リングが付くのはタブではなくペインだった点を訂正し、CMUX_SOCKET_PATH と cmux identify --json のフォールバック、サイドバーが並べる 5 項目を追記した。",
    category: "fix",
    link: "/claude-code/cmux/cmux-setup",
  },
  {
    id: "2026-08-23-link-maintenance",
    date: "2026-08-23",
    title: "外部リンクの点検を週次の自動修正に、出典の照合を月次に分けた",
    description:
      "リンクは連続的にゆっくり腐り、引用のズレは出典側の改稿でまとめて出るので、同じ頻度で回す意味がない。週次はリンクを点検してリダイレクトを恒久 URL に書き換え、書き換え後にもう一度検査してから PR を出す。月次は引用の逐語照合。報告は固定タイトルの issue 1 本に集約する。「トークン・シークレット・権限の実務」の実例にも新しい workflow の権限を反映した。",
    category: "update",
    link: "/git/github-actions/secrets-permissions",
  },
  {
    id: "2026-08-23-permanent-links",
    date: "2026-08-23",
    title: "教材の外部リンクを恒久 URL に寄せた",
    description:
      "リダイレクトされていた 191 件のリンクを、現在の正しいアドレスに書き換えた。リダイレクトは今は届くが出典側の次の整理で切れるので、届くうちに寄せている。GitHub のドキュメントなど言語を選べるものは、読者の言語で開くようロケールを付けずに残した。",
    category: "fix",
    link: "/git/github-actions/workflow-basics",
  },
  {
    id: "2026-08-23-reaudit-missed-claims",
    date: "2026-08-23",
    title: "拾えていなかった主張 441 件を一次情報と照合し、11 ページを修正した",
    description:
      "以前の照合が届いていなかった領域から主張を拾い直した。TypeScript 入門の「const はリテラル型に推論される」の取り違えと「React.FC は使わない」の断定、Claude Code の比較表、infra と api の断定を直した。裏づけの無い記述は弱めるのではなく落としている。",
    category: "fix",
    link: "/react/react-basics/typescript",
  },
  {
    id: "2026-08-23-reaudit-external-service-detail",
    date: "2026-08-23",
    title: "出典の引用を取り直し、裏づけの取れない比較表現を落とした",
    description:
      "外部サービスの説明を中心に、監査で「確認済み」としていた記述の引用を 263 件見直した。引用が主張の一部しか支えていないものが多く、128 件を出典から取り直している。ダウンロード数だけを根拠にしていた「世界で最も利用されている」「最も人気のある」といった比較の断定は、支える一次情報が無いため MUI 入門・GraphQL・Three.js の各ページから落とした。あわせて shadcn/ui の Dialog を Radix UI ベースと述べていた一文を落とし（同ページの補足どおり既定は Base UI）、Vercel の Edge ランタイム例には Next.js 側でこの宣言が非推奨になった旨を付記した。",
    category: "fix",
    link: "/react/mui/intro",
  },
  {
    id: "2026-08-23-codeql-settings-path",
    date: "2026-08-23",
    title: "CodeQL の有効化手順: GitHub 側の設定画面の呼び名を現行に合わせた",
    description:
      "自動テストとリファクタリングのページで、CodeQL を有効化する経路を「Settings → サイドバーの Security → Advanced Security」と書いていた。GitHub のドキュメントを取り直したところ、サイドバーの節名は現在「Security and quality」になっていたので、表記を合わせた。Advanced Security の中で「CodeQL analysis」の Set up → Default を選ぶという操作自体は変わらない。",
    category: "fix",
    link: "/git/flow-automation/auto-test-refactor",
  },
  {
    id: "2026-08-23-min-font-size",
    date: "2026-08-23",
    title: "12px 未満の文字を無くし、下限を検査で固定した",
    description:
      "GitHub Actions の図解、UX デザインの for-designers の補足、Kanban のプレビューなどに 10px と 11px の文字が残っていた。Tailwind の下限である text-xs（12px）に揃え、以後は 12px 未満が混入すると単体テストで落ちるようにした。",
    category: "fix",
    link: "/ux-design/for-designers/ai-collaboration-with-tokens",
  },
  {
    id: "2026-08-23-git-home-total-duration",
    date: "2026-08-23",
    title: "Git マニュアル入口の総学習時間を、各ステップの時間から計算するようにした",
    description:
      "入口ページの総学習時間が 2 時間 45 分と書かれていたが、各ステップの時間を足すと 2 時間 15 分だった。手書きの合計をやめ、ステップの時間から計算して表示するようにしたので、ステップの時間を変えると合計も追従する。",
    category: "fix",
    link: "/git",
  },
  {
    id: "2026-08-23-page-sources-trial",
    date: "2026-08-23",
    title: "機械照合した出典をページから読めるようにした（2 ページで試行）",
    description:
      "監査で一次情報と照合した出典を、ページ末尾の出典欄から辿れるようにした。まずは「Next.js 15 の新機能」と「トークン・シークレット・権限の実務」の 2 ページで、既定は閉じた開閉ブロックに入れて出している。引用文が原文に逐語で含まれることは自動照合済みで、その引用が本文の主張を支えているかは人が読んで判断する範囲であることも書き添えた。読み心地を見てから、他のページへ広げるかを決める。",
    category: "feature",
    link: "/react/nextjs-advanced/next15-features",
  },
  {
    id: "2026-08-23-threejs-clock-deprecated",
    date: "2026-08-23",
    title: "Three.js のアニメーション: Clock が r183 で非推奨になった点を書き足した",
    description:
      "時間ベースのアニメーションで使う THREE.Clock を、公式ドキュメントが r183 で非推奨とし THREE.Timer を案内している。Timer は update() で内部状態を進めるため、1 フレーム内で getDelta() を何度呼んでも同じ値を返す。この違いを本文に追記した。",
    category: "fix",
    link: "/threejs/basics/animation",
  },
  {
    id: "2026-08-23-threejs-material-recommendation",
    date: "2026-08-23",
    title: "Three.js のマテリアル: 出典の無い「推奨」表記を公式の記述に置き換えた",
    description:
      "表とまとめに残っていた MeshStandardMaterial の「推奨」「最もリアル」を落とし、公式ドキュメントの記述（MeshLambertMaterial や MeshPhongMaterial より正確でリアルな見た目になる一方、計算コストは高くなる）に揃えた。MeshPhysicalMaterial は MeshStandardMaterial の拡張なので、「最もリアル」は成り立たない。",
    category: "fix",
    link: "/threejs/basics/material",
  },
  {
    id: "2026-08-23-palette-contrast",
    date: "2026-08-23",
    title: "Tailwind のパレット色どうしの配色を検査対象に加え、AA 未達を直した",
    description:
      "text-orange-600 と bg-orange-100 のような素のパレット色の組は、テーマトークンではないためこれまでどの検査にも掛かっていなかった。実測してみると 3.12:1 のように AA を割っているものが複数あり、AI・ML の頭文字バッジ、Git 入口のカードのアイコン、React の手順番号などを読める濃さに直した。以後は単体テストが同じ型の配色を落とす。",
    category: "fix",
    link: "/ai-ml/python-ml/data-libraries",
  },
  {
    id: "2026-08-23-storybook-a11y-contrast-fix",
    date: "2026-08-23",
    title: "サイドバーと LiveEditor の配色を AA まで上げ、story ごとに自動検査するようにした",
    description:
      "未解除の実績バッジは全体を薄くする表現をやめ、錠アイコンで区別するようにした（2.03:1 → 5.28:1）。連続日数の表示色はライトテーマで一段濃くしている（3.58:1 → 5.22:1）。教材で使うライブエディタも、非アクティブなファイルタブが読める濃さになった（3.01:1 → 5.20:1）。あわせて story ごとの a11y 検査をテストとして走らせ、コントラスト違反が入ると CI で落ちるようにした。",
    category: "fix",
    link: "/react/storybook/advanced",
  },
  {
    id: "2026-08-23-low-risk-claims-verified",
    date: "2026-08-23",
    title: "low リスクの主張 121 件の照合を再実行し、取り残しを直した",
    description:
      "Claude Code のインストール確認手順から、古くなったバージョン番号の例を外した。表示される版は更新のたびに変わるので、例を書かずに「バージョン番号が表示されれば完了」とだけ案内する。あわせて、照合結果の出典のうち、取得のたびに値が変わるもの（配布物の最新版と npm の直近ダウンロード数）を、期間や版を固定した URL に差し替え、後からでも同じ引用を確認できるようにした。",
    category: "fix",
    link: "/git/ai-agent/claude-code-setup",
  },
  {
    id: "2026-08-23-dracula-preview-theme",
    date: "2026-08-23",
    title: "Dracula テーマでプレビューがライトのまま描かれる問題を修正",
    description:
      "テーマを Dracula にしても、教材内のプレビュー（コードの実行結果）だけがライト配色で描かれていた。プレビューの明暗判定が Dark しか見ていなかったのが原因で、Dracula もダークとして扱うようにした。あわせて、ダーク配色で文字が背景に沈んでいたサンプル（トレーニングの表・カード・カルーセル、MUI のグリッドとテーマ切替）を直し、3 テーマでプレビュー内の文字と背景のコントラストを機械的に検査するテストを追加した。",
    category: "fix",
    link: "/react/css-layout/flexbox",
  },
  {
    id: "2026-08-23-multi-ai-coexistence-sources",
    date: "2026-08-23",
    title: "マルチ AI ツールの共存戦略: 出典未確認だった 4 点を一次情報で確認・修正",
    description:
      "Gemini CLI（.gemini/settings.json）と Gemini Code Assist on GitHub（.gemini/config.yaml）を別製品として書き分けた。Cursor のスキル置き場 .cursor/skills/ と、互換で .claude/skills/ も読む挙動を公式ドキュメントで確認した。/deep-research は Claude Code にバンドルされたワークフローであることを確認した。公開仕様の無い .agents/rules/ は本文から外し、共通ルールの正本は AGENTS.md と .claude/rules/ に改めた。根拠はページ末尾の出典欄から辿れる。",
    category: "fix",
    link: "/claude-code/multi-ai/multi-ai-coexistence",
  },
  {
    id: "2026-08-23-workflow-permissions-wording",
    date: "2026-08-23",
    title: "workflow の書き込み権限の記述を実装と照合するようにした",
    description:
      "「トークン・シークレット・権限の実務」の実例で、書き込み権限を持つ workflow が labeler と stale の 2 つであることと、stale が Issue と PR の両方に書き込む理由を書いた。チャット利用枠ページの層（匿名 / BYOK）と合わせて、この記述が実装の現在値とずれたらテストで落ちるようにした。",
    category: "fix",
    link: "/git/github-actions/secrets-permissions",
  },
  {
    id: "2026-08-23-claude-code-url-and-progress-migration",
    date: "2026-08-23",
    title: "Claude Code マニュアルの URL 変更と学習記録の引き継ぎ",
    description:
      "マニュアルの URL を /claude-mux から /claude-code に改めた。旧 URL は自動で転送する。完了ページ・ブックマーク・ページメモはブラウザ（localStorage）に保存しているため、次に開いたときに新しい URL へ自動で写し替える。以前に削除した tmux 系ページの記録だけは写す先が無いので、この機会に整理する。表示がおかしいときは、ブラウザの開発者ツールでこのサイトの localStorage を消すと初期状態に戻る。",
    category: "fix",
    link: "/claude-code",
  },
  {
    id: "2026-08-23-learning-how-to-learn",
    date: "2026-08-23",
    title: "新マニュアル: 学び方 — 初めての領域との向き合い方",
    description:
      "個別の技術ではなく、初めての領域に入るときの手順そのものを扱う 10 ページを追加した。全体像 → 用語 → 最小の実行 → 切り分けという順序、一次情報と二次・三次の見分け方、公式から変化を追う場所、Google が公式に文書化している検索演算子だけを使う理由（inurl: や AROUND() は文書化されていない）、AI への聞き方（前提の渡し方・ELI5 による粒度指定・出典の要求・反証させる）、AI が間違える 6 つの型と機械的な確かめ方、詰まったときの切り分けと記録の残し方。他のマニュアルへ入る前段なので、一覧の先頭に置いている。",
    category: "feature",
    link: "/learning",
  },
  {
    id: "2026-08-23-claude-file-map",
    date: "2026-08-23",
    title: "新ページ: AI 向けファイルの早見表と、Claude Code マニュアルの章立て見直し",
    description:
      "CLAUDE.md / .claude/rules/ / AGENTS.md / ARCHITECTURE.md / DESIGN.md / settings.json / Skills を 1 つの表に並べ、誰が読むか・いつコンテキストに載るか・どこまで効くかで見比べられるようにした。取り違えやすい 3 点（AGENTS.md は Claude Code が読まない、@import で分けてもコンテキストは減らない、CLAUDE.md は強制ではない）と、実際に読まれたかを /context で確かめる手順も入れている。あわせて章立てを組み替え、CLAUDE.md・Skills・コマンド・Hooks・Subagents・プラグインを「Claude Code の構成要素」1 章にまとめ（Hooks の詳細だけ発展編に離れていた）、ファイル系のページを「AI 向けファイルの使い分け」1 章に集約した。ページの URL は変えていない。",
    category: "feature",
    link: "/claude-code/multi-ai/file-map",
  },
  {
    id: "2026-08-22-browser-verification",
    date: "2026-08-22",
    title: "新ページ: ブラウザと画面での検証",
    description:
      "テストが通ることと UI が意図どおり描画されることは別、という前ページの続きとして、Claude 自身に見た目を確かめさせる手段を追加した。Claude in Chrome（--chrome、コンソールと DOM を直接読む、前提となるプランと認証方式の制約）と computer use（ビルトイン MCP サーバー、macOS の research preview）を扱い、MCP → Bash → Chrome → computer use という公式の道具選択順、スクリーンショットをディスクに残して証拠にする方法、外部コンテンツを読むことによる信頼境界の注意まで含めている。",
    category: "feature",
    link: "/claude-code/best-practices/browser-verification",
  },
  {
    id: "2026-08-22-agent-teams-cross-session",
    date: "2026-08-22",
    title: "Agent Teams ページにセッション間メッセージングを追記",
    description:
      "自分で立ち上げた独立セッション同士がメッセージをやり取りできる機能（ListAgents / SendMessage）を追記した。送れるのはテキストのみで会話履歴やファイルは渡らないこと、発見の受け渡し・並列 worktree の調整・長時間処理の報告・マシンをまたぐ連絡という使いどころ、そしてセッション再開 / Agent Teams / agent view / Remote Control / channels との使い分けを整理している。",
    category: "update",
    link: "/claude-code/ide-agent-teams/agent-orchestration",
  },
  {
    id: "2026-08-22-project-rules",
    date: "2026-08-22",
    title: "新ページ: CLAUDE.md と .claude/rules/",
    description:
      "プロジェクト指示を「いつ読み込まれるか」で整理するページを追加した。常時ロードの CLAUDE.md、トピック別に分割する .claude/rules/、paths フロントマターによる条件付きロード（マッチするファイルを読んだときだけ載る）、シンボリックリンクでの複数プロジェクト共有、~/.claude/rules/ のユーザーレベルルールを扱う。glob のブレース展開の予算と [ のエスケープという実際に踏む落とし穴、そしてルールは強制ではなく Hooks / Permissions で担保するという線引きも明記した。",
    category: "feature",
    link: "/claude-code/claude-core/project-rules",
  },
  {
    id: "2026-08-22-explore-plan-code-commit",
    date: "2026-08-22",
    title: "新ページ: 探索 → 計画 → コード → コミット",
    description:
      "公式が推奨する日常ワークフローの基本形を、Claude Code コア機能の最初のページとして追加した。プランモードへの入り方（Shift+Tab / --permission-mode plan / /plan プレフィックス）、計画承認時の 3 つの選択肢、Ctrl+G での計画直接編集、検証手段をセットで渡す実装指示、計画フェーズを飛ばしてよい判断基準までを一通り体験できる。",
    category: "feature",
    link: "/claude-code/claude-core/explore-plan-code-commit",
  },
  {
    id: "2026-08-22-permission-modes",
    date: "2026-08-22",
    title: "新ページ: パーミッションモード",
    description:
      "default / acceptEdits / plan / auto / dontAsk / bypassPermissions の 6 モードを「何が確認なしで実行されるか」の軸で整理した。Shift+Tab の循環順、auto モードの分類器の仕組みと利用条件、settings.json の permissions ルール（allow / ask / deny）との重なり方を扱う。",
    category: "feature",
    link: "/claude-code/claude-core/permission-modes",
  },
  {
    id: "2026-08-22-skills-deep-dive",
    date: "2026-08-22",
    title: "新ページ: Skills 深掘り",
    description:
      "スキルの置き場所と同名解決の優先順位、呼び出し 2 経路の制御（disable-model-invocation / user-invocable）、$ARGUMENTS による引数、複数ファイル構成、context: fork でのサブエージェント実行、他の拡張機能との使い分け、トラブルシューティングまでを 1 ページにまとめた。",
    category: "feature",
    link: "/claude-code/agent-extensions/skills-deep-dive",
  },
  {
    id: "2026-08-22-verification-and-trust",
    date: "2026-08-22",
    title: "新ページ: 検証スキル — 無監督実行を信頼する",
    description:
      "Claude に自分で回せるチェック（テスト・ビルド・スクリーンショット比較）を渡し、完了報告は証拠で受け取るための技術を追加した。チェックの効かせ方の 4 段階（プロンプト内 / /goal / Stop hook / 敵対的レビュー）、レビュアーの指摘を全部追いかけない判断、/rewind と /clear での仕切り直しを扱う。",
    category: "feature",
    link: "/claude-code/best-practices/verification-and-trust",
  },
  {
    id: "2026-08-22-claude-code-fact-check",
    date: "2026-08-22",
    title: "Claude Code マニュアルを公式ドキュメントと実機 CLI で照合し、古い記述を直した",
    description:
      "code.claude.com/docs の現行リファレンスと実機 v2.1.239 で 12 ページを照合した。モデル完全名の例を claude-sonnet-5 に更新し、非推奨になった @modelcontextprotocol/server-github の例を現行の GitHub リモート MCP（HTTP）とファイルシステムサーバに差し替えた。SSE トランスポートが公式に非推奨である点、/agents の対話ウィザードが v2.1.198 で廃止された点、プラグイン管理コマンドが /plugin である点、Agent Teams の iterm2 モードに it2 CLI が必要な点も反映している。effort・Hooks・MCP Tool Search・Serena の各記述は現行仕様と一致することを確認した。",
    category: "fix",
    link: "/claude-code/claude-intro/claude-code-intro",
  },
  {
    id: "2026-08-20-slack-notification-pause-restore",
    date: "2026-08-20",
    title: "Slack 通知連携に、一括作業のあいだだけ止めて戻す手順を足した",
    description:
      "古い Issue の一括クローズや依存更新 PR の連続マージで通知が溢れる場面向けに、unsubscribe で止めて subscribe で戻す手順を STEP 4 として追加した。止めるときはイベント種別とラベルフィルタの 2 行が要る（種別を外しても +label: は残る）ことを実機で確認したので、その落とし穴と、subscribe list features の出力での見分け方を書いている。購読はチャンネル単位なので停止すると全員に届かなくなる点、自分だけ静かにしたいなら Slack のミュートを使う点も先に置いた。あわせて目的から引く早見表と運用前チェックリストを足し、コマンド表に signout と subscribe list features、各コマンドの効く範囲（チャンネル / 自分のアカウント）を追記している。",
    category: "update",
    link: "/git/flow-automation/notifications",
  },
  {
    id: "2026-08-16-storybook-version-alignment",
    date: "2026-08-16",
    title: "Storybook マニュアルの前提バージョンを揃え、動かない設定例を直した",
    description:
      "npx storybook@latest init で入る版と設定例がずれており、そのとおりに進めると失敗する箇所があった。Storybook 9 で削除された @storybook/addon-essentials を addons から外し、Docs は @storybook/addon-docs として別途入れる形に直した。storybook/test への import 変更、backgrounds と viewport の parameters が options と initialGlobals を使う新形式になった点、@storybook/addon-vitest への改名、MDX の blocks の移動も反映している。再発を防ぐため、マニュアルの入口に前提バージョンを明記した。",
    category: "fix",
    link: "/react/storybook/setup",
  },
  {
    id: "2026-08-16-audit-self-review",
    date: "2026-08-16",
    title: "照合作業そのものを見直し、自分が入れた誤りを直した",
    description:
      "誤りを直す過程で持ち込んでしまった記述を洗い出して訂正した。Kanban Guide に無い定義を同ガイドに帰属させていた点、Glacier の取り出し時間で通常経路の代表値が消えていた点、SUS のグラフだけ出典に無い区分になっていた点、裏づけの取れない記述を落とす作業の中で /rewind に未確認の説明を足していた点など。あわせて low リスク層の未確定な主張の処理漏れを埋め、本文だけ直して Quiz や図が古いまま残っていた箇所を揃えた。",
    category: "fix",
    link: "/devflow/agile/kanban",
  },
  {
    id: "2026-08-16-cmux-reverified",
    date: "2026-08-16",
    title: "cmux のページを実機 0.64.20 で照合し直した",
    description:
      "Claude Code の hook は cmux の Claude ラッパーが自動注入する方式に変わっており、cmux claude-hook コマンドは無くなっていた。~/.claude/settings.json を手で編集する手順を載せていたので削除し、他のエージェント向けの cmux hooks setup / <agent> install に置き換えた。分割やワークスペース選択のショートカット、ビルトインブラウザの操作、ライセンス表記（GPL-3.0-or-later）も実機の出力とショートカット定義に合わせて直している。アプリ未起動で確認できない UI の挙動は断定を外した。",
    category: "fix",
    link: "/claude-code/cmux/cmux-setup",
  },
  {
    id: "2026-08-16-responsive-breakpoints-source",
    date: "2026-08-16",
    title: "ワイヤーフレームのブレークポイントに、どの体系の値かを明記した",
    description:
      "区切りの値は CSS の仕様が定めているものではなく、フレームワークごとに異なる。掲載していた 768px / 1024px は Tailwind CSS の md（48rem）と lg（64rem）に一致するため、公式ドキュメントを出典として明示し、Bootstrap は別の値を採ることも添えた。",
    category: "update",
    link: "/ux-design/ia-wireframe/wireframe",
  },
  {
    id: "2026-08-16-drop-unsourced-claims",
    date: "2026-08-16",
    title: "裏づけの取れなかった主張を本文から落とした",
    description:
      "一次情報に当たっても確認できなかった記述を、断定を弱めるのではなく落とす方針で整理した。推測で埋めた一文は読者から見て確認済みの記述と区別が付かないためで、「一般に」「多くの場合」で薄めて残す書き方は採っていない。落としたのは「最も広く使われている」といった普及度や最上級の主張、原典に到達できなかった年号や分類、現行ドキュメントに記載のない UI 操作など。代わりに、出典で確認できる範囲だけを残している。",
    category: "update",
    link: "/ux-design/research/user-research",
  },
  {
    id: "2026-08-16-low-risk-audit",
    date: "2026-08-16",
    title: "残っていた low リスクの主張も照合し、コードの期待出力の誤りを直した",
    description:
      "high・medium に続いて low リスク 121 件を一次情報と照合した。コードを実行して確認した結果、決定木の精度は 0.97 ではなく 0.93、np.std の出力は 5.85 ではなく 5.885575587824865 と、掲載していた期待出力が再現しないものが見つかった。nano は Ctrl+X → Y のあとファイル名確認の Enter を押すまで保存されない点、macOS の Cursor はバージョン情報が Help メニューに出ない点も実機で確かめて直している。",
    category: "fix",
    link: "/ai-ml/ml-fundamentals/supervised",
  },
  {
    id: "2026-08-16-git-snapshot-model",
    date: "2026-08-16",
    title: "Git マニュアルの「差分を保存する」という説明を訂正した",
    description:
      "コミットはスナップショットであり、ブランチはコミットを指す軽量なポインタである、という Pro Git の記述に合わせて 3 ページを直した。引数なしの git diff が指すのは作業ツリーとインデックスの差分で、直前のコミットとの差分ではない点も併せて明記している。user.name / user.email を設定しなくても commit 自体は成功し、ホスト名から推測した値が記録されることも実機で確認して反映した。",
    category: "fix",
    link: "/git/workflow/branch",
  },
  {
    id: "2026-08-16-react-measured-values",
    date: "2026-08-16",
    title: "React マニュアルの数値・挙動の記述を実測値に合わせた",
    description:
      "React.memo の比較は === ではなく Object.is、Server Component と Client Component の間で関数を渡せる向きが逆、といった挙動の誤りを直した。lodash と moment のサイズは minified 値を gzip として書いていたので両方を併記し、placeholder のコントラストはエンジンごとに異なる実測値（WebKit 2.35:1、Chromium / Firefox 4.61:1）に置き換えている。Tailwind v4 の sr-only、section が region になる条件、flex の折り返し条件も現行仕様に合わせた。",
    category: "fix",
    link: "/react/hooks-deep/memo-callback",
  },
  {
    id: "2026-08-16-claude-code-verified-behavior",
    date: "2026-08-16",
    title: "Claude Code マニュアルのコマンド仕様を実機で確認して更新した",
    description:
      "実機 2.1.233 で確認し、/doctor の f キー（v2.1.205 より前の挙動）、/fork を /branch のエイリアスとする記述、サブエージェント起動を Task ツールとする記述を現行仕様に直した。MCP のツールが deferred として登録される条件について、MCPSetup と MCPPractical が別のことを書いていた食い違いも解消している。",
    category: "fix",
    link: "/claude-code/reference/claude-cheatsheet",
  },
  {
    id: "2026-08-16-infra-devflow-versioned-values",
    date: "2026-08-16",
    title: "インフラ / 開発フローの版で変わる値に、どの版かを明記した",
    description:
      "DORA の Four Keys は 2024 年に deployment rework rate が加わって 5 指標になっているため、指標数とベンチマークの数値を 2024 年版で取り直した。Design Tokens は W3C 形式ではなく DTCG 形式、WinterCG は WinterTC への改称、ADR の原典は Title を含む 5 項目、という帰属と名称の誤りも直している。Lambda の課金対象、S3 バケット名の一意性の範囲、Glacier の 3 クラスも公式の記述に合わせた。",
    category: "fix",
    link: "/devflow/devops/dora",
  },
  {
    id: "2026-08-16-api-license-and-standards",
    date: "2026-08-16",
    title: "API / AI・ML マニュアルの標準化状況とライセンス表記を実態に合わせた",
    description:
      "Idempotency-Key の IETF ドラフトは 2026-04-18 に期限切れでアーカイブ済みのため「標準化を進めている」という現在形の記述を改めた。Llama は Meta 独自のコミュニティライセンスで公開されたオープンウェイトであってオープンソースではない、TensorFlow 2 は Eager 実行が既定、PATCH は RFC 5789 が安全でも冪等でもないと明記している、といった点を直している。",
    category: "fix",
    link: "/api/rest-design/idempotency",
  },
  {
    id: "2026-08-16-medium-claim-audit",
    date: "2026-08-16",
    title: "medium リスクの主張 933 件を一次情報と照合し、142 件を修正した",
    description:
      "高リスク 466 件に続いて、残る medium 933 件を一次情報と照合した。CONFIRMED 695 / REFUTED 149 / UNDETERMINED 89 で、反証率は高リスクの半分だが件数はほぼ同じだった。判定に書いた引用が原文に実在するかを機械照合する検査も追加し、pnpm check:verdicts で回せるようにしている。判定の全記録は docs/audits/2026-08-16-medium-verdicts.json にある。",
    category: "fix",
    link: "/git/workflow/branch",
  },
  {
    id: "2026-08-16-claim-audit",
    date: "2026-08-16",
    title: "全 342 ページの事実主張を一次情報と照合し、152 件を修正した",
    description:
      "外部の一次情報で真偽が確定する主張を全ページから抽出し、高リスクに分類した 466 件をベンダー公式ドキュメント・仕様書・公式リポジトリと照合した。3 分の 1 にあたる 152 件が食い違っており、削除済み API を使ったコード例、デフォルト値が逆の説明、古くなった設定キー名などを修正した。一次情報に当たっても確定しなかった 34 件は本文から削除している。判定の全記録は docs/audits/2026-08-16-claim-audit.md にある。",
    category: "fix",
    link: "/claude-code/multi-ai/agent-docs",
  },
  {
    id: "2026-08-16-design-md-spec",
    date: "2026-08-16",
    title: "Google Labs の DESIGN.md を扱うページを追加",
    description:
      "Stitch から切り出されたビジュアルアイデンティティ記述フォーマットを、公式仕様と @google/design.md@0.4.0 の実挙動で解説した。8 セクションの順序制約、コンポーネントに書ける 8 プロパティ、11 個の lint ルールに加え、クォートしない数値が lint 無警告・exit 0 のまま export から消える挙動を再現手順つきで載せている。",
    category: "feature",
    link: "/claude-code/multi-ai/design-md",
  },
  {
    id: "2026-08-16-agent-docs-rename",
    date: "2026-08-16",
    title: "3 層ドキュメントの第 3 層を ARCHITECTURE.md に改め、公式記述で裏を取り直した",
    description:
      "DESIGN.md は Google Labs の公開フォーマット名として実在し内容も別物のため、アーキテクチャ決定記録の層を ARCHITECTURE.md に改名した。あわせて「Claude Code は AGENTS.md を自動では読まない」「@import ではコンテキストは減らない」「compact 後の再読込指示は不要」の 3 点を公式ドキュメントの記述に沿って訂正している。",
    category: "fix",
    link: "/claude-code/multi-ai/agent-docs",
  },
  {
    id: "2026-08-11-git-slack-notifications",
    date: "2026-08-11",
    title: "Git 編のフロー自動化に「Slack 通知連携」ページを追加",
    description:
      "GitHub 公式 Slack アプリの購読コマンドとフィルタを、既定で有効なイベント（issues / pulls / commits / releases / deployments）と無効なイベント（reviews / comments / branches / workflows / discussions）の区別まで含めて整理した。開発・QA・PM の役割別チャンネル設定例に加え、チートシートに出回っている -label 除外や /github mute が公式アプリには存在しないことも明示している。",
    category: "feature",
    link: "/git/flow-automation/notifications",
  },
  {
    id: "2026-07-26-manual-brand-color-contrast",
    date: "2026-07-26",
    title: "マニュアル別ブランドカラーのコントラストを全 8 マニュアル × 3 テーマで是正",
    description:
      "マニュアルごとに変わる primary 色が、ステップ番号バッジ（bg-primary/20 に text-primary）などの自己色ティントの上で WCAG AA 4.5:1 に届かない箇所があった。ティントの上限を bg-primary/10 に揃え、届かなかった 7 トークンを色相を保ったまま調整した。あわせて本文中のリンクを hover 時だけの下線から常時下線に変更し、色に依存せずリンクと分かるようにした。",
    category: "fix",
    link: "/ux-design/for-designers/design-tokens-for-designers",
  },
  {
    id: "2026-07-24-react-testing-overview",
    date: "2026-07-24",
    title: "React 編に「テスト戦略」セクションを新設（テストの全体像）",
    description:
      "テストを特定フレームワークに依存しない実践として学ぶ新セクションの入口。テストピラミッド（単体 / 統合 / E2E）と「振る舞いをテストする（実装詳細に依存しない）」という原則を軸に、なぜテストが移植可能なスキルになるのかを整理した。このアプリ自身がロジックと E2E は持つがコンポーネントテストは持たない、という現状の判断も題材にしている。",
    category: "feature",
    link: "/react/testing/overview",
  },
  {
    id: "2026-07-24-react-testing-vitest-unit",
    date: "2026-07-24",
    title: "テスト戦略編に「Vitest で単体テスト」ページを追加",
    description:
      "純粋関数を対象にした単体テストの基本（describe / it / expect、AAA パターン、カバレッジ）を、このリポジトリ自身の lib/*.test.ts を実例に解説。Vitest は React を必要とせず任意の TS/JS に対して走る、という非依存性を前面に置いた。",
    category: "feature",
    link: "/react/testing/vitest-unit",
  },
  {
    id: "2026-07-24-react-testing-rtl-components",
    date: "2026-07-24",
    title: "テスト戦略編に「React コンポーネントのテスト（RTL）」ページを追加",
    description:
      "React Testing Library を、テスト戦略の中で唯一の React 結合点として扱う。getByRole などアクセシブルなクエリで「実装ではなくユーザーに見える振る舞い」を検証する RTL の思想そのものが、疎結合なテストの具体例になることを示した。",
    category: "feature",
    link: "/react/testing/rtl-components",
  },
  {
    id: "2026-07-24-react-testing-playwright-e2e",
    date: "2026-07-24",
    title: "テスト戦略編に「Playwright で E2E テスト」ページを追加",
    description:
      "ブラウザを実際に操作する E2E テストを、フレームワーク非依存の手法として解説。このリポジトリの e2e/*.spec.ts と axe-core による a11y 自動チェックを実例に扱い、E2E は現状 CI に組み込まれていない点も明示した。",
    category: "feature",
    link: "/react/testing/playwright-e2e",
  },
  {
    id: "2026-07-24-react-testing-snapshot-visual",
    date: "2026-07-24",
    title: "テスト戦略編に「スナップショットとビジュアルリグレッション」ページを追加",
    description:
      "Vitest の toMatchSnapshot と Playwright の toHaveScreenshot、そして Storybook + Chromatic によるビジュアルリグレッションを整理。スナップショットが陳腐化しやすい性質を踏まえ「いつ使い、いつ使わないか」の判断軸を中心に据えた。",
    category: "feature",
    link: "/react/testing/snapshot-visual",
  },
  {
    id: "2026-07-23-git-actions-secrets-permissions",
    date: "2026-07-23",
    title: "GitHub Actions 編に「トークン・シークレット・権限の実務」ページを追加",
    description:
      "初学者が最も詰まる認証・権限まわりを 1 枚に集約。どの認証（SSH / HTTPS+PAT / gh / GITHUB_TOKEN / PAT / GitHub App / OIDC）をいつ使うかの全体地図、Fine-grained PAT の発行手順、シークレットの登録とスコープ（repository / environment / organization、Dependabot は別枠）、GITHUB_TOKEN の最小権限、そして 403・HTTPS のパスワード・fork の secret・期限切れなどのよくあるハマり集をまとめた。シークレット利用ページの手前に配置。",
    category: "feature",
    link: "/git/github-actions/secrets-permissions",
  },
  {
    id: "2026-07-23-git-flow-issue-pr-templates",
    date: "2026-07-23",
    title: "Git フロー自動化編に「Issue / PR テンプレート」ページを追加",
    description:
      "開発フロー自動化とガバナンス編の最初に、Issue と PR の入口を標準化するテンプレートの解説ページを追加。Issue Forms（YAML）による必須入力・ドロップダウン、config.yml での白紙起票の無効化、PULL_REQUEST_TEMPLATE.md のチェックリスト設計を、このリポジトリ自身の .github 設定を実例として扱う。ラベル自動化やアサインの前提となる「入口の型」を最初に学べる。",
    category: "feature",
    link: "/git/flow-automation/templates",
  },
  {
    id: "2026-07-21-github-actions-reference",
    date: "2026-07-21",
    title: "GitHub Actions リファレンス（パラメータ一覧）ページを追加",
    description:
      "トリガーイベント（on）・コンテキスト・式の関数・よく使う公式アクション・permissions スコープ・ランナーラベルと課金倍率・gh CLI コマンドを、検索して当てはめる早見表としてまとめた実践リファレンスを GitHub Actions / CI/CD 編の最後に追加。読み終えると Git フローの中級者として日常的に参照できる一冊になる。",
    category: "feature",
    link: "/git/github-actions/reference",
  },
  {
    id: "2026-07-21-git-flow-automation-section",
    date: "2026-07-21",
    title: "Git マニュアルに「開発フロー自動化とガバナンス」編を新設（全6ページ）",
    description:
      "GitHub を中心にした Git フロー全体のエコシステム設計を、「なぜ自動化するのか」という背景から解説。自動テストと自動修正（整形・Dependabot・CodeQL・AI 修正）、ラベルと分類の自動化、CODEOWNERS によるアサインとレビューの自動割り当て、GitHub Projects 連携、そして意図せぬマージを防ぐマージガバナンス（ブランチ保護 / Ruleset・自己承認防止・auto-merge）までを6ページで扱う。CI/CD 編に続く実践編として、各ページにコーディングチャレンジ・クイズ・参照リンクを備える。",
    category: "feature",
    link: "/git/flow-automation/why",
  },
  {
    id: "2026-07-21-github-actions-cicd-section",
    date: "2026-07-21",
    title: "Git マニュアルに「GitHub Actions / CI/CD」編を新設（全7ページ）",
    description:
      "最初のワークフロー YAML から、トリガー・ジョブ制御、Node/React の CI パイプライン、シークレットと環境・デプロイ（CD）、再利用ワークフローと最適化・トラブルシュート、パラメータ一覧リファレンスまでを、YAML を書きながら一通り体験できる7ページを追加。各ページに config/terminal プレビュー付きのコーディングチャレンジとクイズ、公式ドキュメントへの参照リンクを備える。",
    category: "feature",
    link: "/git/github-actions/intro",
  },
  {
    id: "2026-07-05-preview-dark-contrast-fix",
    date: "2026-07-05",
    title: "ライブプレビューのダークテーマ表示崩れを全ページ一括修正",
    description:
      "プレビュー内で固定色の文字とテーマ連動の背景（またはその逆）が混在し、ダークテーマで文字が背景に沈んで読めなくなる箇所を、React マニュアル全体で洗い出して修正した。MUI カスタマイズ・状態管理・アクセシビリティ・Storybook・CSS 設計・コンポーネント駆動開発など 20 ページ以上のプレビューが、ライト／ダーク双方で正しく読めるようになった。",
    category: "fix",
    link: "/react/mui/customization",
  },
  {
    id: "2026-07-04-mui-live-previews",
    date: "2026-07-04",
    title: "MUI マニュアルの UI 例をすべてライブプレビュー化（デザイナー向け）",
    description:
      "静的なコードだけでは UI が見えずデザイナーに伝わらないという指摘を受け、Grid・Stack・TextField・Select・Snackbar・Dialog・AppBar・Drawer・ダッシュボードなどのコンポーネント例を、実際に描画される（そして Snackbar / Dialog / Drawer はクリックで開く）ライブプレビューに置き換えた。コードを読まなくても完成形の UI と挙動を確認できる。",
    category: "update",
    link: "/react/mui/components",
  },
  {
    id: "2026-07-03-ai-coding-agents-section",
    date: "2026-07-03",
    title: "「AI コーディングエージェント」セクションを新設（Gemini CLI / Codex / Copilot / Amazon Q）",
    description:
      "Claude Code 以外の主要 AI コーディングツール 4 つと、ユースケース別の選び方・使い分けを解説する 5 ページを追加。各ページは公式ドキュメントの一次情報のみを根拠に、インストール手順・料金体系・Claude Code との特性の違いを扱う。",
    category: "feature",
    link: "/claude-code/ai-coding-agents/choosing-tools",
  },
  {
    id: "2026-07-03-designer-tokens-section",
    date: "2026-07-03",
    title: "デザイナー向け「トークンとコンポーネント」セクションを新設",
    description:
      "コードを書いたことがないデザイナーを対象に、デザイントークン入門・コンポーネント思考・AI 時代のデザイン共通言語の 3 ページを UX デザインマニュアルに追加。Figma Variables との対応や、トークン語彙で AI に指示するプロンプトの書き方まで扱う。",
    category: "feature",
    link: "/ux-design/for-designers/design-tokens-for-designers",
  },
  {
    id: "2026-07-03-claude-code-fact-check",
    date: "2026-07-03",
    title: "Claude Code ガイドを公式ドキュメントと全面照合",
    description:
      "Claude Code 関連 13 ページを公式リファレンス 15 ページと突き合わせ、廃止済み機能（.claudeignore、claude config set 等）や誤った記述（thinking トークンの課金、スラッシュコマンドのプレフィックス、MCP スコープの保存先等）を現行仕様に修正した。",
    category: "fix",
    link: "/claude-code/claude-intro/claude-code-intro",
  },
  {
    id: "2026-07-03-tmux-section-retired",
    date: "2026-07-03",
    title: "tmux セクションを終了し、AI エージェント中心の構成に再編",
    description:
      "Claude Code & 開発環境マニュアルから tmux 関連 17 ページを削除し、AI コーディングエージェントの比較・使い分けに紙面を再配分した。旧 URL は自動的にマニュアルトップへリダイレクトされる。",
    category: "release",
    link: "/claude-code",
  },
  {
    id: "2026-07-03-a11y-and-preview-hardening",
    date: "2026-07-03",
    title: "アクセシビリティ改善とプレビュー基盤の安定化",
    description:
      "axe-core による自動検査を導入し、コードエディタのラベル・コントラスト不足（muted-foreground トークン等）・キーボード操作の問題を修正。ライブプレビューのライブラリ読み込みを CDN 依存からセルフホストに切り替え、オフラインや社内ネットワークでも安定動作するようにした。",
    category: "update",
    link: "/react/accessibility/semantic-aria",
  },
  {
    id: "2026-07-03-live-preview-real-libraries",
    date: "2026-07-03",
    title: "ライブプレビューが MUI / Tailwind / styled-components / Emotion の実ライブラリで動作するように",
    description:
      "プレビュー基盤を拡張し、コード例が対象ライブラリ本体（CDN 版）をブラウザ内で実行するようになった。これまで見た目をインライン CSS で再現していた例はすべて実コードに置き換え、掲載コードをそのままコピーして実プロジェクトで使える状態にした。",
    category: "release",
    link: "/react/mui/intro",
  },
  {
    id: "2026-07-03-mui-pages-real-code",
    date: "2026-07-03",
    title: "MUI マニュアルのコード例を実 MUI コンポーネントに刷新",
    description:
      "MUI 入門・コンポーネント活用・テーマカスタマイズの全ライブプレビューを、実際の Button / Typography / Alert / Tabs / Card / createTheme を使うコードに書き換えた。リップルエフェクトやテーマ切替など MUI 本来の挙動をプレビューで確認できる。",
    category: "update",
    link: "/react/mui/intro",
  },
  {
    id: "2026-07-03-tailwind-pages-real-classes",
    date: "2026-07-03",
    title: "Tailwind CSS マニュアルのコード例を実ユーティリティクラスに刷新",
    description:
      "Tailwind 入門・レスポンシブとダークモード・shadcn/ui の全ライブプレビューを、実際にコンパイルされる Tailwind クラスベースのコードに書き換えた。dark: バリアントやレスポンシブの切り替わりを実挙動で確認できる。",
    category: "update",
    link: "/react/tailwind/intro",
  },
  {
    id: "2026-07-03-css-in-js-pages-real-code",
    date: "2026-07-03",
    title: "styled-components / Emotion / CSS Modules ページの正確性を改善",
    description:
      "styled-components と Emotion のライブプレビューを実ライブラリで動作させ、css prop や transient props の実挙動を確認できるようにした。ビルド時変換が必要な CSS Modules は、プレビューの制約を明示する正確な説明に改めた。",
    category: "fix",
    link: "/react/css-basics/styled-components",
  },
  {
    id: "2026-06-27-infra-devflow-visuals-handson",
    date: "2026-06-27",
    title: "インフラ / 開発フロー全ページに図解とハンズオンを追加",
    description:
      "バックエンド/インフラ/DevOps と 開発フロー/DesignOps の全 54 ページに、Mermaid による図解（構成図・フロー・シーケンス・ER 図・gitGraph）と、書いて学べるハンズオン（CLI・設定ファイル・SQL・ADR・ユーザーストーリー・ポストモーテム等）を追加。読むだけでなく、見て・手を動かして理解できる教材に強化した。",
    category: "update",
    link: "/infra",
  },
  {
    id: "2026-06-27-infra-aws-section",
    date: "2026-06-27",
    title: "インフラマニュアルに「AWS 実践入門」セクションを追加",
    description:
      "バックエンド / インフラ / DevOps マニュアルに AWS の実践セクション（7 ページ）を追加。主要サービスの全体像・アカウント設計と IAM・ネットワークと VPC・コンピュート（EC2 / ECS / Lambda）・ストレージと配信（S3 / CloudFront）・データベース（RDS / Aurora / DynamoDB）・コスト管理と Well-Architected まで、代表的なハイパースケーラーを地図として学べる。",
    category: "update",
    link: "/infra/aws/overview",
  },
  {
    id: "2026-06-27-infra-devops-manual",
    date: "2026-06-27",
    title: "バックエンド / インフラ / DevOps マニュアルを新設",
    description:
      "フロントの先にあるインフラ領域を扱う独立マニュアル（9 セクション / 27 ページ）を追加。クラウドの全体像・Vercel / Netlify / Cloudflare のホスティング・CDN とエッジ・Supabase / Firebase（BaaS）・PostgreSQL / ORM / サーバーレス DB・BFF と認証・CI/CD / IaC / コンテナ・可観測性と SRE まで通しで学べる。",
    category: "feature",
    link: "/infra",
  },
  {
    id: "2026-06-27-devflow-designops-manual",
    date: "2026-06-27",
    title: "開発フロー / チーム / DesignOps マニュアルを新設",
    description:
      "チーム開発の進め方を扱う独立マニュアル（7 セクション / 21 ページ）を追加。アジャイル・スクラム・カンバン・バックログと見積もり・DevOps 文化と DORA メトリクス・ブランチ戦略・コードレビューと PR 運用・DesignOps とデザインレビュー・ふりかえりとインシデント対応まで体系的に学べる。",
    category: "feature",
    link: "/devflow",
  },
  {
    id: "2026-06-21-vue-nuxt-manual",
    date: "2026-06-21",
    title: "Vue 3 / Nuxt マニュアルを新設",
    description:
      "React マニュアルと並ぶ独立マニュアルとして Vue 3 / Nuxt 入門（8 セクション / 22 ページ）を追加。Vue の基礎・Composition API・Pinia・Vue Router・Nuxt 4・server/api・SSR/SSG/ISR・デプロイ・Vue 3.5 の最新機能まで実践的に学べる。",
    category: "feature",
    link: "/vue",
  },
  {
    id: "2026-06-20-api-data-modeling",
    date: "2026-06-20",
    title: "API マニュアルにデータモデリング・設計フロー編を追加",
    description:
      "ER図・モデル定義・要件からモデル/API への基本的な設計フローを扱う新セクション（4 ページ）を追加。エンティティとリレーション・正規化・要件→概念/論理/物理モデル→API リソース設計の流れを、実践例つきで学べる。",
    category: "feature",
    link: "/api/data-modeling/er-diagram",
  },
  {
    id: "2026-06-20-api-quickstart",
    date: "2026-06-20",
    title: "API マニュアルに FE 向けクイックスタートを追加",
    description:
      "バックエンドやデータベースが苦手なフロントエンドエンジニアが、現場で急いで API 設計・連携を学ぶための「要点を絞った一貫した学習フロー」を追加。最小限の BE/DB メンタルモデルと、最短ルートの読む順序を示す。",
    category: "feature",
    link: "/api/quickstart",
  },
  {
    id: "2026-06-20-api-design-manual",
    date: "2026-06-20",
    title: "API 設計 / OpenAPI 入門マニュアルを新設",
    description:
      "REST API 設計・OpenAPI/Swagger・API 検証をゼロから学ぶ独立マニュアル（9 セクション / 36 ページ）を追加。リソース設計・ステータスコード・エラー設計・HTTP キャッシュ・べき等キー・スキーマファースト・レート制限・Webhooks・契約テスト・Spectral Lint・認証認可・可観測性・デバッグ/GUI ツール・BE/FE 協業・デザイン(情報設計)連携・React/Next/Vue/Nuxt 実践まで体系的に扱う。",
    category: "feature",
    link: "/api",
  },
  {
    id: "2026-04-27-announcements-page",
    date: "2026-04-27",
    title: "お知らせ全件ページを追加",
    description:
      "TOP の「最新のお知らせ」からジャンプできる /announcements を新設。カテゴリフィルタと年月別グルーピングで過去の更新履歴を体系的に閲覧できる。",
    category: "feature",
    link: "/announcements",
  },
  {
    id: "2026-04-27-cmux-fact-check",
    date: "2026-04-27",
    title: "cmux 教材を実機検証で更新",
    description:
      "全 5 ページに VerifiedBox（バージョン・検証日）を追加。settings.json 改変の副作用警告と browser API の脅威モデル TL;DR、期待出力ブロックも追加。",
    category: "update",
    link: "/claude-code/cmux/cmux-setup",
  },
  {
    id: "2026-04-26-cmux-pages-added",
    date: "2026-04-26",
    title: "cmux 教材を 5 ページ追加",
    description:
      "Intro / Setup / AgentTeams / BrowserAPI / Worktrees。ターミナル環境の使い分け、Claude Code との連携、git worktree との組み合わせを扱う。",
    category: "feature",
    link: "/claude-code/cmux/cmux-intro",
  },
  {
    id: "2026-04-26-harness-engineering",
    date: "2026-04-26",
    title: "ハーネスエンジニアリングのページを追加",
    description:
      "Claude Code を支える「ハーネス」の概念と設計指針。コンテキストエンジニアリング・DESIGN.md と合わせて 3 ページ追加。",
    category: "feature",
    link: "/claude-code/best-practices/harness-engineering",
  },
  {
    id: "2026-04-26-context-engineering",
    date: "2026-04-26",
    title: "コンテキストエンジニアリングのページを追加",
    description:
      "AGENTS.md / CLAUDE.md / プロンプト設計の使い分け、コンテキスト圧縮の判断軸を整理。",
    category: "feature",
    link: "/claude-code/claude-core/context-engineering",
  },
  {
    id: "2026-04-26-design-md",
    date: "2026-04-26",
    title: "CLAUDE.md / AGENTS.md / DESIGN.md の整理",
    description:
      "3 つのマークダウン設計ファイルの責務分担と Multi-AI 環境での使い分けを解説。",
    category: "feature",
    link: "/claude-code/multi-ai/design-md",
  },
];
