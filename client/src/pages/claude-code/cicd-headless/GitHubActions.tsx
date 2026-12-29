import { GitBranch, Settings, Shield, Workflow, Zap, Tag } from 'lucide-react';
import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import PageNavigation from '@/components/PageNavigation';
import BookmarkButton from '@/components/BookmarkButton';
import StepIndicator from '@/components/StepIndicator';
import SectionBadge from '@/components/SectionBadge';
import CodingChallenge from '@/components/CodingChallenge';

export default function GitHubActions() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="flex justify-between items-center mb-4">
          <StepIndicator />
          <BookmarkButton />
        </div>

        <div className="mt-8 mb-12">
          <SectionBadge />
          <h1 className="text-4xl md:text-5xl font-extrabold mb-6 tracking-tight">
            GitHub Actions 連携
          </h1>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed font-medium">
            Claude Code を GitHub Actions に組み込み、PR の自動レビュー・Issue 対応・CI パイプラインでの AI 活用を実現する。
          </p>
        </div>

        <div className="space-y-12 mt-8">
          {/* claude-code-action の概要 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Workflow className="text-[var(--claude-primary)]" />
              claude-code-action の概要
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              <code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">anthropics/claude-code-action@v1</code> は、GitHub Actions 上で Claude Code を実行するための公式アクションです。PR へのコードレビュー、Issue の自動分析・実装、PR コメントを介した対話的な操作を可能にします。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {[
                { label: 'PR レビュー', desc: 'プルリクエストの差分を分析し、改善点やバグの可能性をコメントとして投稿' },
                { label: 'Issue対応', desc: 'Issueの内容を読み取って修正し、ブランチへpushする。既定では、PRの作成画面へのリンクをコメントに載せる' },
                { label: '対話的操作', desc: 'PR コメントで @claude にメンションすると、追加の修正や説明を依頼できる' },
              ].map(item => (
                <div key={item.label} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <h4 className="font-bold text-sm text-[var(--claude-primary)] mb-2">{item.label}</h4>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* セットアップ手順 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Settings className="text-[var(--claude-primary)]" />
              セットアップ手順
            </h2>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold mb-3">近道: /install-github-app</h3>
                <p className="leading-relaxed mb-4 text-muted-foreground">
                  リポジトリの管理者権限とGitHub CLI（<code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">gh auth login</code>済み）があれば、Claude Codeの中で<code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">/install-github-app</code>を実行すると、下の1〜3を案内に沿って済ませられます。最後に、ワークフローを追加するPRを作成し、マージすると動き始めます。手で設定するときは、次の順に進めます。
                </p>
                <h3 className="text-xl font-bold mb-3">1. Claude GitHub Appのインストール</h3>
                <p className="leading-relaxed text-muted-foreground">
                  <a href="https://github.com/apps/claude" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">Claude GitHub App</a>を対象のリポジトリに入れます。アクションは、このAppの権限でコメントを書き、ブランチへpushします。
                </p>
              </div>

              <div>
                <h3 className="text-xl font-bold mb-3">2. 認証情報の登録</h3>
                <p className="leading-relaxed mb-4 text-muted-foreground">
                  リポジトリのSettings → Secrets and variables → Actionsに<code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">ANTHROPIC_API_KEY</code>を追加します。Claudeの有料プランで動かす場合は、手元で<code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">claude setup-token</code>を実行して得たトークンを<code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">CLAUDE_CODE_OAUTH_TOKEN</code>として登録し、ワークフローでは<code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">claude_code_oauth_token</code>に渡します。
                </p>
              </div>

              <div>
                <h3 className="text-xl font-bold mb-3">3. ワークフローファイルの作成</h3>
                <p className="leading-relaxed mb-4 text-muted-foreground">
                  <code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">.github/workflows/claude.yml</code>を作成します。これは、呼びかけに応じて動く設定です。PRを開いたときの自動レビューは<code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">prompt</code>が要るので、後の「実践パターン」のように別のファイルに分けます。
                </p>
                <CodeBlock language="yaml" code={`name: Claude Code
on:
  issue_comment:
    types: [created]
  pull_request_review_comment:
    types: [created]
  issues:
    types: [opened, labeled]

jobs:
  claude:
    # コメントかIssueの本文の@claude、またはclaudeラベルで動く
    if: |
      contains(github.event.comment.body, '@claude') ||
      (github.event.action == 'opened' &&
       contains(github.event.issue.body, '@claude')) ||
      (github.event.action == 'labeled' &&
       github.event.label.name == 'claude')
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
      issues: write
      id-token: write
      actions: read
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 1
      - uses: anthropics/claude-code-action@v1
        with:
          anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}`} />
              </div>
            </div>
          </section>

          {/* トリガーイベント */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Zap className="text-[var(--claude-primary)]" />
              トリガーイベント
            </h2>

            <div className="space-y-6">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-2">issue_comment — @claude メンション</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  IssueやPRのコメントで<code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">@claude</code> にメンションすると、Claudeがコメント内容に応じた処理（コードレビュー、修正、説明など）を実行します。
                </p>
                <CodeBlock language="yaml" code={`on:
  issue_comment:
    types: [created]

# if 条件で @claude メンションのみにフィルタ
if: |
  contains(github.event.comment.body, '@claude')`} />
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-2">pull_request — 自動レビュー</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  PRのオープンや更新時に自動でコードレビューを実行します。<code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">prompt</code>が無いと、アクションは@claudeの呼びかけを待つだけで何もしません。結果をPRに残すには、コメントする指示と、そのためのツールの許可も書きます。
                </p>
                <CodeBlock language="yaml" code={`on:
  pull_request:
    types: [opened, synchronize]

steps:
  - uses: actions/checkout@v7
    with:
      fetch-depth: 1
  - uses: anthropics/claude-code-action@v1
    with:
      anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}
      prompt: |
        PR #\${{ github.event.pull_request.number }}の差分をレビューし、
        結果を\`gh pr comment\`でPRに投稿してください。
      claude_args: |
        --allowedTools "Bash(gh pr diff:*),Bash(gh pr view:*),Bash(gh pr comment:*)"`} />
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-2">issues — Issue の自動対応</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Issueの本文に@claudeと書いて開くか、ラベルを付けると、内容を読んで修正し、ブランチへpushします。ラベルの名前は<code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">label_trigger</code>で変えられ、既定は<code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">claude</code>です。
                </p>
                <CodeBlock language="yaml" code={`on:
  issues:
    types: [labeled]

# claudeラベルが付いたときだけ動かす
if: github.event.label.name == 'claude'`} />
              </div>
            </div>
          </section>

          {/* 主要パラメータ */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Tag className="text-[var(--claude-primary)]" />
              主要パラメータ
            </h2>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">パラメータ</th>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">説明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[
                    ['anthropic_api_key', 'Anthropic API キー（直接 API を使う場合に指定。Bedrock / Vertex / Foundry 経由なら不要）'],
                    ['claude_code_oauth_token', 'Claudeの有料プランで認証するときのトークン（claude setup-tokenで作る）。APIキーの代わりに指定する'],
                    ['label_trigger', 'Issueに付けると動き出すラベルの名前。既定はclaude'],
                    ['prompt', '直接プロンプトを指定して実行（レビュー指示など）。指定すると automation モードで即時実行される'],
                    ['claude_args', 'Claude Code CLI へ渡す引数を複数行で指定（--max-turns / --model / --allowedTools / --disallowedTools / --append-system-prompt / --mcp-config など）'],
                    ['settings', '環境変数や設定を JSON で指定'],
                    ['track_progress', '進捗コメント付きの tag モードで実行する'],
                    ['use_bedrock / use_vertex / use_foundry', 'Amazon Bedrock / Google CloudのAgent Platform（旧Vertex AI） / Microsoft Foundryを利用する'],
                  ].map(([param, desc]) => (
                    <tr key={param} className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-[var(--claude-primary)] whitespace-nowrap">{param}</td>
                      <td className="px-4 py-3 text-muted-foreground">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <InfoBox type="info" title="prompt と claude_args">
              <code>prompt</code> を指定すると、Issue/PR の内容とは別にプロンプトを直接渡せます。自動レビューなど定型処理に活用できます。細かい実行条件は <code>claude_args</code> に CLI 引数の形でまとめます。
            </InfoBox>

            <InfoBox type="warning" title="v0 系パラメータからの移行">
              <code>direct_prompt</code> / <code>custom_instructions</code> / <code>max_turns</code> / <code>allowed_tools</code> / <code>disallowed_tools</code> / <code>timeout_minutes</code> は v1 の <code>action.yml</code> には存在しません。置き換え先は次の通りです。
              <ul className="mt-2 space-y-1 text-sm list-disc pl-5">
                <li><code>direct_prompt</code> → <code>prompt</code></li>
                <li><code>custom_instructions</code> → <code>claude_args: --append-system-prompt</code></li>
                <li><code>max_turns</code> → <code>claude_args: --max-turns</code></li>
                <li><code>allowed_tools</code> → <code>claude_args: --allowedTools</code></li>
                <li><code>disallowed_tools</code> → <code>claude_args: --disallowedTools</code></li>
                <li><code>timeout_minutes</code> → ジョブレベルの <code>timeout-minutes</code></li>
              </ul>
            </InfoBox>
          </section>

          {/* セキュリティと権限 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Shield className="text-[var(--claude-primary)]" />
              セキュリティと権限
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              GitHub Actions で Claude Code を安全に運用するために、適切な権限設定が重要です。
            </p>

            <div className="space-y-4">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-3">必要な permissions</h3>
                <CodeBlock language="yaml" code={`permissions:
  contents: write       # ブランチへのpush。レビューだけならread
  pull-requests: write  # PRへのコメント投稿
  issues: write         # Issueへのコメント投稿
  id-token: write       # Claude GitHub Appでの認証（既定の方法では必須）
  actions: read         # CIの結果の読み取り`} />
              </div>

              <InfoBox type="warning" title="フォークからのPRとpull_request_target">
                <code>pull_request</code>では、フォークからのPRにシークレットが渡らないため、自動レビューは動きません。<code>pull_request_target</code>はベースブランチのコンテキストで実行され、フォークからのPRでもシークレットにアクセスできます。ただしGitHubは2026年12月2日から、公開リポジトリではこのイベントを既定で止めています。使うにはActionsのイベントポリシーでの許可が要り、フォーク側のコードをチェックアウトして実行しない構成にします。また、アクション自身も既定でフォークからのPRを飛ばします。このときジョブは成功になるので、緑の表示だけを見て「レビュー済み」と判断しないでください。動かすには<code>allow_fork_prs</code>の指定が要ります。
              </InfoBox>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-3">ツール制限による安全性向上</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  <code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">claude_args</code> の <code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">--allowedTools</code> / <code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">--disallowedTools</code> は、役割が違います。前者は確認なしで使えるツールの追加、後者は使用の禁止です。アクションは既定で自動モード（auto mode）で動くため、<code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">--allowedTools</code>に無いツールも、安全性の審査を通れば使われます。承認の要る操作のうち、一覧に無い物を拒否するには、権限モードも指定します。
                </p>
                <CodeBlock language="yaml" code={`# Bashツールを禁止
- uses: anthropics/claude-code-action@v1
  with:
    anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}
    claude_args: |
      --disallowedTools Bash

# promptを使うワークフローで、一覧に無い操作は承認が要れば拒否する
- uses: anthropics/claude-code-action@v1
  with:
    anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}
    prompt: "このリポジトリの設計上の問題を調べてください"
    claude_args: |
      --permission-mode default
      --allowedTools Read,Glob,Grep`} />
              </div>
            </div>
          </section>

          {/* 実践パターン */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <GitBranch className="text-[var(--claude-primary)]" />
              実践パターン
            </h2>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold mb-3">PR 自動レビュー</h3>
                <p className="leading-relaxed mb-4 text-muted-foreground">
                  すべての PR に対して自動レビューを実行し、コメントとして投稿する設定です。
                </p>
                <CodeBlock language="yaml" code={`name: PR Review
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
      id-token: write
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 1
      - uses: anthropics/claude-code-action@v1
        with:
          anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}
          prompt: |
            PR #\${{ github.event.pull_request.number }}の差分をレビューしてください:
            - コードの品質と可読性
            - 潜在的なバグやエッジケース
            - セキュリティ上の懸念
            - テストの充足度
            結果は\`gh pr comment\`でPRに投稿してください。
          claude_args: |
            --max-turns 20
            --allowedTools "Bash(gh pr diff:*),Bash(gh pr view:*),Bash(gh pr comment:*)"`} />
              </div>

              <div>
                <h3 className="text-xl font-bold mb-3">ラベルベースの Issue 対応</h3>
                <p className="leading-relaxed mb-4 text-muted-foreground">
                  <code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">claude</code> ラベルが付いた Issue のみ自動処理するパターンです。
                </p>
                <CodeBlock language="yaml" code={`name: Issue Handler
on:
  issues:
    types: [labeled]

jobs:
  handle:
    if: github.event.label.name == 'claude'
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
      issues: write
      id-token: write
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 1
      - uses: anthropics/claude-code-action@v1
        with:
          anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}
          claude_args: |
            --append-system-prompt "修正は最小限にし、テストを追加してください。コミットメッセージは日本語で書いてください。"`} />
              </div>
            </div>

            <InfoBox type="info" title="ワークフローを書かないレビュー">
              TeamプランとEnterpriseプランでは、<a href="https://code.claude.com/docs/en/code-review" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">Code Review</a>を有効にすると、ワークフローを用意しなくてもPRに自動レビューが付きます。指示、モデル、動かす条件を自分で決めたいときは、このページのワークフローを使います。
            </InfoBox>

            <InfoBox type="info" title="GitLab CI/CD でも利用可能">
              Claude CodeはGitLab CI/CDパイプラインでも利用できます（連携はベータ）。<code>claude -p</code>（パイプモード）をスクリプトステップで呼び出すことで、プラットフォームに依存しない自動化が構築できます。
            </InfoBox>
          </section>
        </div>

        <CodingChallenge
            preview
            previewType="terminal"
            title="GitHub Actions ワークフローを書こう"
            description="Claude Codeのclaude-code-actionを使ったGitHub Actionsワークフローファイルの基本構成をYAMLで書いてください。IssueやPRへのコメントとIssueのラベルで動くトリガーと、GitHub Appでの認証に必要な権限を含めましょう。"
            initialCode={`# .github/workflows/claude.yml\nname: Claude Code\n\non:\n  ___:  # ← ここを埋める（IssueやPRへのコメント）\n    types: [created]\n  issues:\n    types: [opened, labeled]\n\njobs:\n  claude:\n    if: |\n      contains(github.event.comment.body, '@claude') ||\n      (github.event.action == 'opened' &&\n       contains(github.event.issue.body, '@claude')) ||\n      (github.event.action == 'labeled' &&\n       github.event.label.name == 'claude')\n    runs-on: ubuntu-latest\n    permissions:\n      contents: write\n      pull-requests: write\n      issues: write\n      ___: write  # ← ここを埋める（GitHub Appでの認証に使うトークン）\n      actions: read\n    steps:\n      - uses: actions/checkout@v7\n        with:\n          fetch-depth: 1\n      - uses: anthropics/___@v1  # ← ここを埋める\n        with:\n          anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}`}
            answer={`# .github/workflows/claude.yml\nname: Claude Code\n\non:\n  issue_comment:\n    types: [created]\n  issues:\n    types: [opened, labeled]\n\njobs:\n  claude:\n    if: |\n      contains(github.event.comment.body, '@claude') ||\n      (github.event.action == 'opened' &&\n       contains(github.event.issue.body, '@claude')) ||\n      (github.event.action == 'labeled' &&\n       github.event.label.name == 'claude')\n    runs-on: ubuntu-latest\n    permissions:\n      contents: write\n      pull-requests: write\n      issues: write\n      id-token: write\n      actions: read\n    steps:\n      - uses: actions/checkout@v7\n        with:\n          fetch-depth: 1\n      - uses: anthropics/claude-code-action@v1\n        with:\n          anthropic_api_key: \${{ secrets.ANTHROPIC_API_KEY }}`}
            hints={[
              'IssueにもPRにも、会話欄へのコメントで起きるイベントは同じです。名前は、issueとcommentをつなげます',
              'GitHub Appで認証するために、OIDCのトークン（id-token）を発行する権限です。書き忘れると、認証で失敗します',
              'アクションは anthropics/claude-code-action@v1 を使用',
            ]}
            keywords={['issue_comment:', 'id-token: write', 'claude-code-action']}
          />

        <PageNavigation />
      </div>
    </div>
  );
}
