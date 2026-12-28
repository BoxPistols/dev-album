import { ShieldCheck, Lock, Unlock, Key, Shield, Settings } from 'lucide-react';
import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import CodingChallenge from '@/components/CodingChallenge';
import PageNavigation from '@/components/PageNavigation';
import BookmarkButton from '@/components/BookmarkButton';
import StepIndicator from '@/components/StepIndicator';
import SectionBadge from '@/components/SectionBadge';

export default function SecurityPermissions() {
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
            セキュリティと権限設定
          </h1>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed font-medium">
            パーミッションモード、ルールベース制御、サンドボックスによるエージェントの安全管理。
          </p>
        </div>

        <div className="space-y-12 mt-8">
          {/* 承認フロー */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <ShieldCheck className="text-[var(--claude-primary)]" />
              承認フロー（Human-in-the-loop）
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              承認の要否はパーミッションモードで決まります。下の流れはManualモード（<code>default</code>）のもので、操作の種類に応じて人間の承認を求めます。v2.1.283以降の対話型ターミナルとVS Codeはautoモードで始まり、分類器が安全と判断した操作は承認プロンプトを出さずに実行されます（モードの一覧は後述）。
            </p>
            <div className="space-y-4">
              {[
                { icon: <Unlock className="w-4 h-4 text-emerald-500" />, title: '読み取り操作', desc: 'ファイルの閲覧、検索、読み取り専用のコマンドは多くの場合自動で許可されます。' },
                { icon: <Lock className="w-4 h-4 text-amber-500" />, title: '書き込み・実行操作', desc: 'ファイルの編集・作成、シェルコマンドの実行、Git操作等は承認プレビューが表示されます。' },
                { icon: <Shield className="w-4 h-4 text-red-500" />, title: 'MCP外部ツール', desc: 'MCP経由の外部サービス呼び出し（GitHub API、Slack投稿等）も承認が必要です。' },
              ].map(item => (
                <div key={item.title} className="flex gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <div className="mt-1">{item.icon}</div>
                  <div>
                    <h4 className="font-bold text-sm">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* パーミッションモード */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Settings className="text-[var(--claude-primary)]" />
              パーミッションモード
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              <code>Shift+Tab</code> でモードを切替えられます。作業の性質に応じて適切なモードを選択してください。
            </p>
            <div className="space-y-3">
              {[
                { mode: 'default', desc: 'ほとんどの編集・シェルコマンド・ネットワークアクセスの前に確認を表示（表示名はManual）。機微な作業や馴染みのないコード向け。', color: 'text-emerald-700 dark:text-emerald-400' },
                { mode: 'acceptEdits', desc: 'ファイル編集とmkdir / rm / mv等の基本ファイル操作コマンドを自動承認。その他のBashコマンドは引き続き確認。', color: 'text-blue-700 dark:text-blue-300' },
                { mode: 'plan', desc: '調査と計画の作成に専念するモード。編集ツールでの変更は、原則として計画の承認までブロックされる。', color: 'text-purple-700 dark:text-purple-300' },
                { mode: 'auto', desc: '分類器モデルが各操作を安全確認しつつ、ルーチンの確認プロンプトを省略。長時間タスク向け。v2.1.283以降は対話型のターミナルとVS Codeで既定の開始モード。', color: 'text-cyan-700 dark:text-cyan-400' },
                { mode: 'dontAsk', desc: '事前に許可されたツール以外は自動拒否。CI/CD環境向け。', color: 'text-amber-700 dark:text-amber-400' },
                { mode: 'bypassPermissions', desc: '全パーミッション確認をスキップ。隔離されたコンテナ / VMでのみ使用。', color: 'text-red-700 dark:text-red-300' },
              ].map(item => (
                <div key={item.mode} className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <code className={`font-bold text-sm sm:min-w-[160px] sm:shrink-0 ${item.color}`}>{item.mode}</code>
                  <span className="text-sm text-muted-foreground">{item.desc}</span>
                </div>
              ))}
            </div>
          </section>

          {/* パーミッションルール */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Key className="text-[var(--claude-primary)]" />
              パーミッションルール
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              <code>settings.json</code> でツール単位の許可/拒否ルールを定義できます。評価順序は <strong>deny → ask → allow</strong> です。
            </p>
            <CodeBlock code={`// .claude/settings.json
{
  "permissions": {
    "allow": [
      "Bash(npm run *)",
      "Bash(git status)",
      "Bash(git diff *)",
      "Read"
    ],
    "ask": [
      "Bash(git push *)",
      "Bash(git commit *)"
    ],
    "deny": [
      "Bash(curl *)",
      "Read(./.env)",
      "Read(./secrets/**)"
    ]
  }
}`} language="json" />
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { rule: 'Bash(npm run *)', desc: '"npm run"で始まるコマンドにマッチ' },
                { rule: 'Read(./.env)', desc: '.envファイルの読み取りにマッチ' },
                { rule: 'Edit(/src/**/*.ts)', desc: 'src配下のTSファイル編集にマッチ' },
                { rule: 'mcp__puppeteer__*', desc: 'puppeteerサーバの全ツールにマッチ' },
              ].map(item => (
                <div key={item.rule} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <code className="text-xs text-[var(--claude-primary)]">{item.rule}</code>
                  <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* サンドボックス */}
          <section className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
              <Shield className="text-[var(--claude-primary)]" />
              サンドボックス
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              パーミッションとは別に、OSの仕組みを使うサンドボックスで、シェルコマンドが書き込める場所と接続先を制限できます。既定ではオフです。
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-sm mb-1">macOS</h4>
                <p className="text-xs text-muted-foreground">Seatbelt（sandbox-exec）による分離</p>
              </div>
              <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-sm mb-1">Linux</h4>
                <p className="text-xs text-muted-foreground">bubblewrap（bwrap）による分離</p>
              </div>
            </div>
            <InfoBox type="warning" title="最小権限の原則">
              パーミッションルールとサンドボックスは、組み合わせて使うと意図しない操作を減らせます。ただし公式ドキュメントは、Bashのサンドボックスはセキュリティ境界ではないと明記しています。信頼していないリポジトリを扱うときなど、Claude Codeが触れられる範囲そのものを限るには、コンテナか仮想マシンの中で動かします。常に「最小権限の原則」を適用し、必要最小限の権限のみを付与してください。
            </InfoBox>
          </section>

          {/* 設定ファイルの階層 */}
          <section>
            <h2 className="text-3xl font-bold mb-6">設定ファイルの優先順位</h2>
            <p className="leading-relaxed mb-4 text-sm text-muted-foreground">
              複数箇所の設定が存在する場合、以下の優先順位で適用されます（上が最優先）。
            </p>
            <ol className="space-y-2">
              {[
                { priority: '1', name: 'マネージドポリシー', path: 'managed-settings.json', desc: '組織管理者が配置。最優先。' },
                { priority: '2', name: 'コマンドライン', path: '--settings <ファイルまたはJSON>', desc: 'そのセッションだけ有効。プロジェクトとユーザーの設定ファイルより優先。' },
                { priority: '3', name: 'プロジェクトローカル', path: '.claude/settings.local.json', desc: '個人のプロジェクト固有設定。' },
                { priority: '4', name: 'プロジェクト共有', path: '.claude/settings.json', desc: 'チーム共有の設定。Git管理対象。' },
                { priority: '5', name: 'ユーザー設定', path: '~/.claude/settings.json', desc: '全プロジェクト共通の個人設定。' },
              ].map(item => (
                <li key={item.priority} className="flex items-start gap-4 p-3 rounded-lg border border-border bg-muted">
                  <span className="text-sm font-bold text-[var(--claude-primary)] w-6 text-center">{item.priority}</span>
                  <div className="flex-1">
                    <span className="font-bold text-sm">{item.name}</span>
                    <code className="text-xs text-muted-foreground ml-2 [overflow-wrap:anywhere]">{item.path}</code>
                    <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <CodingChallenge
          preview
          previewType="config"
          title="パーミッション設定を書いてみよう"
          description=".claude/settings.json に、npm/git の基本コマンドを許可し、.env ファイルの読み取りと curl の実行を拒否するパーミッションルールを書いてください。"
          initialCode={`{\n  "permissions": {\n    "___": [  // ← ここを埋める（許可リスト）\n      "Bash(npm run *)",\n      "Bash(git status)",\n      "Bash(git diff *)",\n      "Read"\n    ],\n    "___": [  // ← ここを埋める（拒否リスト）\n      "Bash(curl *)",\n      "Read(./.env)",\n      "Read(./secrets/*)"\n    ]\n  }\n}`}
          answer={`{\n  "permissions": {\n    "allow": [\n      "Bash(npm run *)",\n      "Bash(git status)",\n      "Bash(git diff *)",\n      "Read"\n    ],\n    "deny": [\n      "Bash(curl *)",\n      "Read(./.env)",\n      "Read(./secrets/*)"\n    ]\n  }\n}`}
          hints={[
            'allow/deny にはツール名とパターンを "Tool(pattern)" 形式で指定します',
            'Bash コマンドは "Bash(npm run *)" のようにワイルドカードが使えます',
            'ファイル操作は "Read(./.env)" のようにパスを指定します',
          ]}
          keywords={['allow', 'deny']}
        />

        <PageNavigation />
      </div>
    </div>
  );
}
