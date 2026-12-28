import { Bell, Paintbrush, ShieldBan, RotateCcw, ClipboardList, MessageSquare, FlaskConical } from 'lucide-react';
import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import PageNavigation from '@/components/PageNavigation';
import BookmarkButton from '@/components/BookmarkButton';
import StepIndicator from '@/components/StepIndicator';
import SectionBadge from '@/components/SectionBadge';
import CodingChallenge from '@/components/CodingChallenge';

export default function HooksRecipes() {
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
            Hooks 実践レシピ
          </h1>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed font-medium">
            公式ドキュメントに基づく実用的な Hook レシピ集。通知、自動フォーマット、保護ルール、検証の自動化。
          </p>
        </div>

        <div className="space-y-12 mt-8">
          {/* デスクトップ通知 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Bell className="text-[var(--claude-primary)]" />
              デスクトップ通知
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              承認を待っているときや、応答が終わって入力の無いまま約60秒たったときに、デスクトップ通知を送ります。Notificationイベントを使います。
            </p>
            <CodeBlock
              code={`// ~/.claude/settings.json
// macOS の場合
{
  "hooks": {
    "Notification": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "osascript -e 'display notification \\\"Claude Code が応答を待っています\\\" with title \\\"Claude Code\\\"'"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <CodeBlock
              code={`// Linux の場合（notify-send を使用）
{
  "hooks": {
    "Notification": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "notify-send 'Claude Code' 'Claude Code が応答を待っています'"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <InfoBox type="info" title="stdin からメッセージを取得">
              Notification Hook の stdin には通知メッセージが JSON で渡されます。<code>jq</code> を使って解析し、動的な通知メッセージを表示することもできます。
            </InfoBox>
            <CodeBlock
              code={`# stdin のメッセージを動的に使用する例（macOS）
{
  "hooks": {
    "Notification": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "osascript -e 'on run argv' -e 'display notification (item 1 of argv) with title \\"Claude Code\\"' -e 'end run' \\"$(jq -r '.message')\\""
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
          </section>

          {/* 自動フォーマット */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Paintbrush className="text-[var(--claude-primary)]" />
              ファイル編集後の自動フォーマット
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              Claude Codeがファイルを編集した後に、自動的にPrettierやESLint --fixを実行してコードスタイルを統一します。PostToolUseイベントと<code>Edit|Write</code>マッチャーを使用します。
            </p>
            <CodeBlock
              code={`// .claude/settings.json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "FILE=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \\"$FILE\\" 2>/dev/null || true"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-xs mb-2 text-[var(--claude-primary)]">Edit|Write Matcher</h4>
                <p className="text-xs text-muted-foreground">既存ファイルの一部を書き換えるEditと、作成・上書きをするWriteの後に発火します。ReadやBashには反応しません。</p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-xs mb-2 text-[var(--claude-primary)]">エラーの無視</h4>
                <p className="text-xs text-muted-foreground">PostToolUseはツールの実行後に動くため、フォーマッタが失敗しても編集は残り、セッションも止まりません。<code>|| true</code>を付けると、失敗の通知も出なくなります。</p>
              </div>
            </div>
            <CodeBlock
              code={`# ESLint と Prettier を組み合わせる例
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "FILE=$(jq -r '.tool_input.file_path'); case \\"$FILE\\" in *.ts|*.tsx|*.js|*.jsx) npx eslint --fix \\"$FILE\\" 2>/dev/null; npx prettier --write \\"$FILE\\" 2>/dev/null;; esac || true"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <InfoBox type="warning" title="パフォーマンスに注意">
              フォーマッタの実行は各ファイル書き込みごとに発生します。大量のファイルを一度に変更する場合はフォーマッタが頻繁に実行されるため、処理速度への影響を考慮してください。
            </InfoBox>
          </section>

          {/* 保護ファイル */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <ShieldBan className="text-[var(--claude-primary)]" />
              保護ファイルへの編集ブロック
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              特定のファイルやディレクトリへの書き込みを Hook でブロックします。PreToolUse イベントで exit code 2 を返すことで操作を中止させます。
            </p>
            <CodeBlock
              code={`// .claude/settings.json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "FILEPATH=$(jq -er '.tool_input.file_path') || exit 2; case \\"$FILEPATH\\" in */migrations/*|*.lock|*/package-lock.json|*/pnpm-lock.yaml|*/.env*) echo \\"保護対象ファイルです: $FILEPATH\\" >&2; exit 2;; esac"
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
                { pattern: '*/migrations/*', desc: 'DBマイグレーションファイル。手動管理が必要。' },
                { pattern: '*.lock', desc: 'yarn.lockやCargo.lockなど。パッケージマネージャーが管理。' },
                { pattern: '*/package-lock.json', desc: 'npmのロックファイル。拡張子が.lockではないので、名前で指定する。pnpm-lock.yamlも同じ。' },
                { pattern: '*/.env*', desc: '環境変数ファイル。機密情報を含む可能性がある。' },
              ].map(item => (
                <div key={item.pattern} className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <code className="text-[var(--claude-primary)] font-bold text-xs sm:min-w-[140px] sm:shrink-0">{item.pattern}</code>
                  <span className="text-sm text-muted-foreground">{item.desc}</span>
                </div>
              ))}
            </div>
            <CodeBlock
              code={`# Bashコマンドの実行もブロックする例
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "CMD=$(jq -er '.tool_input.command') || exit 2; case \\"$CMD\\" in *'rm -rf'*|*'rm -fr'*|*'DROP TABLE'*) echo \\"危険なコマンドをブロックしました: $CMD\\" >&2; exit 2;; esac"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <InfoBox type="info" title="exit 2 の動作">
              PreToolUseでexit 2を返すと、ツールの実行がブロックされ、<strong>stderr</strong>の内容がブロック理由としてClaudeに通知されます（exit 2によるブロックは<code>deny</code>と同じ経路を通り、Claudeはstderrのメッセージを拒否理由として受け取ります）。理由を伝えたいときは<code>echo &quot;...&quot; &gt;&amp;2</code>のようにstderrへ出力してください。stdoutはJSON出力の読み取り経路なので、JSONで返す場合は<code>{'{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"..."}}'}</code>をstdoutに出力します。Claudeはブロック理由を踏まえて別のアプローチを試みます。
            </InfoBox>
            <InfoBox type="warning" title="Hookだけでは守り切れない">
              Editを止めても、Claudeはシェルのコマンドで同じファイルを書き換えられます。文字列の一致で止める方法も、書き方が変わると通ります。守りたいファイルは<code>permissions.deny</code>に<code>Edit(/.env)</code>のように書き、コマンドの書き込み先はサンドボックスで絞ります。Hookのスクリプト自体が起動に失敗したり時間切れになったりすると、既定では操作がそのまま進みます。止めたいときは、Hookに<code>&quot;onFailure&quot;: &quot;block&quot;</code>を加えます（v2.1.295以降）。
            </InfoBox>
          </section>

          {/* コンパクション後のコンテキスト再注入 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <RotateCcw className="text-[var(--claude-primary)]" />
              コンパクション後のコンテキスト再注入
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              会話が要約された後やセッションを復帰したときに、重要な情報をもう一度コンテキストへ入れます。SessionStartイベントの<code>compact</code>と<code>resume</code>のマッチャーを使います。
            </p>
            <CodeBlock
              code={`// .claude/settings.json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "compact",
        "hooks": [
          {
            "type": "command",
            "command": "echo '## 現在の作業コンテキスト'; echo ''; cat .claude/current-task.md 2>/dev/null || echo '(コンテキストファイルなし)'"
          }
        ]
      },
      {
        "matcher": "resume",
        "hooks": [
          {
            "type": "command",
            "command": "echo '## セッション復帰情報'; echo '最終コミット:'; git log --oneline -3 2>/dev/null; echo ''; echo '未コミットの変更:'; git diff --stat 2>/dev/null"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-xs mb-2 text-[var(--claude-primary)]">compact マッチャー</h4>
                <p className="text-xs text-muted-foreground"><code>/compact</code>による要約と、自動の要約の後にマッチします。</p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-xs mb-2 text-[var(--claude-primary)]">resume マッチャー</h4>
                <p className="text-xs text-muted-foreground"><code>--resume</code>、<code>--continue</code>、<code>/resume</code>によるセッション復帰時にマッチします。</p>
              </div>
            </div>
            <InfoBox type="info" title="コンテキストファイルの活用">
              <code>.claude/current-task.md</code> のような作業コンテキストファイルを用意しておくと、コンパクション後も重要な情報が保持されます。タスクの進捗や決定事項を記録しておきましょう。
            </InfoBox>
          </section>

          {/* 監査ログ */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <ClipboardList className="text-[var(--claude-primary)]" />
              ツール使用の監査ログ
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              成功したツールの使用をログファイルに記録し、Claude Codeの動作を後から追えるようにします。PostToolUseイベントに、マッチャーなし（全ツール対象）で設定します。失敗した呼び出しも残すときは、<code>PostToolUseFailure</code>にも同じ設定を加えます。
            </p>
            <CodeBlock
              code={`// .claude/settings.json
{
  "hooks": {
    "PostToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "jq -c '{timestamp: now | todate, tool: .tool_name, input_summary: (.tool_input | tostring | .[0:200])}' >> \\"$CLAUDE_PROJECT_DIR\\"/.claude/audit.jsonl 2>/dev/null || true"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <CodeBlock
              code={`# 監査ログの出力例（.claude/audit.jsonl）
{"timestamp":"2025-01-15T10:30:00Z","tool":"Write","input_summary":"{\\"file_path\\":\\"/src/auth/login.ts\\",..."}
{"timestamp":"2025-01-15T10:30:05Z","tool":"Bash","input_summary":"{\\"command\\":\\"npm test\\",..."}
{"timestamp":"2025-01-15T10:30:15Z","tool":"Read","input_summary":"{\\"file_path\\":\\"/src/auth/types.ts\\",..."}

# ログの確認
$ cat .claude/audit.jsonl | jq .
$ cat .claude/audit.jsonl | jq -r '.tool' | sort | uniq -c | sort -rn`}
              language="bash"
            />
            <InfoBox type="warning" title=".gitignore に追加">
              監査ログファイル（<code>.claude/audit.jsonl</code>）は <code>.gitignore</code> に追加して、Git管理対象から除外しましょう。
            </InfoBox>
          </section>

          {/* Prompt-based hook */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <MessageSquare className="text-[var(--claude-primary)]" />
              Prompt Hook: タスク完了チェック
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              promptタイプのHookは、別に呼び出したモデルに合否を判定させます。返ってくるのは<code>ok</code>と理由だけです。Stopイベントで使うと、作業が残っているのに終わろうとしたとき、理由をClaudeに渡して続けさせられます。
            </p>
            <CodeBlock
              code={`// .claude/settings.json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "prompt",
            "prompt": "依頼された作業がすべて終わっているかを判定してください。Claudeの最後の発言に、未完了の作業や、実行していないテストが書かれていれば、{\\"ok\\": false, \\"reason\\": \\"残っている作業\\"}を返してください。$ARGUMENTS"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <div className="mt-6 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <h4 className="font-bold text-sm mb-3">Prompt Hook の動作フロー</h4>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>1. Claudeが応答を終えようとする</p>
                <p>2. 書いた条件と、Hookの入力（<code>$ARGUMENTS</code>の位置に入るJSON）が、判定用のモデルに渡る</p>
                <p>3. モデルが<code>{'{"ok": true}'}</code>か<code>{'{"ok": false, "reason": "..."}'}</code>を返す</p>
                <p>4. trueなら終了。falseなら、理由がClaudeに渡って作業が続く</p>
              </div>
            </div>
            <InfoBox type="warning" title="判定用のモデルは、コマンドを実行できない">
              判定に使えるのは、渡された入力だけです。「<code>npx tsc --noEmit</code>を実行して」と書いても動きません。コマンドの結果で決めたいときは、commandタイプか、次のagentタイプを使います。完了の条件は、はっきり書きます。Claudeがツールを使わないまま、Stopが8回続けて止められると、Claude Codeは次のブロックを無視して終了します。
            </InfoBox>
          </section>

          {/* Agent-based hook */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <FlaskConical className="text-[var(--claude-primary)]" />
              Agent Hook: テスト実行による検証
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              agentタイプのHookは、サブエージェントがファイルを読んだりコマンドを動かしたりして確かめ、promptタイプと同じ形で合否を返します。直すのはサブエージェントではなく、理由を受け取った元のClaudeです。
            </p>
            <InfoBox type="warning" title="agent Hook は experimental">
              公式ドキュメントは「Agent hooks are experimental. Behavior and configuration may change in future releases.」と明記しています。挙動と設定キーは今後のリリースで変わる可能性があるため、導入時は最新のリファレンスで確認してください。
            </InfoBox>
            <CodeBlock
              code={`// .claude/settings.json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "agent",
            "prompt": "以下の手順で変更を検証してください:\\n1. git diff --name-onlyで変更されたファイルを特定\\n2. 変更されたファイルに関連するテストを実行\\n3. 失敗したテストがあれば、ok: falseと、その原因を返す\\n$ARGUMENTS",
            "timeout": 120
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <InfoBox type="info" title="テストを動かすには、許可のルールも要る">
              Hookの中のサブエージェントは、承認の要るコマンドを拒否されます。テストを動かさせるときは、<code>permissions.allow</code>に<code>Bash(npm test *)</code>のようなルールを加えます。
            </InfoBox>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-xs mb-2 text-[var(--claude-primary)]">設定できるキー</h4>
                <p className="text-xs text-muted-foreground">agent Hook が持つ設定キーは <code>type</code> / <code>prompt</code> / <code>model</code> / <code>timeout</code>（共通フィールドは <code>type</code> / <code>if</code> / <code>timeout</code> / <code>statusMessage</code> / <code>once</code>）。使えるツールは設定ではなく仕様側で決まり、公式は「サブエージェントは Read / Grep / Glob などのツールを使って調査できる」と説明しています。</p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h4 className="font-bold text-xs mb-2 text-[var(--claude-primary)]">コンテキスト分離</h4>
                <p className="text-xs text-muted-foreground">agent Hook では Claude Code が subagent を起動し、その subagent が Read / Grep / Glob などのツールで条件を確認してから判定を返します。</p>
              </div>
            </div>
            <CodeBlock
              code={`# コミット前は型チェック（command）、終了前はテスト（agent）
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "if": "Bash(git commit *)",
            "command": "npx tsc --noEmit >&2 || exit 2"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "agent",
            "prompt": "npm testを実行し、すべて合格したかを判定してください。失敗があれば、ok: falseと、失敗したテストの名前を返してください。$ARGUMENTS",
            "timeout": 120
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
          </section>

          {/* レシピの組み合わせ */}
          <section className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            <h2 className="text-2xl font-bold mb-4">レシピの組み合わせ例</h2>
            <p className="text-sm text-muted-foreground mb-6">
              複数のレシピを組み合わせることで、包括的な自動化パイプラインを構築できます。
            </p>
            <CodeBlock
              code={`// 実用的な Hook 設定の全体像
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "compact",
        "hooks": [
          { "type": "command", "command": "cat .claude/current-task.md 2>/dev/null || true" }
        ]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "FILEPATH=$(jq -er '.tool_input.file_path') || exit 2; case \\"$FILEPATH\\" in */migrations/*|*.lock|*/package-lock.json|*/pnpm-lock.yaml|*/.env*) echo \\"保護対象ファイルです: $FILEPATH\\" >&2; exit 2;; esac"
          }
        ]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "FILE=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \\"$FILE\\" 2>/dev/null || true"
          }
        ]
      }
    ],
    "Notification": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "osascript -e 'display notification \\\"応答待ち\\\" with title \\\"Claude Code\\\"'"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "prompt",
            "prompt": "依頼された作業がすべて終わっているかを判定してください。残りがあれば、ok: falseと、残っている作業を返してください。$ARGUMENTS"
          }
        ]
      }
    ]
  }
}`}
              language="json"
            />
            <InfoBox type="info" title="段階的な導入を推奨">
              全てのレシピを一度に導入するのではなく、まずはデスクトップ通知や自動フォーマットなど影響の小さいものから始めて、徐々にガードレールを追加していくアプローチが効果的です。
            </InfoBox>
          </section>
          <CodingChallenge
            preview
            previewType="config"
            title="保護ファイルへの編集ブロック Hook を書こう"
            description="PreToolUse Hookで特定のファイル（.env、ロックファイル、マイグレーション）の編集と作成をブロックする設定を書いてください。"
            initialCode={`{\n  "hooks": {\n    "___": [  // ← ここを埋める（イベント名）\n      {\n        "matcher": "___",  // ← ここを埋める（対象ツール）\n        "hooks": [\n          {\n            "type": "command",\n            "command": "FILEPATH=$(jq -er '.tool_input.file_path') || exit 2; case \\"$FILEPATH\\" in */migrations/*|*.lock|*/package-lock.json|*/pnpm-lock.yaml|*/.env*) echo \\"保護対象ファイルです: $FILEPATH\\" >&2; exit 2;; esac"\n          }\n        ]\n      }\n    ]\n  }\n}`}
            answer={`{\n  "hooks": {\n    "PreToolUse": [\n      {\n        "matcher": "Edit|Write",\n        "hooks": [\n          {\n            "type": "command",\n            "command": "FILEPATH=$(jq -er '.tool_input.file_path') || exit 2; case \\"$FILEPATH\\" in */migrations/*|*.lock|*/package-lock.json|*/pnpm-lock.yaml|*/.env*) echo \\"保護対象ファイルです: $FILEPATH\\" >&2; exit 2;; esac"\n          }\n        ]\n      }\n    ]\n  }\n}`}
            hints={[
              'ツールが動く前に呼ばれるのは、PreToolUseです。ここでexit 2を返すと、編集を止められます',
              '既存のファイルを書き換えるツールは、Editです。matcherでは、|で区切って複数のツールを並べられます',
              'ファイルを作成・上書きするツールは、Writeです',
            ]}
            keywords={['PreToolUse', 'Edit', 'Write']}
          />
        </div>
        <PageNavigation />
      </div>
    </div>
  );
}
