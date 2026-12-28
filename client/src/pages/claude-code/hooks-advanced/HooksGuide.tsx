import { Anchor, List, Boxes, Filter, ArrowRightLeft, FolderCog } from 'lucide-react';
import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import PageNavigation from '@/components/PageNavigation';
import BookmarkButton from '@/components/BookmarkButton';
import StepIndicator from '@/components/StepIndicator';
import SectionBadge from '@/components/SectionBadge';
import CodingChallenge from '@/components/CodingChallenge';

export default function HooksGuide() {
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
            Hooks の設計と実装
          </h1>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed font-medium">
            Claude Code のライフサイクルにカスタムロジックを挿入し、自動化・検証・通知を実現する Hook システム。
          </p>
        </div>

        <div className="space-y-12 mt-8">
          {/* Hooks とは */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Anchor className="text-[var(--claude-primary)]" />
              Hooks とは
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              HooksはClaude Codeのライフサイクルにおける特定のポイントで自動実行されるユーザー定義のアクションです。セッション開始時のセットアップ、ツール実行前後の処理、通知など、さまざまな自動化を実現できます。基本のcommandタイプは、LLMを介さずに直接実行されます。
            </p>
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <h4 className="font-bold mb-4">Hooks の特徴</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: '確定的な実行', desc: 'commandタイプは、LLMの判断を介さずに動く。毎回同じ条件で同じ処理が走る。' },
                  { label: '低遅延', desc: 'commandタイプはシェルで直接実行されるため、LLMのターンを消費しない。' },
                  { label: '制御フロー', desc: 'exit code で処理の続行・ブロックを制御できる。安全ガードとして機能する。' },
                  { label: 'プロンプト注入', desc: 'UserPromptSubmitやSessionStartなどでは、Hookの出力をコンテキストとして渡せる。その時点の情報を加えるのに使う。' },
                ].map(item => (
                  <div key={item.label} className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <h5 className="font-bold text-xs text-[var(--claude-primary)] mb-1">{item.label}</h5>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* イベント一覧 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <List className="text-[var(--claude-primary)]" />
              Hook イベント一覧
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              各イベントは、Claude Codeの動作の決まったタイミングで発火します。ここに挙げるのは、よく使う物です。全イベントは<a href="https://code.claude.com/docs/en/hooks" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">公式のリファレンス</a>にあります。
            </p>
            <div className="space-y-3">
              {[
                { event: 'PreToolUse', timing: 'ツール実行の前', usecase: '操作のブロック、入力の検証、承認フローの挿入。' },
                { event: 'PostToolUse', timing: 'ツール実行の後', usecase: '自動フォーマット、ログ記録、通知の送信。' },
                { event: 'Notification', timing: 'Claude が通知を送信する時', usecase: 'デスクトップ通知、Slack通知、音声アラート。' },
                { event: 'Stop', timing: 'Claude がターンを終了する時', usecase: 'タスク完了チェック、自動テスト実行、コミット前検証。' },
                { event: 'SessionStart', timing: 'セッション開始時', usecase: '環境セットアップ、依存チェック、コンテキスト注入。' },
                { event: 'UserPromptSubmit', timing: 'ユーザーのプロンプト送信時', usecase: 'コンテキストの自動追加、送信のブロック。プロンプトの書き換えはできない。' },
                { event: 'PostToolUseFailure', timing: 'ツール実行が失敗した後', usecase: '失敗の記録。PostToolUseは成功した呼び出しだけで動く。' },
                { event: 'PermissionRequest', timing: 'ツールの実行に許可の判断が要る時', usecase: '許可・拒否の自動化。' },
                { event: 'SubagentStart / SubagentStop', timing: 'サブエージェントの開始時・終了時', usecase: '開始の記録、終了前の完了チェック。' },
                { event: 'PreCompact / PostCompact', timing: '会話の要約の前・後', usecase: '要約前の状態の保存、要約後の記録。' },
                { event: 'SessionEnd', timing: 'セッション終了時', usecase: '後片付け、利用の記録。' },
              ].map(item => (
                <div key={item.event} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <div className="flex flex-wrap items-baseline gap-x-3 mb-1">
                    <code className="text-[var(--claude-primary)] font-bold text-sm">{item.event}</code>
                    <span className="text-xs text-muted-foreground">{item.timing}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.usecase}</p>
                </div>
              ))}
            </div>
            <InfoBox type="info" title="イベントの発火条件">
              PreToolUseとPostToolUseはMatcherでフィルタリング可能です。特定のツール（Edit、Write、Bashなど）の実行時のみ発火するよう設定できます。
            </InfoBox>
          </section>

          {/* 3つのHookタイプ */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Boxes className="text-[var(--claude-primary)]" />
              Hook タイプ
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              Hook のアクションは <code>type</code> フィールドで指定します。取りうる値は <code>command</code> / <code>http</code> / <code>mcp_tool</code> / <code>prompt</code> / <code>agent</code> です。ここでは <code>command</code> / <code>prompt</code> / <code>agent</code> を取り上げます。
            </p>
            <div className="mb-6">
              <InfoBox type="warning" title="イベントごとに使えるタイプが違う">
                <code>agent</code> タイプはexperimentalで、仕様が変わる可能性があります。また、<code>Setup</code>で動くのは<code>command</code>だけ、<code>SessionStart</code>で使えるのは<code>command</code>と<code>mcp_tool</code>だけで、<code>http</code> / <code>prompt</code> / <code>agent</code>はどちらでも使えません。さらに起動時はまだMCPサーバーを使えないため、起動時の<code>SessionStart</code>では<code>mcp_tool</code>のHookが呼ばれずに飛ばされます（<code>/clear</code>やコンパクションの後の<code>SessionStart</code>では動きます）。起動時に必要な処理は <code>command</code> で書きます。すべてのイベントで全タイプが選べるわけではない点に注意してください。
              </InfoBox>
            </div>
            <div className="grid grid-cols-1 gap-6">
              <div className="p-5 rounded-r-xl border-l-4 border-blue-500 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-sm mb-3">command タイプ</h4>
                <p className="text-xs text-muted-foreground mb-3">シェルコマンドを直接実行します。最も基本的なタイプで、フォーマッタの実行やファイル操作に使います。対象ファイルのパスは stdin で渡される JSON から取り出します。</p>
                <CodeBlock
                  code={`{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "FILE=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \\"$FILE\\""
          }
        ]
      }
    ]
  }
}`}
                  language="json"
                />
              </div>
              <div className="p-5 rounded-r-xl border-l-4 border-purple-500 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-sm mb-3">prompt タイプ</h4>
                <p className="text-xs text-muted-foreground mb-3">別に呼び出したモデルに、条件を満たしているかを判定させます。モデルは<code>ok</code>と理由だけを返し、ツールは使えません。Stopイベントでの完了チェックなどに使います。</p>
                <CodeBlock
                  code={`{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "prompt",
            "prompt": "依頼された作業がすべて終わっているかを判定してください。残りがあれば、{\\"ok\\": false, \\"reason\\": \\"残っている作業\\"}を返してください。$ARGUMENTS"
          }
        ]
      }
    ]
  }
}`}
                  language="json"
                />
              </div>
              <div className="p-5 rounded-r-xl border-l-4 border-emerald-500 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-sm mb-3">agent タイプ</h4>
                <p className="text-xs text-muted-foreground mb-3">サブエージェントがファイルを読んだりコマンドを動かしたりして確かめ、promptタイプと同じ形で合否を返します。テストの結果を見て判断する場合などに使います。</p>
                <CodeBlock
                  code={`{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "agent",
            "prompt": "変更されたファイルに関連するテストを実行し、すべて合格したかを判定してください。失敗があれば、ok: falseと、その原因を返してください。$ARGUMENTS",
            "timeout": 120
          }
        ]
      }
    ]
  }
}`}
                  language="json"
                />
              </div>
            </div>
          </section>

          {/* Matcher */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Filter className="text-[var(--claude-primary)]" />
              Matcher によるフィルタリング
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              Matcher を使うことで、特定のツールや条件に対してのみ Hook を発火させることができます。文字列またはパターンで指定します。
            </p>
            <CodeBlock
              code={`{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "echo 'ファイル書き込みが行われます'"
          }
        ]
      },
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "echo 'Bashコマンドが実行されます'"
          }
        ]
      }
    ],
    "SessionStart": [
      {
        "matcher": "compact",
        "hooks": [
          {
            "type": "command",
            "command": "cat project-context.md"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <div className="mt-6 space-y-3">
              {[
                { matcher: '"Write"', desc: 'Write ツール（ファイル書き込み）の実行時にマッチ' },
                { matcher: '"Bash"', desc: 'Bash ツール（コマンド実行）の実行時にマッチ' },
                { matcher: '"Read"', desc: 'Read ツール（ファイル読み取り）の実行時にマッチ' },
                { matcher: '"compact"', desc: 'SessionStartで、コンパクションの後にマッチ（自動・手動の両方）' },
                { matcher: '"resume"', desc: 'SessionStartで、--resume / --continue / /resumeによるセッション復帰時にマッチ' },
              ].map(item => (
                <div key={item.matcher} className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <code className="text-[var(--claude-primary)] font-bold text-xs sm:min-w-[120px] sm:shrink-0">{item.matcher}</code>
                  <span className="text-sm text-muted-foreground">{item.desc}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 入出力 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <ArrowRightLeft className="text-[var(--claude-primary)]" />
              入出力の仕様
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              command タイプの Hook は stdin で JSON データを受け取り、exit code と stdout で結果を返します。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-sm mb-3 text-[var(--claude-primary)]">stdin（入力）</h4>
                <p className="text-xs text-muted-foreground mb-3">イベントに関する JSON データが標準入力で渡されます。</p>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  <li>- <code>tool_name</code>: 実行されるツール名</li>
                  <li>- <code>tool_input</code>: ツールへの入力パラメータ</li>
                  <li>- <code>session_id</code>: セッションID</li>
                </ul>
              </div>
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-sm mb-3 text-[var(--claude-primary)]">出力</h4>
                <p className="text-xs text-muted-foreground mb-3">exit code と stdout で動作を制御します。</p>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  <li>- <code>exit 0</code>: 成功（報告する判断なし）。通常の permission flow がそのまま進む。許可を明示するなら JSON の <code>permissionDecision</code> を使う</li>
                  <li>- <code>exit 2</code>: ブロッキングエラー。ブロックできるイベントでは JSON を出力するかどうかに関わらず操作を中止する</li>
                  <li>- <code>stdout</code>: 既定ではデバッグログに書かれ、トランスクリプトには出ない。プレーンテキストがコンテキストとしてClaudeに渡るのは<code>UserPromptSubmit</code> / <code>UserPromptExpansion</code> / <code>SessionStart</code> / <code>PostModelSwitch</code>のみ</li>
                </ul>
              </div>
            </div>
            <CodeBlock
              code={`# PreToolUse Hook の stdin 例（Write ツール）
{
  "tool_name": "Write",
  "tool_input": {
    "file_path": "/path/to/file.ts",
    "content": "..."
  },
  "session_id": "abc-123"
}

# exit code による制御
# exit 0 → 成功（報告する判断なし）。通常の permission flow に進む
# exit 2 → ブロッキングエラー。ブロックできるイベントでは操作を中止する
# その他 → エラーとして記録されるが、多くのイベントでは操作はそのまま進む

# stdoutは既定でデバッグログ行き。ブロックの理由はstderrに書き、exit 2で終えるとClaudeに届く
echo "注意: このファイルは保護対象です" >&2
exit 2`}
              language="bash"
            />
            <InfoBox type="warning" title="exit code の注意点">
              exit code 2でブロックできるイベントはPreToolUseだけではありません。公式リファレンスの &quot;Exit code 2 behavior per event&quot; でCan block? = Yesとされているのは<code>PreToolUse</code> / <code>PreSkillShellCommand</code> / <code>UserPromptSubmit</code> / <code>UserPromptExpansion</code> / <code>Stop</code> / <code>SubagentStop</code> / <code>TeammateIdle</code> / <code>TaskCreated</code> / <code>TaskCompleted</code> / <code>ConfigChange</code> / <code>PostToolBatch</code> / <code>PreCompact</code> / <code>PreModelSwitch</code> / <code>Elicitation</code> / <code>ElicitationResult</code> / <code>WorktreeCreate</code> / <code>WorktreeRemove</code> です（<code>WorktreeCreate</code>はexit 2に限らず、0以外の終了コードで失敗になります。<code>WorktreeRemove</code>も同じですが、ディレクトリが残っている場合に限ります）。PostToolUseはツールが既に実行済みのためブロックはできませんが、exit 2でstderrをClaudeに見せられるので、<code>PostToolUse</code> / <code>PostToolUseFailure</code> から警告を届けたいときはこちらを使います。
            </InfoBox>
          </section>

          {/* 設定ファイルの配置スコープ */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <FolderCog className="text-[var(--claude-primary)]" />
              設定ファイルの配置スコープ
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              Hooks は settings.json 内に定義します。配置場所によってスコープが変わります。
            </p>
            <div className="space-y-4">
              {[
                {
                  scope: 'ユーザー設定',
                  path: '~/.claude/settings.json',
                  desc: '全プロジェクト共通の個人用 Hook。デスクトップ通知やグローバルなフォーマッタ設定に適している。',
                },
                {
                  scope: 'プロジェクト共有設定',
                  path: '.claude/settings.json',
                  desc: 'チームで共有する Hook。Git管理対象。プロジェクト固有の自動フォーマットやルール適用に使用。',
                },
                {
                  scope: 'プロジェクトローカル設定',
                  path: '.claude/settings.local.json',
                  desc: '個人のプロジェクト固有 Hook。Git管理対象外。個人的な通知設定やデバッグ用 Hook に使用。',
                },
              ].map(item => (
                <div key={item.scope} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <div className="flex flex-wrap items-baseline gap-x-3 mb-1">
                    <span className="font-bold text-sm">{item.scope}</span>
                    <code className="text-xs text-[var(--claude-primary)] [overflow-wrap:anywhere]">{item.path}</code>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
            <CodeBlock
              code={`# 設定ファイルの全体構造
# ~/.claude/settings.json または .claude/settings.json
{
  "permissions": {
    "allow": ["Read", "Glob", "Grep"],
    "deny": ["Bash(rm -rf *)"]
  },
  "hooks": {
    "PreToolUse": [...],
    "PostToolUse": [...],
    "Notification": [...],
    "Stop": [...],
    "SessionStart": [...],
    "UserPromptSubmit": [...]
  }
}`}
              language="json"
            />
          </section>

          <CodingChallenge
            preview
            previewType="terminal"
            title="Hook 設定を書いてみよう"
            description="settings.jsonのhooksセクションに、EditかWriteの実行後にprettierで自動フォーマットし、かつ.envファイルの編集をブロックするHookを設定してください。"
            initialCode={`{\n  "hooks": {\n    "___": [  // ← ここを埋める（実行後フック）\n      {\n        "matcher": "Edit|Write",\n        "hooks": [\n          {\n            "type": "command",\n            "command": "FILE=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \\"$FILE\\""\n          }\n        ]\n      }\n    ],\n    "___": [  // ← ここを埋める（実行前フック）\n      {\n        "matcher": "___",  // ← ここを埋める（対象ツール）\n        "hooks": [\n          {\n            "type": "command",\n            "command": "if jq -r '.tool_input.file_path' | grep -qF '/.env'; then echo '.env ファイルは保護されています' >&2; exit 2; fi"\n          }\n        ]\n      }\n    ]\n  }\n}`}
            answer={`{\n  "hooks": {\n    "PostToolUse": [\n      {\n        "matcher": "Edit|Write",\n        "hooks": [\n          {\n            "type": "command",\n            "command": "FILE=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \\"$FILE\\""\n          }\n        ]\n      }\n    ],\n    "PreToolUse": [\n      {\n        "matcher": "Edit|Write",\n        "hooks": [\n          {\n            "type": "command",\n            "command": "if jq -r '.tool_input.file_path' | grep -qF '/.env'; then echo '.env ファイルは保護されています' >&2; exit 2; fi"\n          }\n        ]\n      }\n    ]\n  }\n}`}
            hints={[
              'ツールが動いた後に呼ばれるのは、PostToolUseです',
              'ツールが動く前に呼ばれるのは、PreToolUseです。ここでexit 2を返すと、編集を止められます',
              'matcherには、対象のツールの名前を|で区切って書きます。既存のファイルを書き換えるEditと、作成・上書きをするWriteの両方を対象にします',
            ]}
            keywords={['PostToolUse', 'PreToolUse', ['Edit|Write', 'Write|Edit']]}
          />

          {/* まとめ */}
          <section className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            <h2 className="text-2xl font-bold mb-4">Hook 設計のガイドライン</h2>
            <div className="space-y-3">
              {[
                '単一責任: 1つの Hook に1つの責務を持たせる',
                '冪等性: 同じ Hook が複数回実行されても安全であること',
                '高速性: Hook の実行時間は短く保つ（ワークフローをブロックしないため）',
                'エラーハンドリング: 予期しないエラーでもセッションが中断しないよう配慮する',
                'メッセージ: Claudeに届けたいことは、exit 2と一緒にstderrへ出力する（exit 0のときのstderrは届かない）',
                'スコープの適切な選択: チーム共有 vs 個人用を明確に区別する',
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-4 p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="text-sm font-bold text-[var(--claude-primary)] w-6 text-center">{i + 1}</span>
                  <span className="wrap-anywhere text-sm text-muted-foreground">{item}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
        <PageNavigation />
      </div>
    </div>
  );
}
