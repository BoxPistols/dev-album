import { ArrowRight, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import CodingChallenge from '@/components/CodingChallenge';
import OSToggle from '@/components/OSToggle';
import { useOS } from '@/contexts/OSContext';
import { useLocation } from 'wouter';
import StepBadge from '@/components/StepBadge';
import GitTerminal from '@/features/git/ui/GitTerminal';


/**
 * React 実践 - デザイン変更と Git 管理
 * デザイン方針: ジャーニーマップ
 * - React コンポーネントを編集
 * - デザイン変更を実装
 * - Git でバージョン管理
 * - セルフレビューの実践
 */

export default function ModifyReact() {
  const [, navigate] = useLocation();
  const { selectedOS } = useOS();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-primary/5 border-b border-border">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
          <div className="mb-4">
            <StepBadge />
          </div>
          <h1 className="text-4xl font-sans font-bold text-foreground mb-4">
            デザイン変更と Git 管理を実践しよう
          </h1>
          <p className="text-lg text-muted-foreground">
            React アプリのデザインを変更し、Git でバージョン管理します。
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        {/* OS Toggle */}
        <div className="mb-12 flex justify-center">
          <OSToggle />
        </div>

        <section className="mb-12">
          <h2 className="text-3xl font-sans font-bold text-foreground mb-6">
            このページで試す
          </h2>
          <GitTerminal id="react-modify" />
        </section>

        {/* Purpose of This Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-sans font-bold text-foreground mb-6">
            このセクションの目的
          </h2>
          <div className="bg-card border border-border rounded-lg p-8 space-y-6">
            <p className="text-lg text-muted-foreground leading-relaxed">
              React の「ハローワールド」を作成することが目的ではなく、以下を実現することです：
            </p>

            <div className="space-y-4">
              <div className="flex gap-4 pb-4 border-b border-border">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold flex-shrink-0">
                  1
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">React アプリを起動</h4>
                  <p className="text-muted-foreground text-sm">
                    開発サーバーを起動し、ブラウザでアプリを確認できる。
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pb-4 border-b border-border">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold flex-shrink-0">
                  2
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">デザイン変更を実装</h4>
                  <p className="text-muted-foreground text-sm">
                    コンポーネントのテキストや色を変更し、実装スキルを体験。
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pb-4 border-b border-border">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold flex-shrink-0">
                  3
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Git で管理</h4>
                  <p className="text-muted-foreground text-sm">
                    Commit、Push、Pull を実践し、Git の実用性を理解。
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold flex-shrink-0">
                  4
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">セルフレビュー</h4>
                  <p className="text-muted-foreground text-sm">
                    GitHub で自分の変更を確認し、セルフマージを実践。
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-secondary/5 border-l-4 border-secondary p-6 rounded-r-lg">
              <p className="text-muted-foreground">
                これにより、Git での開発体験を得て、自信を持つことができます。
              </p>
            </div>
          </div>
        </section>

        {/* Edit App Component */}
        <section className="mb-12">
          <h2 className="text-3xl font-sans font-bold text-foreground mb-6">
            App.jsx を編集してデザイン変更
          </h2>

          <div className="space-y-8">
            {/* Step 1: Open App.jsx */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  1
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  App.jsx を開く
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                Cursor の左パネルで、「src/App.jsx」をクリックして開いてください。
                Vite の react テンプレートでは、メインコンポーネントは
                src/App.jsx というファイル名で生成されます。
              </p>
            </div>

            {/* Step 2: Edit Content */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  2
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  テキストを変更
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                App.jsx の内容を以下のように編集してください。 テンプレートのロゴは
                src/assets/ に置かれているので、そこから読み込みます。
              </p>

              <CodeBlock
                code={`import { useState } from 'react'\nimport reactLogo from './assets/react.svg'\nimport './App.css'\n\nfunction App() {\n  const [count, setCount] = useState(0)\n\n  return (\n    <section id="center">\n      <img src={reactLogo} width="80" height="80" alt="React logo" />\n      <h1>Welcome to My React App!</h1>\n      <p style={{ fontSize: '18px', color: '#10B981' }}>\n        I'm learning React and Git!\n      </p>\n      <button\n        type="button"\n        className="counter"\n        onClick={() => setCount(count + 1)}\n      >\n        Count is {count}\n      </button>\n    </section>\n  )\n}\n\nexport default App`}
                language="jsx"
                title="App.jsx の編集例"
              />

              <p className="text-muted-foreground mt-4">
                編集内容：
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>見出しを「Welcome to My React App!」に変更</li>
                <li>新しいメッセージを追加</li>
                <li>テキストの色をエメラルドグリーン（#10B981）に変更</li>
              </ul>

              <InfoBox type="info">
                ファイルを保存（Cmd + S / Ctrl + S）すると、ブラウザが自動的に更新されます。
              </InfoBox>
            </div>

            {/* Step 3: Verify Changes */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  3
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  ブラウザで変更を確認
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                ブラウザで http://localhost:5173 を確認して、変更が反映されているか確認してください。
              </p>

              <InfoBox type="success">
                テキストと色が変更されていれば、デザイン変更成功です！
              </InfoBox>
            </div>
          </div>
        </section>

        {/* Git Management */}
        <section className="mb-12">
          <h2 className="text-3xl font-sans font-bold text-foreground mb-6">
            Git でバージョン管理
          </h2>

          <div className="space-y-8">
            {/* Step 1: Initialize Git */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  1
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  Git リポジトリを初期化（初回のみ）
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                開発サーバーは動かしたままにします。Cursorのメニューの「ターミナル」から「新しいターミナル」を選び、開いたほうのターミナルでGitのコマンドを実行します。
              </p>
              <p className="text-muted-foreground mb-4">
                プロジェクトがGitで管理されていない場合は、以下のコマンドで初期化し、いまの状態を最初のコミットに記録してください。
              </p>

              <CodeBlock
                code={`git init\ngit add .\ngit commit -m "Initial commit"\ngit branch -M main`}
                language={selectedOS === 'mac' ? 'bash' : 'powershell'}
                title="Gitリポジトリを初期化して、最初のコミットを作る"
              />

              <p className="text-muted-foreground mt-4">
                「git branch -M main」は、最初のブランチの名前をmainにそろえるコマンドです。Gitの設定によっては、masterという名前で始まるためです。
              </p>
              <p className="text-muted-foreground mt-4 mb-4">
                続けて、GitHubで空のリポジトリ「my-react-app」を作ります。手元のファイルを送るので、「Add README」はOffのままにします。作成できたら、以下のコマンドでmainを送ってください。「your-username」は、自分のユーザー名に置き換えます。
              </p>

              <CodeBlock
                code={`git remote add origin git@github.com:your-username/my-react-app.git\ngit push -u origin main`}
                language={selectedOS === 'mac' ? 'bash' : 'powershell'}
                title="GitHubのリポジトリを登録して、mainをPush"
              />

              <p className="text-muted-foreground mt-4">
                先ほど編集したApp.jsxも、最初のコミットに入ります。見出しの文をもう一度書き換えて保存してから、次のステップに進んでください。
              </p>
              <p className="text-muted-foreground mt-4">
                すでにGitで管理していて、GitHubにも送ってある場合は、このステップをスキップしてください。
              </p>
            </div>

            {/* Step 2: Check Status */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  2
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  変更を確認
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                Cursor のターミナルで、以下のコマンドを実行して、変更を確認してください。
              </p>

              <CodeBlock
                code={`git status`}
                language={selectedOS === 'mac' ? 'bash' : 'powershell'}
                title="Git ステータスを確認"
              />

              <p className="text-muted-foreground mt-4">
                「modified: src/App.jsx」のように、変更されたファイルが表示されます。
              </p>
              <p className="text-muted-foreground mt-4">
                「nothing to commit」と表示されたときは、最初のコミットのあとにApp.jsxを書き換えて保存したか確認してください。
              </p>
            </div>

            {/* Step 3: Create Branch */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  3
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  ブランチを作成
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                実践的な開発を体験するため、ブランチを作成してください。
              </p>

              <CodeBlock
                code={`git checkout -b feature/update-welcome-message`}
                language={selectedOS === 'mac' ? 'bash' : 'powershell'}
                title="ブランチを作成して切り替え"
              />
            </div>

            {/* Step 4: Commit Changes */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  4
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  変更を Commit
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                以下のコマンドで、変更を Commit してください。
              </p>

              <CodeBlock
                code={`git add src/App.jsx\ngit commit -m "Update welcome message and styling"`}
                language={selectedOS === 'mac' ? 'bash' : 'powershell'}
                title="ファイルを Commit"
              />

              <InfoBox type="info">
                コミットメッセージは、変更内容を明確に説明するものにしましょう。
              </InfoBox>
            </div>

            {/* Step 5: View Diff */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  5
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  セルフレビュー：差分を確認
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                Pushする前に、変更内容を確認することが重要です。以下のコマンドで、mainとの差分と、最新のコミットを確認してください。
              </p>

              <CodeBlock
                code={`git diff main\ngit log --oneline -n 3`}
                language={selectedOS === 'mac' ? 'bash' : 'powershell'}
                title="mainとの差分と、最新のコミットを確認"
              />

              <p className="text-muted-foreground mt-4">
                Pushしたあとは、GitHubで確認することもできます。
              </p>

              <InfoBox type="info">
                セルフレビューを習慣づけることで、品質の高いコードを保証できます。
              </InfoBox>
            </div>

            {/* Step 6: Push and Create PR */}
            <div className="bg-card border border-border rounded-lg p-8">
              <div className="flex gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  6
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground self-center">
                  GitHub に Push してセルフマージ
                </h3>
              </div>
              <p className="text-muted-foreground mb-4">
                ブランチを GitHub に Push してください。
              </p>

              <CodeBlock
                code={`git push -u origin feature/update-welcome-message`}
                language={selectedOS === 'mac' ? 'bash' : 'powershell'}
                title="ブランチを Push"
              />

              <p className="text-muted-foreground mt-4">
                GitHub のリポジトリページを開くと、ファイル一覧の上のバナーに「Compare &amp; pull request」というボタンが表示されます。クリックして、Pull Request を作成してください。
              </p>

              <ol className="space-y-2 text-muted-foreground list-decimal list-inside mt-4">
                <li>GitHub のリポジトリページを開く</li>
                <li>ファイル一覧の上のバナーで「Compare &amp; pull request」をクリック</li>
                <li>タイトルと説明を入力（例：「Update welcome message and styling」）</li>
                <li>「Create Pull Request」をクリック</li>
                <li>Pull Request ページで、変更内容を確認</li>
                <li>「Merge pull request」をクリックしてマージ</li>
              </ol>

              <InfoBox type="success">
                セルフレビューとセルフマージを実践しました！これで、実際の開発フローを体験できました。
              </InfoBox>
            </div>
          </div>
        </section>

        {/* Learning Outcomes */}
        <section className="mb-12">
          <h2 className="text-3xl font-sans font-bold text-foreground mb-6">
            学習成果
          </h2>
          <div className="bg-card border border-border rounded-lg p-8 space-y-6">
            <p className="text-lg text-muted-foreground leading-relaxed">
              このマニュアルを完了することで、以下のスキルを習得しました：
            </p>

            <div className="space-y-4">
              <div className="flex gap-4 pb-4 border-b border-border">
                <span className="text-2xl">✓</span>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">環境構築</h4>
                  <p className="text-muted-foreground text-sm">
                    Cursor、Git、Node.js をインストール・設定できる
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pb-4 border-b border-border">
                <span className="text-2xl">✓</span>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">GitHub の基本</h4>
                  <p className="text-muted-foreground text-sm">
                    アカウント作成、リポジトリ管理、SSH 認証ができる
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pb-4 border-b border-border">
                <span className="text-2xl">✓</span>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Git ワークフロー</h4>
                  <p className="text-muted-foreground text-sm">
                    Commit、Push、Pull、ブランチ、マージができる
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pb-4 border-b border-border">
                <span className="text-2xl">✓</span>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">セルフレビュー</h4>
                  <p className="text-muted-foreground text-sm">
                    差分・履歴確認、セルフマージができる
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <span className="text-2xl">✓</span>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">React 開発体験</h4>
                  <p className="text-muted-foreground text-sm">
                    React プロジェクトを起動し、デザイン変更を実装できる
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-secondary/5 border-l-4 border-secondary p-6 rounded-r-lg">
              <p className="text-muted-foreground font-semibold">
                これらのスキルは、実際のプロジェクト開発で即座に活用できます。継続して学習し、さらなるスキルアップを目指しましょう！
              </p>
            </div>
          </div>
        </section>

        {/* コーディングチャレンジ */}
        <section className="mb-12">
          <CodingChallenge
            title="React プロジェクトの Git ワークフローを書いてみよう"
            description="ブランチを作成し、ファイルをステージング・コミットして、GitHub に Push するまでの一連のコマンドを書いてください。"
            initialCode={`# 1. 新しいブランチを作成して切り替え\ngit ___ -b feature/update-welcome-message  # ← ここを埋める\n\n# 2. 変更したファイルをステージング\ngit ___ src/App.jsx  # ← ここを埋める\n\n# 3. コミット\ngit ___ -m "Update welcome message and styling"  # ← ここを埋める\n\n# 4. GitHub に Push\ngit push -u origin feature/update-welcome-message`}
            answer={`# 1. 新しいブランチを作成して切り替え\ngit checkout -b feature/update-welcome-message\n\n# 2. 変更したファイルをステージング\ngit add src/App.jsx\n\n# 3. コミット\ngit commit -m "Update welcome message and styling"\n\n# 4. GitHub に Push\ngit push -u origin feature/update-welcome-message`}
            keywords={[['checkout -b', 'switch -c'], 'add', 'commit']}
            hints={[
              'git checkout -b でブランチ作成と切り替えを同時に行います',
              '変更したファイルは、git addでステージングします',
              'ステージングした変更は、git commit -mで記録します',
            ]}
            preview
          />
        </section>

        {/* Completion */}
        <section className="mb-12">
          <InfoBox type="success" title="React実践が完了！">
            Reactの画面を書き換えて、Gitで記録し、GitHubに送るまでを一通り体験しました。このあとは、実践的な環境構築に続きます。{selectedOS === 'mac' && '次の2ページ（WSL2）はWindows向けなので、MacではGitHub CLIから続けます。'}
          </InfoBox>
        </section>

        {/* Navigation */}
        <div className="flex justify-between items-center gap-3 pt-8 border-t border-border">
          <Button variant="outline" onClick={() => navigate('/git/react/setup')}>戻る</Button>
          {selectedOS === 'mac' ? (
            <Button className="gap-2" onClick={() => navigate('/git/advanced/github-cli')}>
              次へ：GitHub CLIの導入
              <ArrowRight size={20} />
            </Button>
          ) : (
            <Button className="gap-2" onClick={() => navigate('/git/advanced/wsl2')}>
              次へ：WSL2の導入
              <ArrowRight size={20} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
