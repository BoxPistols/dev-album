import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";
import BookmarkButton from "@/components/BookmarkButton";
import StepIndicator from "@/components/StepIndicator";
import SectionBadge from "@/components/SectionBadge";

const permissionCombos = [
  {
    purpose: "ふだんの開発（Auto）",
    options: "--sandbox workspace-write --ask-for-approval on-request",
    behavior:
      "作業フォルダの読み書きとコマンド実行は自動。フォルダの外の編集とネットワークは確認する",
  },
  {
    purpose: "相談と調査だけ",
    options: "--sandbox read-only --ask-for-approval on-request",
    behavior: "読むだけで始まり、サンドボックスを越える操作は確認する",
  },
  {
    purpose: "確認を自動の審査に任せる",
    options: "--approve-for-me",
    behavior: "workspace-writeで動き、承認の依頼を自動の審査へ回す",
  },
  {
    purpose: "使い捨ての隔離環境",
    options: "--dangerously-bypass-approvals-and-sandbox",
    behavior: "承認とサンドボックスを両方とも外す（別名は--yolo）",
  },
];

const extensions = [
  {
    title: "AGENTS.md",
    body: "プロジェクトの指示書。リポジトリのルートから作業フォルダまでの各階層を読み、近いものを優先する。自分用の指示は~/.codex/AGENTS.mdに書く。",
  },
  {
    title: "スキル",
    body: ".agents/skills/と~/.agents/skills/に置く。/skillsか$で呼び出す。CLIは最初にスキルの名前と場所だけを読むので、用途が分かる名前を付ける。",
  },
  {
    title: "サブエージェント",
    body: "「セキュリティとテスト不足を別々のサブエージェントで調べて」のように頼むと並列で動く。/subagentsで様子を見る。1つで進めるよりトークンを多く使う。",
  },
  {
    title: "フック",
    body: ".codex/hooks.jsonか~/.codex/hooks.jsonに、ツールの実行前後などに動かす処理を書く。追加や変更をしたフックは、/hooksで確認して信頼するまで動かない。",
  },
  {
    title: "MCP",
    body: "手元で動くサーバーはcodex mcp add <名前> -- <コマンド>、HTTPのサーバーはcodex mcp add <名前> --url <URL>で足す。設定は~/.codex/config.tomlに入る。",
  },
];

const retired = [
  {
    old: "--full-auto",
    next: "--sandbox workspace-write。承認も自動の審査に回すなら--approve-for-me",
  },
  {
    old: 'approval_policy = "untrusted"',
    next: "設定から消し、on-requestを使う。残っていると起動できないことがある",
  },
  {
    old: "カスタムプロンプト（~/.codex/prompts/）",
    next: "非推奨。スキルへ移す",
  },
  { old: "codex mcp-server", next: "削除された。codex app-serverを使う" },
  {
    old: "-c / --config",
    next: "非推奨。専用のオプションか~/.codex/config.tomlで指定する",
  },
];

export default function OpenAiCodex() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="flex justify-between items-center mb-4">
          <StepIndicator />
          <BookmarkButton />
        </div>

        <div className="mt-8 mb-12">
          <SectionBadge />

          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            OpenAI Codex
          </h1>

          <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
            OpenAIのコーディングエージェント。ターミナルのCLI、IDE拡張、ChatGPTデスクトップアプリ、
            クラウド、GitHubのコードレビューから使える。CLIの説明はバージョン0.180.0で確かめている。
          </p>
        </div>

        <WhyNowBox
          tags={[
            "Codex CLI",
            "ChatGPT",
            "AGENTS.md",
            "サンドボックス",
            "Codex Cloud",
          ]}
        >
          <p>
            Codex は「ローカルの CLI」と「クラウドの非同期エージェント」を
            同じアカウントで行き来できる点が特徴です。手元で対話しながら進める作業と、
            クラウドに委任して並列で走らせる作業を使い分けるスタイルは、
            エージェント活用の次の段階を考えるうえで参考になります。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          {/* ── インストールと始め方 ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              インストールと始め方
            </h2>

            <p className="text-foreground mb-6 leading-relaxed">
              CLI は Rust 製のオープンソース（Apache
              2.0）で、macOS・Linux・Windows（ネイティブ / WSL）に対応する。
            </p>

            <CodeBlock
              language="bash"
              code={`# npm でインストール
npm install -g @openai/codex

# Homebrew (macOS)
brew install --cask codex

# インストールスクリプト（macOS / Linux）
curl -fsSL https://chatgpt.com/codex/install.sh | sh

# インストールスクリプト（WindowsのPowerShell）
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"

# 起動
codex`}
            />

            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              初回起動時に「Sign in with ChatGPT」で認証する。ChatGPT の
              各プラン（Free / Go / Plus / Pro / Business / Edu / Enterprise）に
              Codexの利用枠が含まれている。料金ページでは、CLIやIDE拡張が使えるのはPlus以上で、
              FreeとGoはデスクトップアプリでの利用（順次提供）とされている。別途APIキーを設定すれば、
              CLIをトークン従量課金でも使える。
            </p>

            <InfoBox type="info" title="利用枠の目安">
              利用枠はモデルごとに異なる。2026年12月時点の公式の料金ページでは、Plusプラン（月額$20）の目安は5時間あたり、GPT-6.2
              Solで17〜180メッセージ、GPT-6.3 Astraで18〜150メッセージ。固定の上限ではなく、作業の重さで変わる。Proプランは月額$100・$200・$500から選び、5時間ごとの上限は今のところ無い。
              上限に達した場合は、クレジットの追加かAPIキーの従量課金で継続できる。
            </InfoBox>
          </section>

          {/* ── 基本的な使い方 ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              基本的な使い方
            </h2>

            <CodeBlock
              language="bash"
              code={`# 対話モード
codex

# 直近のセッションを再開
codex resume --last

# 変更を専用のGit worktreeで進める
codex --worktree

# 変更をレビューする（未コミットの変更 / mainとの差分）
codex review --uncommitted
codex review --base main`}
            />

            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              対話の中では<code>/plan</code>で計画を先に立て、<code>/review</code>で変更をレビューし、
              <code>/status</code>でモデルと権限を確かめる。
            </p>

            <h3 className="text-xl font-semibold text-foreground mt-8 mb-4">
              モデルの選び方
            </h3>
            <p className="text-foreground mb-4 leading-relaxed">
              指定しなければ推奨のモデルが使われる。日常の開発はSol系、難しい仕事はAstra系、軽い仕事はLuna系が目安になる。
              選べるモデルは契約で変わり、古いモデルは順に終了するので、<code>/model</code>で今の一覧を確かめる。
              推論の深さも<code>/model</code>で変えられる。
            </p>
          </section>

          {/* ── 承認とサンドボックス ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              承認とサンドボックス
            </h2>

            <p className="text-foreground mb-6 leading-relaxed">
              サンドボックスは「技術的に何ができるか」、承認は「いつ人に確認するか」を決める。
              Gitなどで管理されたフォルダではAuto、それ以外では読み取り専用が推奨される。
              対話中は<code>/permissions</code>で切り替える。
            </p>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="p-3 text-left font-semibold text-foreground">
                      使う場面
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      オプション
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      動き
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {permissionCombos.map((c) => (
                    <tr key={c.purpose} className="border-b border-border">
                      <td className="p-3 font-semibold text-foreground">
                        {c.purpose}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        <code>{c.options}</code>
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {c.behavior}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-foreground mb-4 leading-relaxed">
              サンドボックスはOSの仕組み（macOSはSeatbelt、Linuxはbwrap + seccomp）で実装され、ネットワークは既定で無効。
              workspace-writeでも、<code>.git</code>・<code>.agents</code>・<code>.codex</code>・<code>.aws</code>は読み取り専用で守られる。
            </p>

            <InfoBox type="warning" title="フルアクセスは慎重に">
              <code>--dangerously-bypass-approvals-and-sandbox</code>は、
              CIの使い捨て環境など、影響する範囲を限れる場面だけで使う。
            </InfoBox>
          </section>

          {/* ── codex exec ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              スクリプトから使う（codex exec）
            </h2>

            <p className="text-foreground mb-6 leading-relaxed">
              <code>codex exec</code>は既定で読み取り専用。編集まで任せるときは<code>--sandbox workspace-write</code>を付ける。
              途中経過は標準エラー出力に、最後の答えだけが標準出力に出る。
            </p>

            <CodeBlock
              language="bash"
              code={`# 調べるだけ（既定は読み取り専用）
codex exec "テストの失敗原因を調べて"

# ファイルの編集まで任せる
codex exec --sandbox workspace-write "テストの失敗を直して"

# 最後の答えをファイルに保存する
codex exec -o summary.md "リポジトリの構成を要約して"

# 答えの形をJSON Schemaで決める
codex exec --output-schema ./schema.json -o result.json "変更の危険な点を挙げて"

# 途中経過をJSON Linesで受け取る
codex exec --json "リポジトリの構成を要約して" | jq

# 直前の実行を引き継いで続ける
codex exec resume --last "見つけた問題を直して"`}
            />

            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              <code>resume</code>は元の実行のサンドボックスを引き継ぐ。読み取り専用で調べた後に編集へ進むなら、
              <code>codex exec --sandbox workspace-write resume --last</code>のように<code>resume</code>の前に書く。
            </p>

            <InfoBox type="info" title="プロジェクトの設定は、信頼した後に読まれる">
              <code>codex exec</code>と<code>codex review</code>が<code>.codex/</code>の設定とMCPサーバーを読むのは、信頼済みのプロジェクトだけ。
              中身を確かめたうえで<code>--trust</code>を付けると、信頼が保存され、次回からも有効になる。
              プロジェクトのMCPサーバーはサンドボックスの外でコマンドを動かせる。
            </InfoBox>
          </section>

          {/* ── 拡張のしくみ ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              指示書・スキル・フック・MCP
            </h2>

            <div className="space-y-4">
              {extensions.map((e) => (
                <div
                  key={e.title}
                  className="p-6 rounded-lg border border-border bg-card"
                >
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {e.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {e.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* ── CLI以外の使い方 ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              クラウド・GitHub・アプリ
            </h2>

            <div className="space-y-4">
              <div className="p-6 rounded-lg border border-border bg-card">
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  Codex Cloud
                </h3>
                <p className="text-muted-foreground">
                  手元のPCを閉じても進む作業場所。Webとデスクトップアプリでは「Work in」でCloudを選び、モバイルではCodexを開く。
                  CLIからは<code>codex --cloud</code>で始める。GitHubかGitLabをつなぐと、結果をPRにできる。
                </p>
              </div>

              <div className="p-6 rounded-lg border border-border bg-card">
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  GitHubのコードレビュー
                </h3>
                <p className="text-muted-foreground">
                  PRのコメントに<code>@codex review</code>と書くと、重大な問題（P0とP1）に絞ったレビューが付く。
                  セキュリティを詳しく見るときは<code>@codex security review</code>を使う（リサーチプレビュー）。
                  設定でPRごとに自動で走らせることもでき、見てほしい観点はAGENTS.mdの「Code Review Rules」に書く。
                </p>
              </div>

              <div className="p-6 rounded-lg border border-border bg-card">
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  デスクトップアプリとIDE
                </h3>
                <p className="text-muted-foreground">
                  CodexはChatGPTデスクトップアプリに入っていて、macOSとWindowsでは<code>codex app</code>で開ける。
                  VS Code・Cursor・Windsurfには拡張があり、XcodeとJetBrainsのIDEにはそれぞれの統合機能がある。
                </p>
              </div>
            </div>
          </section>

          {/* ── 廃止された物 ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              廃止された書き方と移り先
            </h2>

            <p className="text-foreground mb-6 leading-relaxed">
              古い記事やスクリプトに残っていたら、次のように置き換える。
            </p>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="p-3 text-left font-semibold text-foreground">
                      以前の書き方
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      今の書き方
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {retired.map((r) => (
                    <tr key={r.old} className="border-b border-border">
                      <td className="p-3 font-semibold text-foreground">
                        <code>{r.old}</code>
                      </td>
                      <td className="p-3 text-muted-foreground">{r.next}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ── Claude Code との違い ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              Claude Code との違い
            </h2>

            <p className="text-foreground mb-6 leading-relaxed">
              CLI・IDE・クラウド・GitHub連携という構成はよく似ている。特性の違いを整理する。
            </p>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="p-3 text-left font-semibold text-foreground">
                      観点
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      OpenAI Codex
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      Claude Code
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      モデル
                    </td>
                    <td className="p-3 text-muted-foreground">
                      GPT ファミリー（OpenAI）
                    </td>
                    <td className="p-3 text-muted-foreground">
                      Claude ファミリー（Anthropic）
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      契約の入口
                    </td>
                    <td className="p-3 text-muted-foreground">
                      ChatGPTアカウント。CLIはPlus以上（APIキーでも可）
                    </td>
                    <td className="p-3 text-muted-foreground">
                      Claude サブスクリプションまたは API
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      コンテキストファイル
                    </td>
                    <td className="p-3 text-muted-foreground">AGENTS.md</td>
                    <td className="p-3 text-muted-foreground">
                      CLAUDE.md。CLAUDE.mdが無ければAGENTS.mdを読む
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      クラウド実行
                    </td>
                    <td className="p-3 text-muted-foreground">
                      Codex Cloud（Web・モバイル・アプリ・codex --cloud）
                    </td>
                    <td className="p-3 text-muted-foreground">
                      クラウドセッション（claude.ai/code・モバイル・アプリ・claude --cloud）
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      CLI 実装
                    </td>
                    <td className="p-3 text-muted-foreground">
                      Rust 製・オープンソース（Apache 2.0）
                    </td>
                    <td className="p-3 text-muted-foreground">
                      プラットフォーム別のネイティブバイナリ・クローズドソース（npm
                      経由でも同じバイナリが入り、実行時に Node.js は使わない）
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <InfoBox type="info" title="既に ChatGPT を契約しているなら">
              ChatGPTのPlus以上を契約済みであれば、追加費用なしでCodexのCLIを試せる。逆にClaude
              のサブスクリプションを軸にしているなら、Codex は API
              従量課金でスポット的に比較検証する、という始め方が現実的だ。
            </InfoBox>
          </section>

          {/* ── Quiz ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              理解度チェック
            </h2>

            <div className="space-y-6">
              <Quiz
                question="Codex CLI が既定でネットワークアクセスを扱う方針として正しいのはどれ？"
                options={[
                  { label: "常に自由にアクセスできる" },
                  {
                    label:
                      "サンドボックスで既定は無効。必要な場合は設定や承認で許可する",
                    correct: true,
                  },
                  { label: "HTTPS のみ自動許可される" },
                  { label: "ネットワーク機能自体が存在しない" },
                ]}
                explanation="Codex のサンドボックス（macOS は Seatbelt、Linux は bwrap + seccomp）ではネットワークアクセスが既定で無効です。ワークスペース外の操作やネットワークが必要な場合は承認フローや設定（network_access）で明示的に許可します。"
              />

              <Quiz
                question="スクリプトや CI から Codex を非対話で実行するコマンドはどれ？"
                options={[
                  { label: "codex run" },
                  { label: "codex --headless" },
                  { label: "codex exec", correct: true },
                  { label: "codex batch" },
                ]}
                explanation="codex execは依頼を渡して非対話で実行します。既定は読み取り専用で、編集まで任せるときは--sandbox workspace-writeを付けます。--jsonで途中経過をJSON Linesで、--output-schemaで決めた形の答えを受け取れます。"
              />
            </div>
          </section>

          {/* ── Reference Links ── */}
          <section>
            <ReferenceLinks
              links={[
                {
                  title: "OpenAI Codex 公式ドキュメント",
                  url: "https://learn.chatgpt.com/docs",
                  description: "CLI・IDE・クラウドの全体像と各機能の一次情報",
                },
                {
                  title: "openai/codex (GitHub)",
                  url: "https://github.com/openai/codex",
                  description: "CLI のソースコード・インストール手順・README",
                },
                {
                  title: "Codex Non-interactive mode",
                  url: "https://learn.chatgpt.com/docs/non-interactive-mode",
                  description: "codex execの権限・出力・再開のしかた",
                },
                {
                  title: "Codex Pricing",
                  url: "https://learn.chatgpt.com/docs/pricing",
                  description: "プラン別の利用枠・クレジット・API 従量課金",
                },
                {
                  title: "Codex Approvals & Security",
                  url: "https://learn.chatgpt.com/docs/agent-approvals-security",
                  description: "承認モードとサンドボックスの仕様",
                },
              ]}
            />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
