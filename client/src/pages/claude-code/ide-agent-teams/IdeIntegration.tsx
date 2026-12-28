import { Monitor, Code, Puzzle, Keyboard, Settings, Layout } from 'lucide-react';
import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import PageNavigation from '@/components/PageNavigation';
import BookmarkButton from '@/components/BookmarkButton';
import StepIndicator from '@/components/StepIndicator';
import SectionBadge from '@/components/SectionBadge';
import CodingChallenge from '@/components/CodingChallenge';

export default function IdeIntegration() {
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
            VS Code・JetBrains 連携
          </h1>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed font-medium">
            Claude Code を IDE に統合し、エディタ上から直接 AI アシスタントを活用するワークフローを構築する。
          </p>
        </div>

        <div className="space-y-12 mt-8">
          {/* VS Code 連携 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Code className="text-[var(--claude-primary)]" />
              VS Code 連携
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              Claude Code は VS Code の統合ターミナルで動作するだけでなく、専用の拡張機能を通じてエディタとシームレスに統合できます。
            </p>

            <div className="space-y-6">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-3">拡張機能のインストール</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  VS Code Marketplace から Claude Code 拡張機能をインストールします。
                </p>
                <CodeBlock language="bash" code={`# VS Code のコマンドラインからインストール
code --install-extension anthropic.claude-code

# または VS Code 内で
# Cmd+Shift+X → "Claude Code" を検索 → インストール`} />
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-3">主要な機能</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: 'インラインチャット', desc: 'エディタ内で直接 Claude と対話。選択したコードをコンテキストとして自動送信' },
                    { label: 'ターミナル統合', desc: 'VS Code のターミナルパネルに Claude Code セッションを統合' },
                    { label: 'ファイル同期', desc: 'エディタで開いているファイルをコンテキストとして自動認識' },
                    { label: 'diff プレビュー', desc: 'Claude の提案する変更を VS Code の diff ビューでプレビュー' },
                  ].map(item => (
                    <div key={item.label} className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <h5 className="font-bold text-xs text-[var(--claude-primary)] mb-1">{item.label}</h5>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold mb-2">キーボードショートカット</h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-900">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">ショートカット</th>
                        <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">動作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {[
                        ['Cmd+Esc (macOS)', 'Focus Input: エディタと Claude の間でフォーカスを切り替える'],
                        ['Alt+Y (Windows) / Ctrl+Esc (Linux)', 'Focus Input: エディタとClaudeの間でフォーカスを切り替える'],
                        ['Cmd+Shift+Esc (macOS) / Shift+Alt+Y (Windows) / Ctrl+Shift+Esc (Linux)', 'Open in New Tab: 新しい会話をエディタタブとして開く'],
                        ['Cmd+Shift+P → "Claude"', 'Claude Code コマンドの一覧を表示'],
                      ].map(([key, desc]) => (
                        <tr key={key} className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-3 font-mono font-bold text-[var(--claude-primary)] whitespace-nowrap">{key}</td>
                          <td className="px-4 py-3 text-muted-foreground">{desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>

          {/* JetBrains 連携 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Puzzle className="text-[var(--claude-primary)]" />
              JetBrains 連携
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              IntelliJ IDEA、WebStorm、PyCharm などの JetBrains IDE でも Claude Code プラグインが利用可能です。
            </p>

            <div className="space-y-6">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-3">プラグインのインストール</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  プラグインにCLIは含まれません。先に<code>claude</code>コマンドをインストールしてから、JetBrains Marketplaceでプラグインを入れます。
                </p>
                <CodeBlock language="text" code={`Settings → Plugins → Marketplace
→ "Claude Code" を検索 → Install → IDE を再起動`} />
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-lg font-bold mb-3">JetBrainsで使える機能</h3>
                <div className="space-y-3">
                  {[
                    { label: '差分の表示', desc: 'Claudeの変更を、ターミナルではなくIDEの差分ビューアで開く。/configのDiff toolで切り替えられる。' },
                    { label: '選択範囲と診断の共有', desc: '選択中のコードや開いているタブが自動で伝わる。lintや構文エラーなど、IDEの診断もClaudeが読める。' },
                    { label: 'Cmd+Option+K / Alt+Ctrl+K', desc: '@src/auth.ts#L1-99のようなファイル参照を入力欄に入れる。' },
                    { label: '統合ターミナル', desc: 'Claude CodeはIDEの統合ターミナルで動く。外のターミナルで動かしているときは、/ideでIDEにつなぐ。' },
                    { label: 'Cmd+Esc / Ctrl+Esc', desc: 'JetBrains ではクイック起動に割り当てられ、エディタから Claude Code を直接開く。VS Code の同じキー（Focus Input）とは動作が異なる。' },
                  ].map(item => (
                    <div key={item.label} className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <h5 className="font-bold text-xs text-[var(--claude-primary)] mb-1">{item.label}</h5>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ターミナル統合 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Monitor className="text-[var(--claude-primary)]" />
              ターミナル統合のセットアップ
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              IDE の拡張機能を使わず、統合ターミナルから直接 Claude Code を使う場合のセットアップ手順です。
            </p>

            <CodeBlock language="bash" code={`# Claude Codeを起動し、セッションの中で実行する
claude
> /terminal-setup

# 実行内容はターミナルごとに異なる
# - VS Code / Cursor / Devin Desktop / Alacritty 0.16より前 / Zed
#   → Shift+Enter のキーバインドを設定ファイルに書き込む
# - iTerm2 → クリップボードアクセスの許可（/copy 用）
# - Apple Terminal → Option as Meta の有効化とベルの無効化`} />

            <InfoBox type="info" title="Shift+Enter の対応状況">
              <p className="mb-2">
                デフォルトでは Enter でプロンプトが送信されます。改行を入れるには Ctrl+J、または <code>\</code> を打ってから Enter。この 2 つはどのターミナルでも設定なしで動きます。
              </p>
              <p className="mb-2">
                Shift+Enterはターミナルによって対応が分かれます。Ghostty / Kitty / iTerm2 / WezTerm / Warp / Windows Terminal 1.25以降は設定なしで動作。VS Code / Cursor / Devin Desktop / Alacritty 0.16より前 / Zedは<code>/terminal-setup</code>を1度実行します。Alacritty 0.16以降などkittyキーボードプロトコル対応の端末は、Claude Code v2.1.269以降なら設定なしで動作します。
              </p>
              <p>
                gnome-terminal、1.25より前のWindows Terminal、JetBrains IDE（PyCharm / Android Studio等）のターミナルではShift+Enterを使えないため、Ctrl+Jか<code>\</code> + Enterを使います。
              </p>
            </InfoBox>
          </section>

          {/* デスクトップアプリ */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Layout className="text-[var(--claude-primary)]" />
              デスクトップアプリ
            </h2>
            <p className="leading-relaxed mb-6 text-muted-foreground">
              Claude Code はスタンドアロンのデスクトップアプリとしても利用可能です。IDE に依存せず、独立した環境で Claude Code を使用したい場合に便利です。
            </p>

            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <h3 className="text-lg font-bold mb-3">デスクトップアプリの特徴</h3>
              <ul className="space-y-2">
                {[
                  '複数のセッションを並べて動かし、サイドバーで切り替えられる',
                  '変更の差分を画面で確かめ、コメントを付けられる',
                  '動かしているアプリを、アプリ内のブラウザでプレビューできる',
                ].map(item => (
                  <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-[var(--claude-primary)] mt-1">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 実践的な使い分け */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Settings className="text-[var(--claude-primary)]" />
              実践的な使い分け
            </h2>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">環境</th>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">適したケース</th>
                    <th className="px-4 py-3 text-left font-medium text-foreground border-b border-slate-200 dark:border-slate-800">利点</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[
                    ['ターミナル (CLI)', 'スクリプト連携、ヘッドレス実行、複数セッションの並行運用', '柔軟性が高い、環境非依存'],
                    ['VS Code 拡張機能', 'Web フロントエンド開発、TypeScript プロジェクト', 'エディタとのシームレスな統合'],
                    ['JetBrainsプラグイン', 'Java/Kotlin開発、大規模プロジェクト', 'IDEの差分ビューアや診断との連携'],
                    ['デスクトップアプリ', 'IDEを使わない開発、スタンドアロン利用', '複数セッションの並行作業、差分の確認'],
                  ].map(([env, useCase, benefit]) => (
                    <tr key={env} className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3 font-bold text-[var(--claude-primary)] whitespace-nowrap">{env}</td>
                      <td className="px-4 py-3 text-muted-foreground">{useCase}</td>
                      <td className="px-4 py-3 text-muted-foreground">{benefit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <InfoBox type="info" title="CLI との併用がおすすめ">
              IDE 統合と CLI は排他ではありません。IDE のターミナルパネルで Claude Code を起動するハイブリッド構成が実用的です。CLI の柔軟性（セッション再開・ヘッドレス実行）の恩恵を受けつつ、IDE の機能も活用できます。
            </InfoBox>
          </section>

          {/* Keyboard 操作 */}
          <section>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              <Keyboard className="text-[var(--claude-primary)]" />
              IDE 共通の操作ヒント
            </h2>
            <div className="space-y-4">
              {[
                { title: 'コンテキストの活用', desc: 'エディタで開いているファイルは自動的にコンテキストとして認識されます。@file メンションで明示的にファイルを指定することも可能です。' },
                { title: 'ワークスペース設定', desc: 'プロジェクトルートに CLAUDE.md を配置することで、IDE の種類に関係なく一貫した指示をエージェントに伝えられます。' },
                { title: '複数ウィンドウでの利用', desc: '異なるプロジェクトを別々の IDE ウィンドウで開き、それぞれに独立した Claude Code セッションを起動できます。' },
              ].map(item => (
                <div key={item.title} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                  <h4 className="font-bold text-sm mb-1">{item.title}</h4>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <CodingChallenge
            preview
            previewType="terminal"
            title="IDE 連携のセットアップコマンドを書こう"
            description="VS Code 拡張機能のインストールとターミナル統合のセットアップコマンドを書いてください。"
            initialCode={`# IDE 連携セットアップ\n\n# 1. VS Code に Claude Code 拡張機能をインストール:\ncode ___ anthropic.claude-code  # ← ここを埋める\n\n# 2. ターミナル統合のセットアップ（Shift+Enter有効化）:\nclaude\n> ___  # ← ここを埋める（セッションの中で打つコマンド）\n\n# 3. VS Code でフォーカスを切り替えるショートカット（macOS）:\n# Cmd+Esc（Focus Input）\n\n# 4. VS Code コマンドパレットから Claude を検索:\n# Cmd+Shift+P → "Claude"`}
            answer={`# IDE 連携セットアップ\n\n# 1. VS Code に Claude Code 拡張機能をインストール:\ncode --install-extension anthropic.claude-code\n\n# 2. ターミナル統合のセットアップ（Shift+Enter有効化）:\nclaude\n> /terminal-setup\n\n# 3. VS Code でフォーカスを切り替えるショートカット（macOS）:\n# Cmd+Esc（Focus Input）\n\n# 4. VS Code コマンドパレットから Claude を検索:\n# Cmd+Shift+P → "Claude"`}
            hints={[
              'code --install-extension で VS Code 拡張機能をCLIからインストールできます',
              '/terminal-setupは、Claude Codeを起動してから打つスラッシュコマンドです。Shift+Enterで改行できるようになります',
            ]}
            keywords={['--install-extension', '/terminal-setup']}
          />

        <PageNavigation />
      </div>
    </div>
  );
}
