# 出典検査の再照合（2026-12-11）

Issue #188（定期検査の失敗）を受けて、`check:verdicts`、`check:verdicts:low`、`check:verdicts:reaudit`の失敗を1件ずつ判定JSONの項目と突き合わせ、分類して直した記録。`check:verdicts:followup`と`check:freshness`は通っていたので対象にしていない。

判定の方法は前回（`docs/audits/2026-11-07-source-recheck.md`）と同じ。失敗した引用ごとに現在の一次情報を読み、原文から逐語の引用を取り直した。そのうえで教材本文の主張が今も成り立つかを確かめ、成り立たないものは本文を直した。引用を消して検査を通すことも、検査の条件を緩めることもしていない。一次情報から記述が消えたものは、本文の主張も外したうえで引用を取り直した。

## 失敗の分類

修正前の結果は、`check:verdicts`が不一致28件と取得失敗15 URL、`check:verdicts:low`が不一致2件と取得失敗1 URL、`check:verdicts:reaudit`が不一致34件と取得失敗3 URL。直した判定の項目は74件で、不一致の64件と、URLが404や転送になって取得できなかった項目、照合の途中の再実行で増えた1件（`claude-code/claude-core/TokenOptimization.tsx`。effortの対応表のFableの行が「Fable models」にまとめられた）を合わせた数になる。

| 分類 | 件数 | 扱い |
|---|---|---|
| 文面だけが変わった | 46 | 逐語の引用を取り直した。本文は変えていない |
| URLが移った | 12 | 移設先か、同じ内容を持つ別の一次情報へ移し、引用を取り直した |
| 主張が成り立たなくなった | 15 | 本文を直し、引用を取り直した。うち3件はURLも移した |
| 一次情報から消えた | 1 | 本文の主張を外し、同じ項目の残りの主張を裏づける引用に取り直した |

## 到達不能の扱い

| URL | 状況 | 判断 |
|---|---|---|
| storybook.js.org/docs/8/*（6件） | 404。Storybookの最新が11になり、8のURLが無くなった | バージョンの無い現行のURLへ移した。test-runnerのページはVitest addonへの移行案内へ移した |
| nuxt/nuxtの`10.data-fetching.md` | 404 | 番号の振り直し後の`12.data-fetching.md`へ移した |
| mermaid-js/mermaidの`packages/mermaid/src/docs/`（2件） | 404 | 構成変更後の`packages/docs/`へ移した |
| docs.aws.amazon.comの`the-pillars-of-the-framework.html` | 404 | 同じガイドのDefinitionsのページへ移した |
| docs.nginx.comの`reverse-proxy` | docs.f5.comへ転送され、転送先の証明書チェーンが不完全で取得処理から読めない | 原文を持つ公式リポジトリnginx/documentationのMarkdownへ移した |
| web.archive.org（5件）、en.wikipedia.org、en.wiktionary.org | 429 | 時間をおいた個別の再検査でも429のまま。curlで取得した本文を検査と同じ正規化にかけると、既存の引用と一致した。取得制限と判断して据え置いた |
| measuringu.com（2件） | 403 | 直接は取得できなかった。Internet Archiveの2026-11-18の保存分では既存の引用と一致した。据え置いた |
| nginx.orgの`ngx_http_ssi_module.html` | 検査の取得処理では接続の時間切れ | curlでは200を返し、既存の引用と一致した。据え置いた |
| www.pgadmin.org | 最初の実行で取得失敗 | 再実行で一致した。一時的なものとして据え置いた |
| dora.devのPDF、eur-lex.europa.eu（2件） | 最後の全件の実行だけ取得失敗（中断、HTTP 202） | 1つ前の全件の実行では取得でき、引用も一致していた。一時的なものとして据え置いた |

据え置いた取得失敗は、5%以内なら検査を赤にしない。修正後の全件の実行は、`check:verdicts`が照合840件で不一致0件と取得失敗8 URL、`check:verdicts:low`が照合90件で不一致0件と取得失敗0 URL、`check:verdicts:reaudit`が照合418件で不一致0件と取得失敗1 URL。

## レビューを受けた引用の取り直し

PR #242のレビューで、中略でつないだ断片が3つ以上ある引用と、表のセルだけを抜いた引用が、引用の書式の決まり（`.claude/skills/evidence-check/SKILL.md`）に合わないと指摘された。今回取り直した引用のうち該当する7件を、連続した原文1本か、2箇所までに直した。`check:quote-fragments`が文の途中から始まると判定した1件（`claude-code/multi-ai-architecture/SingleSourceOfTruth.tsx`）も、連続した2文に取り直した。`ai-ml/lmops/LmopsWorkflow.tsx`の項目は、料金表のセルの抜き出しをやめ、choosing-a-modelのModel selection matrixの連続した4行へ出典ごと移した。

## 主な一次情報の変更

- Claude CodeにFable 5.2が加わった。`fable`エイリアスの解決先がFable 5.2になり、effortの既定はmedium
- Claude Codeのパーミッションモードの表が書き直された。defaultは「作業ディレクトリ内の読み取りと、承認の要らない操作」、bypassPermissionsは「一部の例外を除くすべて」になった。プランモードで止められるのはファイルツールによる編集で、計画中のシェルコマンドはファイルを変えうると明記された
- computer useからresearch previewの表記が消え、TeamとEnterpriseは公開ベータになった（v2.1.336以降）
- VS Code拡張の文書が分かれ、ショートカットの表はvs-code-settingsへ移った。Focus InputのWindowsの割り当てがAlt+Yになった
- Shift+Enterの対応表からApple Terminalが外れ、Windows Terminalは1.25で扱いが分かれた
- cursor.comの文書がdocs.grok.comのGrok Buildの文書へ転送されるようになった。教材の名称は変えず、出典のURLも転送元のまま据え置いた（#235と同じ扱い）
- Storybookの最新が11になった。`@storybook/test-runner`は11で使えず、Vitest addonへの移行が案内されている
- styled-componentsのv7（アルファ）は、インラインのstyleタグからレジストリ経由へ変わる

## 本文を直したページ

| 教材ファイル | 直した内容 |
|---|---|
| `claude-code/claude-core/PermissionModes.tsx` | defaultとbypassPermissionsの表の行、プランモード中の除外の説明、クリティカルパスへの削除の扱い |
| `claude-code/claude-core/ExplorePlanCodeCommit.tsx` | プランモードで止められる編集の範囲と、計画中のシェルコマンドの注記 |
| `claude-code/claude-core/ExtendedThinking.tsx` | `fable`エイリアスの解決先をFable 5.2に、effortの既定がmediumのモデルにFable 5.2を追加 |
| `claude-code/claude-core/ProjectRules.tsx` | 循環リンクの括弧書きを削除（一次情報から消えた） |
| `claude-code/claude-intro/SlashCommands.tsx` | 同じセッションを同時に再開したときの挙動 |
| `claude-code/ide-agent-teams/IdeIntegration.tsx` | ショートカットの表のWindowsとLinuxの割り当て、Shift+Enterの対応状況 |
| `claude-code/best-practices/BrowserVerification.tsx` | computer useの有効化の範囲と利用条件 |
| `claude-code/agent-extensions/SkillsDeepDive.tsx` | スキルの`model`と`effort`が効く範囲 |
| `ai-ml/lmops/LmopsWorkflow.tsx` | モデル比較の表のOpusの行を直し、Fableの行を追加 |
| `react/storybook/SbStructure.tsx`、`react/storybook/SbAdvanced.tsx` | Storybook 11でtest-runnerが使えないことを追記 |
| `react/nextjs-css/CssModulesSc.tsx` | styled-components v7の扱いを追記 |

お知らせは`client/src/data/announcements.ts`の先頭に5件足した。

Storybookの講座は8から10の記述が混在している。11への全面的な対応は今回の範囲に入れていない。

## 件数の内訳

| 登録元 | 件数 | 本文は成立 | 本文を修正 | 一次情報から消えた | うちURLを移した |
|---|---|---|---|---|---|
| 08-16-medium | 37 | 30 | 7 | 0 | 14 |
| 08-16-low | 2 | 2 | 0 | 0 | 0 |
| 08-23-reaudit | 35 | 26 | 8 | 1 | 1 |

## 差し替えた引用の一覧

引用の全文は各判定JSONにある。JSONの`evidence`末尾にも同じ理由を書いた。

| 検査 | 対象 | 扱い | 変わった内容 |
|---|---|---|---|
| check:verdicts | `threejs/practical/r3f-drei.tsx` | 引用を取り直した | 冒頭の語がHi-qualityからHigh-qualityに変わっただけで、SDFによる描画という内容は同じ。 |
| check:verdicts | `threejs/practical/r3f-drei.tsx` | 引用を取り直した | spring-physicsの語がdampingに変わり、例のconfigがdampingのpropに置き換わった。プレゼン向けで中身をドラッグして回すという内容は同じ。 |
| check:verdicts | `react/nextjs-css/CssModulesSc.tsx` | 引用を取り直した。本文を直した | 「with zero configuration」の語が消え、v6.3〜v6.7はインラインのstyleタグを自動で出し、v7（2026-12-11時点でアルファ。npmのlatestは6.7.0）はルートレイアウトのレジストリ経由に変わると書かれている。Server Componentで使えるという反証は有効。教材の「レジストリが必要だったのはv6.0〜v6.2」にv7の扱いを足した。 |
| check:verdicts | `react/hooks-deep/UseReducer.tsx` | 引用を取り直した | 最後の文にuseの語が補われただけで、内容は同じ。 |
| check:verdicts | `claude-code/claude-core/ContextEngineering.tsx` | 引用を取り直した | 「manages prompt caching automatically」の文が「handles prompt caching for you, unless you disable it」に変わった。自動で使われ、読み取りが割安という内容は同じ。 引用は、自動で扱う文と、読み取りが割安という文の2箇所にした。 |
| check:verdicts | `claude-code/claude-core/ContextEngineering.tsx` | URLを移し、引用を取り直した。判定をCONFIRMEDにした | costsの「The Session block at the top of /usage」の文は書き直された。prompt-cachingに、/usageのSessionブロックがキャッシュのhit ratioとmiss countを出すと明記された（v2.1.251以降）ので、当時は裏が取れなかった「キャッシュヒット率」も確認できる。出典をprompt-cachingへ移し、判定をCONFIRMEDにした。教材の現在の文は使用量の内訳だけを述べていて、修正は不要。 |
| check:verdicts | `claude-code/claude-core/ExtendedThinking.tsx` | 引用を取り直した。本文を直した | mediumが既定のモデルにFable 5.2が加わった。教材のmediumとhighの説明にFable 5.2を足し、fableエイリアスの解決先もFable 5.2に直した。 |
| check:verdicts | `claude-code/claude-core/TokenOptimization.tsx` | 引用を取り直した | 表のFableの行が「Fable 5.1 and Fable 5」から「Fable models」にまとめられた。xhighとmaxを使えるモデルは同じ。 |
| check:verdicts | `claude-code/claude-intro/ClaudeCodeIntro.tsx` | URLを移し、引用を取り直した | ide-integrationsの転送先のvs-codeが導入の概要だけになり、使い方はvs-code-guide、ショートカットはvs-code-settingsへ分かれた。サイドバーとタブ、diff、チェックポイントでの巻き戻しはvs-code-guideで確認した。Cmd+EscのFocus Inputはvs-code-settingsの表にある。 引用はdiffと巻き戻しの2箇所にした。Chat panelをエディタのタブかサイドバーで開けることは、同じページの画面の説明の表にある。 |
| check:verdicts | `claude-code/claude-intro/SlashCommands.tsx` | 引用を取り直した。本文を直した | 「両方のメッセージが1つの記録に交互に入る」という文が、「同じ記録に両方が書き込み、後で再開すると片方のメッセージが欠けることがある」に変わった。教材の「壊れないが混在する」を現行の説明に直した。 |
| check:verdicts | `vue/nuxt-server/ServerApi.tsx` | URLを移し、引用を取り直した | docsの番号の振り直しで、ファイルが10.data-fetching.mdから12.data-fetching.mdへ移った。文は同じ。 |
| check:verdicts | `react/storybook/SbIntro.tsx` | URLを移し、引用を取り直した | Storybookの最新が11になり、/docs/8/のURLは404になった。バージョンの無い現行のURLへ移した。2文目の書き出しと時制が変わっただけで、play関数の説明は同じ。 |
| check:verdicts | `react/storybook/SbIntro.tsx` | URLを移し、引用を取り直した | /docs/8/のURLが404になったので、バージョンの無い現行のURLへ移した。文は同じ。 |
| check:verdicts | `react/storybook/SbIntro.tsx` | URLを移し、引用を取り直した | /docs/8/のURLが404になったので、バージョンの無い現行のURLへ移した。文は同じ。 |
| check:verdicts | `react/storybook/SbSetup.tsx` | URLを移し、引用を取り直した | /docs/8/のURLが404になったので、バージョンの無い現行のURLへ移した。文は同じで、反証は有効。 |
| check:verdicts | `react/storybook/SbSetup.tsx` | URLを移し、引用を取り直した | /docs/8/のURLが404になったので、バージョンの無い現行のURLへ移した。upgradeの--forceの説明は同じ。 |
| check:verdicts | `react/storybook/SbStructure.tsx` | URLを移し、引用を取り直した。本文を直した | /docs/8/writing-tests/test-runnerは、test-runnerからVitest addonへの移行案内へ転送される。test-runnerがplay関数を実行することは今も書かれているが、Storybook 11では使えない。教材にStorybook 10までの手段であることと、11ではVitest addonを使うことを足した。Storybook 8当時の説明は https://raw.githubusercontent.com/storybookjs/storybook/v8.6.14/docs/writing-tests/test-runner.mdx に同じ文で残っている。 |
| check:verdicts | `infra/hosting/Vercel.tsx` | 引用を取り直した | 冒頭の文から「aimed at developers with personal projects」が消え、月ごとの無料の範囲を並べる書き方に変わった。無料であることと、上限を超えると使えなくなることは同じ。 |
| check:verdicts | `react/cdd-flow/DesignCodeSync.tsx` | 引用を取り直した | 導入の段落が書き直された。変更の影響を受けるストーリーだけを撮り直すという内容は同じ。 |
| check:verdicts | `claude-code/ide-agent-teams/IdeIntegration.tsx` | URLを移し、引用を取り直した。本文を直した | ショートカットの表がvs-code-settingsへ移った。Focus Inputがフォーカスの切り替えであるという反証は有効。Windowsの割り当てがAlt+Yに変わったので、教材の表の「Ctrl+Esc (Windows/Linux)」を直した。 |
| check:verdicts | `claude-code/ide-agent-teams/IdeIntegration.tsx` | 引用を取り直した。本文を直した | 対応表からApple Terminalが外れ、Windows Terminalは1.25以降が設定なし、それより前は使えない側に分かれた。VS Codeなどで/terminal-setupが要るという反証は有効。当時の訂正のうちApple Terminalで設定なしに動くとした部分は、現行の表では裏づけられない。教材の対応状況の説明を現行の表に合わせた。 引用は表の連続した4行にした。 |
| check:verdicts | `git/ai-agent/CursorCline.tsx` | 引用を取り直した | cursor.comの文書はdocs.grok.comのGrok Buildの文書へ転送されるようになり、表にWindowsのキーが併記された。Cmd Lでサイドパネルを開く操作は同じ。URLは転送元のまま据え置いた。 |
| check:verdicts | `git/ai-agent/CursorCline.tsx` | 引用を取り直した | cursor.comの文書はdocs.grok.comのGrok Buildの文書へ転送されるようになり、製品名の表記がGrok Buildに変わった。Agentが複数ファイルを自律的に編集するという内容は同じ。 |
| check:verdicts | `react/storybook/SbFigma.tsx` | 引用を取り直した | 記事が「Get started with the Figma MCP server」に書き直された。フレームを右クリックしてCopy link to selectionを選ぶ操作は同じ。 |
| check:verdicts | `ux-design/prototyping/FigmaPrototype.tsx` | 引用を取り直した | 記事が「Get started with the Figma MCP server」に書き直された。Claude Codeからデザインを読んでコードを作る点は今も書かれているが、Dev Modeの情報を解釈するという記述は現行にも無く、判定は変えない。 |
| check:verdicts | `claude-code/multi-ai-architecture/AgentDocs.tsx` | 引用を取り直した | 例のパスが@READMEから@README.mdに変わっただけで、バッククォートの中はimportされないという内容は同じ。 |
| check:verdicts | `claude-code/multi-ai-architecture/SingleSourceOfTruth.tsx` | 引用を取り直した | cursor.comの文書はdocs.grok.comのGrok Buildの文書へ転送されるようになり、ターミナルUIが.grok/rules/の.mdを読むという説明が間に加わった。.mdcのルールがdescription、globs、alwaysApplyのfrontmatterを持つ点は同じ。描画後のHTMLではファイル名の前後に空白が入るので、ファイル名を含まない部分を引いた。 引用は、文の途中から始まらない連続した2文（Rule anatomyの冒頭）に替えた。 |
| check:verdicts | `infra/hosting/CloudflarePages.tsx` | 引用を取り直した | 「egress bandwidth」が「egress」に変わっただけで、内容は同じ。 |
| check:verdicts | `threejs/game-dev/aircraft.tsx` | 引用を取り直した | 書き出しが「The code read-only property of the KeyboardEvent interface」に変わっただけで、内容は同じ。 |
| check:verdicts | `infra/aws/StorageCdn.tsx` | 引用を取り直した | 2文目に、バケットの既定のストレージクラスを変えていない場合という条件が加わった。S3 Standardが既定という内容は同じ。 |
| check:verdicts | `infra/aws/CostOps.tsx` | URLを移し、引用を取り直した | the-pillars-of-the-framework.htmlが404になった。6本の柱の一覧は同じガイドのDefinitionsのページにあるので、そこへ移した。6項目は教材と同じ。 引用は表の前の1文にした。続く表の行は、Operational excellence、Security、Reliability、Performance efficiency、Cost optimization、Sustainabilityの6つ。 |
| check:verdicts | `react/design-tokens/WhyDarkMode.tsx` | 引用を取り直した | 色の書き方がColor(red, green, blue)から16進のColor(0xFF141218)に変わり、RGBの値はコメントに残った。Neutral6が#141218であることは同じで、反証は有効。 |
| check:verdicts | `react/design-tokens/TokensPractice.tsx` | 引用を取り直した | 色の書き方が16進のColor(0xFF6750A4)に変わり、RGBの値はコメントに残った。Primary40が#6750A4であることは同じ。 |
| check:verdicts | `ai-ml/lmops/LmopsWorkflow.tsx` | URLを移し、引用を取り直した。本文を直した | Cost optimization strategiesの文が「Opus 5.5から始め、effortを下げるかSonnet 5.5やHaiku 5.5を試す」に変わり、3モデルの使い分けを並べた文は消えた。料金表ではHaiku、Sonnet、Opusの順に高く、その上にFableがある。教材の表はOpusを最高性能で最も高価としていたので、Opusの行を直し、Fableの行を足した。 引用は、choosing-a-modelのModel selection matrixの連続した4行に替え、出典もそこへ移した（最高の能力がFable 5.2、最も低いレイテンシと価格がHaiku 5.5）。価格の順はpricingの表で確かめた。 |
| check:verdicts | `api/data-modeling/DesignFlow.tsx` | URLを移し、引用を取り直した | リポジトリの構成変更で、文書がpackages/mermaid/src/docsからpackages/docsへ移った。表の行は同じ。 |
| check:verdicts | `api/data-modeling/ErDiagram.tsx` | URLを移し、引用を取り直した | リポジトリの構成変更で、文書がpackages/mermaid/src/docsからpackages/docsへ移った。表の行は同じ。 |
| check:verdicts | `infra/observability/Monitoring.tsx` | 引用を取り直した | 概要が書き直され、DatadogのOpenTelemetry配布物（DDOT）を勧める構成になった。「Flexibility and choice」の文は消えたが、OpenTelemetryの計装を保ったまま送れることと、OTLP対応のほかの送り先へも送れることは今も書かれている。 |
| check:verdicts:low | `infra/baas/Firebase.tsx` | 引用を取り直した | 取得されるMarkdownの原文でFirebase-specificが強調の記号で囲まれるようになった。文は同じ。 |
| check:verdicts:low | `devflow/devops/Branching.tsx` | 引用を取り直した | git flow initの出力例から行番号が消えただけで、内容は同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/ExplorePlanCodeCommit.tsx` | 引用を取り直した | 1文目から「but does not edit your source」が外れた。探索、計画、承認後に編集という流れは同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/ExplorePlanCodeCommit.tsx` | 引用を取り直した。本文を直した | 止められるのはClaudeのファイルツールによる編集で、それも「通常は」と限定され、計画中に走るシェルコマンドはファイルを変えうると明記された。教材の「ソースコードの編集は計画を承認するまでブロック」をこの範囲に直した。 |
| check:verdicts:reaudit | `claude-code/claude-core/ExplorePlanCodeCommit.tsx` | 引用を取り直した | 組織が無効にした場合という例示が消え、bypass permissionsで始めたセッションでの表示が足された。教材の3択の説明は成り立つ。 |
| check:verdicts:reaudit | `claude-code/claude-core/ExplorePlanCodeCommit.tsx` | 引用を取り直した | 「without editing your source code」が「before starting the work」に変わった。複雑なタスクでアプローチを先に確認するという説明は同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/ExplorePlanCodeCommit.tsx` | 引用を取り直した | コースの紹介文が変わった。コースは現存し、題も同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/PermissionModes.tsx` | 引用を取り直した。本文を直した | 表のdefaultの行が、Reads onlyから「作業ディレクトリ内の読み取りと、承認の要らない操作」に、用途が「機微な作業、馴染みのないコード」に変わった。教材の表の行を合わせた。 |
| check:verdicts:reaudit | `claude-code/claude-core/PermissionModes.tsx` | 引用を取り直した。本文を直した | 「disables permission prompts」が「disables most permission prompts」に、表が「Everything, with a few exceptions」に変わり、どのモードでも自動承認しない操作があると明記された。教材の「すべて（チェックなし）」を直した。 |
| check:verdicts:reaudit | `claude-code/claude-core/PermissionModes.tsx` | 引用を取り直した | トラブルシュートの文が、開始モードの決まり方の説明へ移って言い換えられた。プロジェクトの設定のautoが効かない点は同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/PermissionModes.tsx` | 引用を取り直した。本文を直した | 除外の対象が「some critical-path removals」に変わり、「Approved commands run, and rejected ones are blocked.」の文は消えた。分類器が承認したコマンドが確認なしで走ることはモードの表に残る。教材の除外の説明に「一部の」を足した。 |
| check:verdicts:reaudit | `claude-code/claude-core/PermissionModes.tsx` | 引用を取り直した | 1文が2文に分かれて言い換えられた。止める対象の3分類は同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/PermissionModes.tsx` | 引用を取り直した | 「Explicit ask rules still force a prompt.」の文は消え、どのモードでも自動承認しない操作の一覧に、明示のaskルールに一致するツールが挙がっている。autoモードでも確認を求める点は同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/PermissionModes.tsx` | 引用を取り直した。本文を直した | 「既定では分類器がレビューしない」という文が消え、実行前に対象を確かめられない削除は分類器が承認か拒否を決め（既定ではクラウドのセッションか、v2.1.340以降のmacOS、Linux、WSL）、それ以外はモードごとの扱いになると書かれた。autoモードでの時間制限つきの確認と拒否は同じ。教材の説明をこの区別に直した。 引用は、分類器が決める場合の文と、モードごとの表のautoの行の2箇所にした。 |
| check:verdicts:reaudit | `claude-code/claude-core/PermissionModes.tsx` | 引用を取り直した | 要件の見出しがProvider and modelにまとまり、Anthropic APIと同じ条件のプロバイダにClaude Models on Google Cloud（Anthropic managed）が加わった。Anthropic APIでの対象モデルは同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/ProjectRules.tsx` | 引用を取り直した | 4 MiB以下なら全文が載るという文は消え、4 MiBを超えるファイルは読み飛ばすという文だけが残った。長いと遵守が下がるという根拠の文は同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/ProjectRules.tsx` | 引用を取り直した。本文の主張を外した | 「Circular symlinks are detected and handled gracefully.」の文が一次情報から消えた。教材の循環リンクの括弧書きも外した。symlinkに対応する点と、作業ディレクトリ外を指すリンクの扱いは同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/ProjectRules.tsx` | 引用を取り直した | 1文が2文に分かれ、対象がCLAUDE.mdとauto memoryと明記された。強制する設定ではないという内容は同じ。 |
| check:verdicts:reaudit | `claude-code/claude-core/ProjectRules.tsx` | 引用を取り直した | 2文目が「To enforce a policy, use exit 2.」に短くなっただけで、内容は同じ。 |
| check:verdicts:reaudit | `claude-code/agent-extensions/SkillsDeepDive.tsx` | 引用を取り直した | Projectの行のクラウドのスレッドの扱いが、対象外から「どのスレッドが読むかを確かめる」に変わった。4種類の場所と対象は教材と同じ。 |
| check:verdicts:reaudit | `claude-code/agent-extensions/SkillsDeepDive.tsx` | 引用を取り直した | 両方が/deployを作るという例文は、コマンドをスキルへ移す案内の文に変わった。同名のときにスキルが優先される点は同名解決の表で同じ。 |
| check:verdicts:reaudit | `claude-code/agent-extensions/SkillsDeepDive.tsx` | 引用を取り直した | 文末の「so Claude still sees what you typed」が消えただけで、内容は同じ。 |
| check:verdicts:reaudit | `claude-code/agent-extensions/SkillsDeepDive.tsx` | 引用を取り直した | 表の説明が短くなり、承認が消える時点は「Pre-approve tools for a skill」節に移った。起動したターンのあと、次のメッセージで消える点は同じ。 |
| check:verdicts:reaudit | `claude-code/agent-extensions/SkillsDeepDive.tsx` | 引用を取り直した。本文を直した | modelが効くのは自分が/nameで起動したターンに限られ、Claudeが起動したときはセッションのモデルのままになると明記された。effortは現在のターンの残りに効く。教材の「実行中だけの上書き」をこの範囲に直した。 同じ表には、context: forkを付けたときはmodelもeffortもフォークしたサブエージェントに効くとある。教材の例はcontext: forkを付けているので、この区別も足した。 |
| check:verdicts:reaudit | `claude-code/agent-extensions/SkillsDeepDive.tsx` | 引用を取り直した | コースの紹介文が変わった。コースは現存し、題も同じ。 |
| check:verdicts:reaudit | `claude-code/multi-ai-architecture/FileMap.tsx` | 引用を取り直した | auto memoryが有効なあいだという条件が文頭に付き、言い回しが変わった。先頭200行または25KBをセッション開始時に読む点は同じ。 |
| check:verdicts:reaudit | `claude-code/multi-ai-architecture/FileMap.tsx` | 引用を取り直した | 順序の起点が「the filesystem root」から「the highest directory」に変わり、親をたどるときファイルシステムのルート直下は読まないと明記された。上の階層から順に載り、下の階層は後から載るという内容は同じ。 |
| check:verdicts:reaudit | `claude-code/best-practices/VerificationAndTrust.tsx` | 引用を取り直した | 「that never saw your conversation」が「that hasn't seen your conversation」に変わり、続く1文が消えた。作業者と別のサブエージェントがレビューする内容は同じ。 |
| check:verdicts:reaudit | `claude-code/best-practices/VerificationAndTrust.tsx` | 引用を取り直した | 「that never saw your conversation」が「that hasn't seen your conversation」に変わっただけ。 |
| check:verdicts:reaudit | `claude-code/best-practices/BrowserVerification.tsx` | 引用を取り直した。本文を直した | 「設定はプロジェクトごとに残るので1度だけ」という文が消え、作業中の問いにTurn onと答えると、/mcpで無効にしたプロジェクトを除く全プロジェクトで有効になると書かれた。教材のコード例のコメントを直した。 |
| check:verdicts:reaudit | `claude-code/best-practices/BrowserVerification.tsx` | 引用を取り直した。本文を直した | research previewの表記が消え、TeamとEnterpriseは公開ベータで使えるようになった（v2.1.336以降、Ownerが組織で有効にする）。macOS 14以降と対話セッションが要る点は残る。教材の制約の説明を直した。 |
| check:verdicts:reaudit | `claude-code/best-practices/BrowserVerification.tsx` | 引用を取り直した | 権限をChrome拡張から引き継ぐという文は消え、「Manage site permissions」節はサイトごとにClaude Codeの問いへ承認する説明になった。サイト単位で許可する点は同じ。 |
| check:verdicts:reaudit | `claude-code/getting-started/WhyClaudeCode.tsx` | 引用を取り直した | 文末が「what Claude Code allows」から「these rules」に変わっただけで、内容は同じ。 |
| check:verdicts:reaudit | `infra/baas/WhatIsBaas.tsx` | 引用を取り直した | ページが書き直され、文面が変わった。アップロードしたファイルがCDNでキャッシュされる点は同じ。 |
| check:verdicts:reaudit | `infra/baas/WhatIsBaas.tsx` | 引用を取り直した | https://supabase.com/docs のMarkdownが、文書全体の索引（/docs/markdown/sitemap.md）を返すようになった。冒頭にPostgresの開発基盤と書かれ、索引にAuth、Storage、Edge Functions、Realtimeの各節が並ぶ。 |
| check:verdicts:reaudit | `infra/database/Relational.tsx` | 引用を取り直した | currentの文書で「some failure」が「an error」に変わっただけで、内容は同じ。 |
| check:verdicts:reaudit | `infra/bff/ApiGateway.tsx` | URLを移し、引用を取り直した | docs.nginx.comがdocs.f5.comへ転送されるようになり、転送先は証明書チェーンが不完全で検査の取得処理から読めない。文書の原文を持つ公式リポジトリnginx/documentationのMarkdownへ移した。箇条書きは原文の行のまま、連続した1本で引いた。文は同じ。 |
