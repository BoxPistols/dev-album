import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";
import BookmarkButton from "@/components/BookmarkButton";
import StepIndicator from "@/components/StepIndicator";
import SectionBadge from "@/components/SectionBadge";

const agentModes = [
  {
    mode: "auto",
    behavior:
      "ファイルの編集と安全なコマンドは確認なしで進む。サンドボックスの外へ出るコマンドは、別のエージェントが先に審査する。取り消せない操作の前には確認が入る",
  },
  {
    mode: "default",
    behavior:
      "編集やコマンドの前に確認を求める。/configでの表示名は「request review」",
  },
  {
    mode: "accept-edits",
    behavior: "作業フォルダの中のファイル編集を確認なしで進める",
  },
  {
    mode: "plan",
    behavior: "調べて計画を書くところで止まり、確認を受けてから編集へ進む",
  },
];

const exitCodes = [
  {
    situation: "最後まで終わった",
    code: "0",
    result: "statusはSUCCESS。finished_reasonは付かない",
  },
  {
    situation: "--print-timeoutの時間が来て途中で切れた",
    code: "3",
    result: "finished_reasonはprint_timeout。回答は途中まで",
  },
  {
    situation: "モデルやエージェントのエラーで終わった",
    code: "3",
    result:
      "finished_reasonはerror。標準エラー出力にAGY_ERRORで始まる行が出る",
  },
  {
    situation: "Ctrl+Cなどで取り消した",
    code: "0以外",
    result: "finished_reasonはinterrupted",
  },
  {
    situation: "--json-schemaに渡したスキーマが正しくない",
    code: "1",
    result: "モデルを呼ぶ前に止まる",
  },
];

const instructionFiles = [
  {
    place: "AGENTS.md / GEMINI.md",
    role: "プロジェクトの指示書。AGENTS.mdはCodexなどと共用できる",
  },
  {
    place: ".agents/rules/*.md",
    role: "話題ごとに分けたプロジェクトのルール",
  },
  {
    place: ".agents/skills/",
    role: "プロジェクトのスキル。1つのフォルダにSKILL.mdを1つ置く",
  },
  {
    place: "~/.agents/skills/",
    role: "自分のすべてのプロジェクトで使うスキル。同じ名前なら~/.geminiの側が優先される",
  },
  {
    place: "~/.gemini/config/",
    role: "自分用のAGENTS.md・GEMINI.md・rules/と、MCPの設定（mcp_config.json）",
  },
];

const migrations = [
  {
    topic: "主な対象",
    gemini:
      "Gemini Code Assist Standard / EnterpriseかCode Assist for GitHubを使う組織。従来の有料APIキーとVertex AIのキーも使える",
    agy: "個人の無料利用、Google AI Pro / Ultra、Google Cloud",
  },
  {
    topic: "モデル",
    gemini: "Gemini 4以降に向けた調整はされていない",
    agy: "Gemini 4系を含む新しいモデル",
  },
  {
    topic: "1回だけの実行",
    gemini: "gemini -p \"依頼\"",
    agy: "agy -p \"依頼\"",
  },
  {
    topic: "承認の切り替え",
    gemini: "--approval-mode（default / auto_edit / plan / yolo）",
    agy: "--mode（auto / accept-edits / plan）",
  },
  {
    topic: "指示書",
    gemini: "GEMINI.md",
    agy: "GEMINI.mdとAGENTS.md。今あるGEMINI.mdはそのまま使える",
  },
  {
    topic: "MCPの設定",
    gemini: "settings.jsonのmcpServers",
    agy: "~/.gemini/config/mcp_config.json",
  },
  {
    topic: "拡張機能",
    gemini: "Gemini CLIの拡張機能",
    agy: "プラグイン。agy plugin import geminiで取り込む",
  },
];

export default function AntigravityCli() {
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
            Antigravity CLI（agy）
          </h1>

          <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
            Googleのターミナル向けAIエージェント。コマンド名は<code>agy</code>。
            Gemini CLIの個人の無料利用とGoogle AI Pro / Ultraでの利用は、2026-06-18にこちらへ移った。
            このページはバージョン1.6.4の更新履歴とヘルプで確かめた内容で書いている。
          </p>
        </div>

        <WhyNowBox
          tags={["Antigravity CLI", "agy", "Google", "Agent Mode", "MCP"]}
        >
          <p>
            Antigravity CLIは、デスクトップアプリのAntigravity 2.0と同じエージェントエンジンで動きます。
            設定と権限は両方で同期され、ターミナルの会話をアプリへ書き出して続けることもできます。
            AGENTS.mdや.agents/skillsのように、ほかのエージェントと共用できるファイルも読みます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          {/* ── インストールとログイン ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              インストールとログイン
            </h2>

            <CodeBlock
              language="bash"
              code={`# macOS / Linux
curl -fsSL https://antigravity.google/cli/install.sh | bash

# Homebrew
brew install --cask antigravity-cli

# Windows（PowerShell）
irm https://antigravity.google/cli/install.ps1 | iex`}
            />

            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              インストールスクリプトで入れた場合は自動で更新され、<code>agy update</code>でも更新できる。
              Homebrewで入れた場合は自動更新が止まっているので、<code>brew upgrade --cask antigravity-cli</code>を使う。
            </p>

            <CodeBlock
              language="bash"
              code={`# ログイン（ブラウザが開く）
agy login

# ブラウザを開けない環境では、表示されたURLで認証してコードを貼る
agy login --no-browser

# ログイン済みかを確かめる（済みなら終了コード0、まだなら1）
agy login --status`}
            />

            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              Gemini APIのキーでも使える。環境変数<code>GEMINI_API_KEY</code>を設定し、
              <code>~/.gemini/antigravity-cli/settings.json</code>に
              <code>{'"modelProvider": "gemini"'}</code>を書く。
            </p>

            <InfoBox type="info" title="データの扱い">
              READMEによると、利用中のやり取りは製品の改善のためにGoogleが収集し、設定からいつでも止められる。
              仕事のコードで使う前に、この設定と組織の決まりを確かめておく。
            </InfoBox>
          </section>

          {/* ── 基本的な使い方 ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              基本的な使い方
            </h2>

            <CodeBlock
              language="bash"
              code={`# 対話を始める
agy

# 最初の依頼を添えて対話を始める
agy -i "このリポジトリの構成を説明して"

# 直近の会話を続ける
agy --continue

# IDを指定して会話を再開する
agy --resume <会話のID>`}
            />

            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              対話の中では<code>@</code>でファイルを参照し、<code>!</code>でシェルコマンドを実行する。
              よく使うスラッシュコマンドは次のとおり。
            </p>

            <CodeBlock
              language="bash"
              code={`/model        # モデルと推論の深さを選ぶ
/usage        # 利用枠の残りを見る
/config       # Agent Modeなどの設定
/permissions  # 許可・拒否のルール
/context      # コンテキストの使用量
/skills       # 使えるスキルの一覧
/mcp          # MCPサーバーの状態
/resume       # 過去の会話を開く
/rewind       # 前の発言まで戻る
/help         # コマンドとショートカット`}
            />

            <h3 className="text-xl font-semibold text-foreground mt-8 mb-4">
              モデルと利用枠
            </h3>
            <p className="text-foreground mb-4 leading-relaxed">
              選べるモデルは契約とログイン方法で変わる。対話中は<code>/model</code>、ターミナルからは<code>agy models</code>で一覧を見て、
              起動時に<code>--model</code>と<code>--effort</code>で指定する。
              利用枠の残りは<code>/usage</code>か<code>agy usage</code>で確かめる。
            </p>
          </section>

          {/* ── Agent Mode ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              Agent Mode — どこまで任せるか
            </h2>

            <p className="text-foreground mb-6 leading-relaxed">
              確認なしで進める範囲は「Agent Mode」で決める。バージョン1.5.7から、既定はdefaultではなくautoになった。
              <code>agy -p</code>の実行も同じで、起動してすぐに編集とコマンドが進む。
            </p>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="p-3 text-left font-semibold text-foreground">
                      モード
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      動き
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {agentModes.map((m) => (
                    <tr key={m.mode} className="border-b border-border">
                      <td className="p-3 font-semibold text-foreground whitespace-nowrap">
                        {m.mode}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {m.behavior}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <CodeBlock
              language="bash"
              code={`# 計画だけを立てる
agy --mode plan

# 編集は任せ、コマンドは確認する
agy --mode accept-edits

# コマンドをサンドボックスの中で動かす
agy --sandbox`}
            />

            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              対話中は<code>Shift+Tab</code>で切り替わる。毎回確認する動きを既定に戻すには、
              <code>/config</code>のAgent Modeで「request review」を選ぶ。
            </p>

            <InfoBox type="info" title="autoを使えない環境">
              autoはターミナルのサンドボックスを前提にしている。Windows 11のバージョン24H2より前のWindowsと、
              非特権ユーザー名前空間を制限しているLinuxでは使えず、defaultで始まる。
              Gemini Enterpriseのアカウントにも提供されない。使えない理由は<code>/config</code>のAgent Modeに表示される。
            </InfoBox>

            <InfoBox type="warning" title="autoは作業フォルダの外にも届く">
              autoは作業フォルダの外のファイルも確認なしで読む。別のGitリポジトリの中の編集や、新しいファイルの追加も確認なしで進むことがある。
              触れてほしくない場所は<code>/permissions</code>で拒否のルールにする。
              <code>--dangerously-skip-permissions</code>は確認をすべて省くので、使い捨ての環境に限る。
            </InfoBox>
          </section>

          {/* ── スクリプトから使う ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              スクリプトから使う（agy -p）
            </h2>

            <p className="text-foreground mb-6 leading-relaxed">
              <code>-p</code>（<code>--print</code>）は依頼を1回だけ実行し、答えを出して終わる。依頼文は<code>-p</code>のすぐ後ろに書く。
            </p>

            <CodeBlock
              language="bash"
              code={`# 答えを文章で受け取る
agy -p "このリポジトリの構成を要約して"

# JSONで受け取る
agy -p "依存関係を一覧にして" --output-format json

# 進み具合を1行ずつのJSONで受け取る
agy -p "テストの失敗原因を調べて" --output-format stream-json

# 答えの形をJSON Schemaで決め、5分で打ち切る
agy -p "変更の危険な点を挙げて" --output-format json \\
  --json-schema ./review.schema.json --print-timeout 5m`}
            />

            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              <code>--json-schema</code>はスキーマの文字列かファイルのパスを受け取る。いちばん外側は
              <code>{'"type": "object"'}</code>にする。
              <code>--print-timeout</code>を付けないと、終わるまで待つ。
            </p>

            <p className="text-foreground mb-4 leading-relaxed">
              途中で切れた答えを完成した答えとして扱わないよう、終了コードと、JSONの結果にある
              <code>status</code>・<code>finished_reason</code>を見る。
            </p>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="p-3 text-left font-semibold text-foreground">
                      起きたこと
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      終了コード
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      結果の読み方
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {exitCodes.map((e) => (
                    <tr key={e.situation} className="border-b border-border">
                      <td className="p-3 font-semibold text-foreground">
                        {e.situation}
                      </td>
                      <td className="p-3 text-muted-foreground whitespace-nowrap">
                        {e.code}
                      </td>
                      <td className="p-3 text-muted-foreground">{e.result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <InfoBox type="warning" title="-pでは、計画モードでも止まらない">
              <code>-p</code>には計画を確認する人がいないので、<code>--mode plan</code>を付けても計画の確認は自動で通り、作業が先へ進む。
              読むだけの依頼でもファイルが変わる可能性はある。変えられて困るときは、<code>git worktree add</code>で作った使い捨ての場所で動かす。
            </InfoBox>

            <InfoBox type="info" title="終了コード0でも中身を確かめる">
              権限が足りずにコマンドが拒否されただけでは、実行全体の失敗にならず、終了コードは0のことがある。
              ファイルの変更まで任せたときは、<code>git diff</code>とテストで結果を確かめる。
            </InfoBox>
          </section>

          {/* ── 指示書・スキル・MCP ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              指示書・スキル・MCP
            </h2>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="p-3 text-left font-semibold text-foreground">
                      置き場所
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      役割
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {instructionFiles.map((f) => (
                    <tr key={f.place} className="border-b border-border">
                      <td className="p-3 font-semibold text-foreground">
                        <code>{f.place}</code>
                      </td>
                      <td className="p-3 text-muted-foreground">{f.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-foreground mb-4 leading-relaxed">
              MCPサーバーは<code>agy mcp</code>で管理する。オプションはサーバーの名前より前に書く。
            </p>

            <CodeBlock
              language="bash"
              code={`# 手元で動くサーバーを足す
agy mcp add fs npx -y @modelcontextprotocol/server-filesystem ./docs

# HTTPのサーバーを足す
agy mcp add --header "Authorization: Bearer <トークン>" api https://example.com/mcp

# 一覧・停止・削除
agy mcp list
agy mcp disable fs
agy mcp remove fs`}
            />

            <h3 className="text-xl font-semibold text-foreground mt-8 mb-4">
              プラグインの取り込みとエディタ連携
            </h3>
            <CodeBlock
              language="bash"
              code={`# Claude Codeに入れたプラグインを取り込む
agy plugin import claude

# Gemini CLIの拡張機能を取り込む
agy plugin import gemini

# 取り込んだ物を確かめる
agy plugin list

# ACP対応のエディタから呼ぶサーバーとして動かす
agy acp`}
            />
            <p className="text-foreground mt-6 mb-4 leading-relaxed">
              <code>agy plugin import claude</code>は、Claude Codeで無効にしているプラグインと、1つのプロジェクトだけに入れたプラグインを飛ばす。
              変換できないフックやMCPサーバーは警告に出る。
              <code>agy acp</code>はAgent Client Protocol（エディタとエージェントをつなぐ共通の決まり）のサーバーで、ふだんはエディタの設定に書いて起動させる。
            </p>
          </section>

          {/* ── Gemini CLI ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              Gemini CLIを使い続ける場合と移り方
            </h2>

            <p className="text-foreground mb-6 leading-relaxed">
              Gemini CLI（<code>gemini</code>）は、組織のライセンスやAPIキーで使う人に向けて提供が続いている。
              インストールは<code>npm install -g @google/gemini-cli</code>で行う。
              Homebrewの<code>gemini-cli</code>は2026-12-18に無効になり、代わりに<code>antigravity-cli</code>が案内されている。
            </p>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="p-3 text-left font-semibold text-foreground">
                      観点
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      Gemini CLI
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      Antigravity CLI
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {migrations.map((m) => (
                    <tr key={m.topic} className="border-b border-border">
                      <td className="p-3 font-semibold text-foreground">
                        {m.topic}
                      </td>
                      <td className="p-3 text-muted-foreground">{m.gemini}</td>
                      <td className="p-3 text-muted-foreground">{m.agy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-foreground mb-4 leading-relaxed">
              移るときは、<code>agy</code>を入れてログインし、<code>agy plugin import gemini</code>で拡張機能を取り込む。
              MCPサーバーは<code>agy mcp add</code>で登録し直し、スクリプトの<code>gemini -p</code>を<code>agy -p</code>へ替える。
              既定の承認のしかたが違うので、最初は対話で<code>--mode plan</code>から始めて動きを確かめる。
            </p>
          </section>

          {/* ── Claude Codeとの違い ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              Claude Codeとの違い
            </h2>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="p-3 text-left font-semibold text-foreground">
                      観点
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      Antigravity CLI
                    </th>
                    <th className="p-3 text-left font-semibold text-foreground">
                      Claude Code
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      無料での利用
                    </td>
                    <td className="p-3 text-muted-foreground">
                      個人のGoogleアカウントで始められる
                    </td>
                    <td className="p-3 text-muted-foreground">
                      サブスクリプションまたはAPIの従量課金が前提
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      指示書
                    </td>
                    <td className="p-3 text-muted-foreground">
                      AGENTS.md / GEMINI.md
                    </td>
                    <td className="p-3 text-muted-foreground">
                      CLAUDE.md。CLAUDE.mdが無ければAGENTS.mdを読む
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      モデル
                    </td>
                    <td className="p-3 text-muted-foreground">
                      Geminiが中心。選べる範囲は契約で変わる
                    </td>
                    <td className="p-3 text-muted-foreground">
                      Claudeファミリー（Fable / Opus / Sonnet / Haiku）
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 font-semibold text-foreground">
                      1回だけの実行
                    </td>
                    <td className="p-3 text-muted-foreground">agy -p</td>
                    <td className="p-3 text-muted-foreground">claude -p</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <InfoBox type="info" title="併用する場合の視点">
              共通のルールをAGENTS.mdに書くと、agyとCodexがそのまま読む。
              Claude CodeはCLAUDE.mdがあるとそちらだけを読むので、CLAUDE.mdから<code>@AGENTS.md</code>で取り込む。
            </InfoBox>
          </section>

          {/* ── Quiz ── */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              理解度チェック
            </h2>

            <div className="space-y-6">
              <Quiz
                question="Agent Modeを一度も設定していない環境でagyを起動した。autoを使える環境なら、どのモードで始まる？"
                options={[
                  { label: "plan" },
                  { label: "auto", correct: true },
                  { label: "accept-edits" },
                  { label: "default" },
                ]}
                explanation="バージョン1.5.7から既定はautoです。編集と安全なコマンドは確認なしで進みます。サンドボックスを使えない環境ではdefaultで始まります。毎回確認したい場合は/configのAgent Modeで変えます。"
              />

              <Quiz
                question="agy -pをスクリプトから呼び、終了コードが3、finished_reasonがprint_timeoutだった。この答えの扱いとして正しいのは？"
                options={[
                  { label: "完成した答えとして次の処理へ渡す" },
                  { label: "スキーマが正しくないので書き直す" },
                  {
                    label:
                      "時間切れで途中までの答えなので、時間を延ばすか依頼を小さくしてやり直す",
                    correct: true,
                  },
                  { label: "ログインが切れているのでagy loginを実行する" },
                ]}
                explanation="print_timeoutは、--print-timeoutの時間が来て途中で切れたことを表します。正常に終わったときは終了コードが0で、finished_reasonは付きません。スキーマが正しくない場合は、モデルを呼ぶ前に終了コード1で止まります。"
              />
            </div>
          </section>

          {/* ── Reference Links ── */}
          <section>
            <ReferenceLinks
              links={[
                {
                  title: "Antigravity CLI公式ドキュメント",
                  url: "https://antigravity.google/docs/cli/overview",
                  description: "CLIの概要と各機能の説明",
                },
                {
                  title: "google-antigravity/antigravity-cli (GitHub)",
                  url: "https://github.com/google-antigravity/antigravity-cli",
                  description: "READMEと、バージョンごとの更新履歴",
                },
                {
                  title: "Gemini CLIからの移行ガイド",
                  url: "https://antigravity.google/docs/cli/gcli-migration",
                  description: "Gemini CLIのREADMEから案内されている移行の手順",
                },
                {
                  title: "google-gemini/gemini-cli (GitHub)",
                  url: "https://github.com/google-gemini/gemini-cli",
                  description: "Gemini CLIの対象者と、Googleの各CLIの使い分け",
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
