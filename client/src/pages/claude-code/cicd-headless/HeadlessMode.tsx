import { Terminal, Cpu, Shield, Box, Code, Workflow } from 'lucide-react';
import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import PageNavigation from '@/components/PageNavigation';
import BookmarkButton from '@/components/BookmarkButton';
import StepIndicator from '@/components/StepIndicator';
import SectionBadge from '@/components/SectionBadge';
import CodingChallenge from '@/components/CodingChallenge';

export default function HeadlessMode() {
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
            ヘッドレスモードと自動化
          </h1>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed font-medium">
            パイプモードとヘッドレス実行で Claude Code をスクリプト・CI/CD に組み込み、非対話的な自動処理を実現する。
          </p>
        </div>

        <div className="space-y-12 mt-8">
          {/* パイプモード */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Terminal className="text-[var(--claude-primary)]" />
              パイプモード (-p)
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              <code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">claude -p</code> はスクリプトやパイプラインでの使用に最適化された非対話モードです。スピナーやプログレス表示を抑制し、結果のみを stdout に出力します。
            </p>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold mb-2">基本的な使い方</h3>
                <CodeBlock language="bash" code={`# 直接プロンプトを渡す
claude -p "package.json の依存関係を分析して"

# stdin からプロンプトを渡す
echo "このコードを最適化して" | claude -p

# ファイル内容をパイプで渡す
cat src/index.ts | claude -p "このコードのバグを見つけて"

# 複数ファイルを渡す
cat src/*.ts | claude -p "全ファイルの型安全性をチェックして"`} />
              </div>

              <div>
                <h3 className="text-lg font-bold mb-2">出力フォーマット</h3>
                <CodeBlock language="bash" code={`# テキスト出力（デフォルト）
claude -p "Hello" --output-format text

# JSON 出力（プログラムで解析しやすい）
claude -p "Hello" --output-format json
# => {"result": "...", "session_id": "...", "total_cost_usd": 0.01, "is_error": false, ...}

# ストリーミング JSON（リアルタイム処理用）
claude -p "Hello" --output-format stream-json --verbose`} />
              </div>
            </div>

            <InfoBox type="info" title="パイプモードでの会話の継続">
              <p className="mb-2">
                フラグを付けない <code>-p</code> の実行は毎回新しいセッションになりますが、会話は保存されており継続できます。<code>--continue</code>（<code>-c</code>）で直近の会話を継続し、<code>--resume</code> にセッション ID を渡すと特定の会話に戻れます。
              </p>
              <CodeBlock language="bash" code={`# 直近の会話を継続する
claude -p "Review this codebase for performance issues"
claude -p "Now focus on the database queries" --continue

# セッション ID を取って特定の会話に戻る
session_id=$(claude -p "Start a review" --output-format json | jq -r '.session_id')
claude -p "Continue that review" --resume "$session_id"`} />
            </InfoBox>
          </section>

          {/* 自動化スクリプト */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Workflow className="text-[var(--claude-primary)]" />
              自動化スクリプト
            </h2>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold mb-3">シェルスクリプトでの活用</h3>
                <p className="leading-relaxed mb-4 text-muted-foreground">
                  パイプモードを使って定型タスクを自動化できます。
                </p>
                <CodeBlock language="bash" code={`#!/bin/bash
# コミットメッセージの自動生成
DIFF=$(git diff --staged)
MSG=$(echo "$DIFF" | claude -p "この差分に対する簡潔なコミットメッセージを日本語で生成して。メッセージのみ出力して。")
git commit -m "$MSG"

# コードレビューの自動実行
claude -p "$(git diff main...HEAD)" --output-format json \\
  | jq -r '.result' > review.md`} />
              </div>

              <div>
                <h3 className="text-xl font-bold mb-3">バッチ処理パターン</h3>
                <CodeBlock language="bash" code={`#!/bin/bash
# 複数ファイルを順番に処理
for file in src/**/*.ts; do
  echo "処理中: $file"
  claude -p "$(cat "$file")" \\
    --output-format json \\
    > "reports/$(basename "$file" .ts).json"
done

# 結果を集約
claude -p "reports/ 内の全レポートを集約して要約して"`} />
              </div>
            </div>
          </section>

          {/* 権限の自動承認 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Shield className="text-[var(--claude-primary)]" />
              権限の自動承認
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              CI/CDでは途中で許可を求められないため、どこまで許すかを先に決めておきます。基本は、必要な操作を<code>--allowedTools</code>で許し、ほかの承認が要る操作を<code>--permission-mode dontAsk</code>で拒否する形です。作業フォルダの中の読み取りのように、もともと承認の要らない操作は動きます。
            </p>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">方法</th>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">説明</th>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">用途</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[
                    ['--permission-mode dontAsk', '確認が要る操作を、尋ねずに拒否する。--allowedToolsと組み合わせる', 'CI/CD'],
                    ['--permission-prompts none', '権限モードはそのままで、確認が要る場面になったら待たずに拒否する（v2.1.259以降）', '無人で動く定期実行など'],
                    ['--dangerously-skip-permissions', '権限の確認をスキップ', '隔離したコンテナ・VM専用'],
                    ['--allowedTools "tool1,tool2"', '許可プロンプトなしで実行できるツールを指定', '限定的な自動化'],
                    ['--tools "tool1,tool2"', '利用可能なツール自体を絞る', 'ツールの制限'],
                    ['settings.json の permissions.allow', '設定ファイルで許可を永続化', 'プロジェクト設定'],
                  ].map(([method, desc, usage]) => (
                    <tr key={method} className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--claude-primary)]">{method}</td>
                      <td className="px-4 py-3 text-muted-foreground">{desc}</td>
                      <td className="px-4 py-3 text-muted-foreground">{usage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <InfoBox type="warning" title="--dangerously-skip-permissionsは、隔離したコンテナかVMだけで使う">
              このフラグはすべてのツール実行（ファイル書き込み、コマンド実行など）を確認なしで許可します。壊れても作り直せる、隔離したコンテナかVMの中だけで使います。LinuxとmacOSでは、rootやsudoで動かすと安全のため起動を拒否されます。
            </InfoBox>
          </section>

          {/* サンドボックス環境 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Box className="text-[var(--claude-primary)]" />
              サンドボックス環境
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              Claude Code を安全に実行するためのサンドボックス機構が複数用意されています。
            </p>

            <div className="space-y-4">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-3">Docker コンテナでの実行</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Dockerコンテナ内でClaude Codeを実行することで、ホストのファイルへの影響を抑えられます。rootのままでは<code>--dangerously-skip-permissions</code>が拒否されるので、一般ユーザーに切り替えてから動かします。
                </p>
                <CodeBlock language="dockerfile" code={`FROM node:24-slim

# Claude Code をインストール
RUN npm install -g @anthropic-ai/claude-code

# 作業ディレクトリを設定し、nodeユーザーが書けるようにする
WORKDIR /workspace
RUN chown node:node /workspace
COPY --chown=node:node . .

# 一般ユーザーに切り替える（nodeイメージに最初からあるユーザー）
USER node

# パイプモードで実行。APIキーはdocker run -e ANTHROPIC_API_KEYで渡す
CMD ["claude", "-p", "--dangerously-skip-permissions", "コードを分析して"]`} />
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-3">ネットワーク制限</h3>
                <p className="text-sm text-muted-foreground">
                  CI/CD環境では必要に応じてネットワークアクセスを制限できます。Claude CodeのAPI通信に必要なエンドポイント（<code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">api.anthropic.com</code>）を許可し、ほかはプラグインやMCPなど使う機能に応じて足します。
                </p>
              </div>
            </div>
          </section>

          {/* Agent SDK */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Cpu className="text-[var(--claude-primary)]" />
              SDK によるプログラム的な利用
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              Claude Agent SDK（TypeScriptは <code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs text-foreground">@anthropic-ai/claude-agent-sdk</code>）を使うと、TypeScript / Pythonからプログラム的にClaude Codeを呼び出せます。カスタムツールの定義やワークフローの構築が可能です。
            </p>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold mb-3">TypeScript SDK</h3>
                <CodeBlock language="typescript" code={`import { query } from "@anthropic-ai/claude-agent-sdk";

// 基本的な呼び出し。query() は非同期イテラブルを返す
for await (const message of query({
  prompt: "src/index.ts のバグを修正して",
  options: {
    maxTurns: 5,
    allowedTools: ["Read", "Edit", "Write"],
  },
})) {
  if (message.type === "result" && message.subtype === "success") {
    console.log(message.result);
  }
}`} />
              </div>

              <div>
                <h3 className="text-xl font-bold mb-3">ストリーミング処理</h3>
                <CodeBlock language="typescript" code={`import { query } from "@anthropic-ai/claude-agent-sdk";

// 途中経過のメッセージも逐次受信できる
const stream = query({
  prompt: "プロジェクト全体をリファクタリングして",
});

for await (const message of stream) {
  if (message.type === "assistant") {
    console.log(message.message.content);
  }
}`} />
              </div>

              <div>
                <h3 className="text-xl font-bold mb-3">MCP サーバーとしての起動</h3>
                <p className="leading-relaxed mb-4 text-muted-foreground">
                  Claude Code 自体を MCP サーバーとして起動し、他のツールから呼び出すことも可能です。
                </p>
                <CodeBlock language="bash" code={`# Claude Code を MCP サーバーとして起動
claude mcp serve

# 別のプロセスから MCP クライアントとして接続
# ReadやEdit、BashなどのClaude Codeのツールを呼び出せる`} />
              </div>
            </div>

            <InfoBox type="info" title="Agent SDK の位置づけ">
              SDK はパイプモード（<code>claude -p</code>）の上位互換です。単純な自動化にはパイプモード、カスタムツールや複雑なワークフローには SDK を使い分けてください。
            </InfoBox>
          </section>

          {/* コマンドライン引数一覧 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Code className="text-[var(--claude-primary)]" />
              ヘッドレス実行の主要オプション
            </h2>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">オプション</th>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">説明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[
                    ['-p, --print', 'パイプモード（非対話、stdout出力のみ）'],
                    ['--output-format <fmt>', '出力形式: text / json / stream-json'],
                    ['--max-turns <n>', 'エージェントの最大ターン数'],
                    ['--model <name>', '使用モデルの指定'],
                    ['--allowedTools "t1,t2"', '許可プロンプトなしで実行できるツールのリスト'],
                    ['--tools "t1,t2"', '利用可能なツール自体を絞る'],
                    ['--permission-mode <mode>', '権限モードの指定。CIではdontAskが基本'],
                    ['--dangerously-skip-permissions', '権限の確認をスキップ（隔離したコンテナ・VM専用）'],
                    ['--bare', 'hook・スキル・CLAUDE.mdなどの自動読み込みを省いて起動する。スクリプトからの呼び出しに推奨で、今後-pの既定になる予定。有料プランのログインは使われないので、APIキーなどの認証情報を別に渡す'],
                    ['--verbose', '詳細ログの出力。stream-jsonと一緒に指定する'],
                  ].map(([opt, desc]) => (
                    <tr key={opt} className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-[var(--claude-primary)] whitespace-nowrap">{opt}</td>
                      <td className="px-4 py-3 text-muted-foreground">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <CodingChallenge
            preview
            previewType="terminal"
            title="ヘッドレスモードの自動化スクリプトを書こう"
            description="Claude Code のパイプモード (-p) を使って、コミットメッセージの自動生成やバッチ処理を行うシェルスクリプトを書いてください。"
            initialCode={`#!/bin/bash\n# Claude Code ヘッドレス自動化\n\n# 1. パイプモードで直接プロンプトを渡す:\nclaude ___ "package.json の依存関係を分析して"  # ← ここを埋める\n\n# 2. ファイル内容をパイプで渡す:\ncat src/index.ts | claude -p "このコードのバグを見つけて"\n\n# 3. JSON 出力フォーマットで実行:\nclaude -p "Hello" ___ json  # ← ここを埋める\n\n# 4. コミットメッセージの自動生成:\nDIFF=$(git diff --staged)\nMSG=$(echo "$DIFF" | claude -p "この差分に対する簡潔なコミットメッセージを日本語で生成して")\ngit commit -m "$MSG"\n\n# 5. CIで、許したツール以外を尋ねずに拒否:\nclaude -p "テストを実行して" --allowedTools "Bash(npm test)" "Read" --permission-mode ___  # ← ここを埋める`}
            answer={`#!/bin/bash\n# Claude Code ヘッドレス自動化\n\n# 1. パイプモードで直接プロンプトを渡す:\nclaude -p "package.json の依存関係を分析して"\n\n# 2. ファイル内容をパイプで渡す:\ncat src/index.ts | claude -p "このコードのバグを見つけて"\n\n# 3. JSON 出力フォーマットで実行:\nclaude -p "Hello" --output-format json\n\n# 4. コミットメッセージの自動生成:\nDIFF=$(git diff --staged)\nMSG=$(echo "$DIFF" | claude -p "この差分に対する簡潔なコミットメッセージを日本語で生成して")\ngit commit -m "$MSG"\n\n# 5. CIで、許したツール以外を尋ねずに拒否:\nclaude -p "テストを実行して" --allowedTools "Bash(npm test)" "Read" --permission-mode dontAsk`}
            hints={[
              '対話を始めずに、結果だけを出力して終わるオプションです。2.や4.のコマンドにも付いています',
              '出力の形式（output format）を選ぶオプションです。すぐ後ろに、値のjsonが続きます',
              '「尋ねない」という意味の権限モードです。表の「CI/CD」の行にあります',
            ]}
            keywords={[
              ['claude -p "package.json', 'claude --print "package.json'],
              '"Hello" --output-format json',
              ['--permission-mode dontAsk', '--permission-mode "dontAsk"', '--permission-mode=dontAsk'],
            ]}
          />

        <PageNavigation />
      </div>
    </div>
  );
}
