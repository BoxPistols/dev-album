// 2026-08-16 の主張監査で確認した一次情報。経緯は docs/audits/2026-08-16-claim-audit.md。
//
// このファイルは監査結果から機械生成した。手で編集せず、監査をやり直して作り直す。
// quotes は pnpm check:sources が実際に URL を取得して逐語照合する。
// 照合を通らなかった引用は登録しない（通すために正規化を緩めない）。

import type { Source } from "./sources";

export const GENERATED_SOURCES: Source[] = [
  {
    id: "aws-amazon-com-blogs-devops-amazon-q-developer-end-of-support-announce",
    title: "aws.amazon.com/blogs/devops/amazon-q-developer-end-of-support-announcement/",
    url: "https://aws.amazon.com/blogs/devops/amazon-q-developer-end-of-support-announcement/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "New signups will no longer available starting May 15, 2026. New Q Developer Free Tier account creation (via Builder ID in IDE plugins) and new Q Developer subscription creation (via the AWS Console) will be blocked.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/AmazonQDeveloper.tsx",
    ],
  },
  {
    id: "aws-amazon-com-q-developer-pricing",
    title: "aws.amazon.com/q/developer/pricing/",
    url: "https://aws.amazon.com/q/developer/pricing/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "4,000 lines of code per month per user pooled at account level. Extra lines of code available at $.003 per line of code submitted.",
      "Amazon Q Developer transformation capability for Java upgrades *",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/AmazonQDeveloper.tsx",
    ],
  },
  {
    id: "blog-google-technology-developers-introducing-gemini-cli-open-source-a",
    title: "blog.google/technology/developers/introducing-gemini-cli-open-source-ai-agent/",
    url: "https://blog.google/technology/developers/introducing-gemini-cli-open-source-ai-agent/",
    kind: "official-post",
    verifiedAt: "2026-08-16",
    quotes: [
      "To use Gemini CLI free-of-charge, simply login with a personal Google account to get a free Gemini Code Assist license. That free license gets you access to Gemini 2.5 Pro and its massive 1 million token context window. To ensure you rarely, if ever, hit a limit during this preview, we offer the industry's largest allowance: 60 model requests per minute and 1,000 requests per day at no charge.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/GeminiCli.tsx",
    ],
  },
  {
    id: "blog-vuejs-org-posts-vue-3-4",
    title: "blog.vuejs.org/posts/vue-3-4",
    url: "https://blog.vuejs.org/posts/vue-3-4",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "defineModel is a new <script setup> macro that aims to simplify the implementation of components that support v-model. It was previously shipped in 3.3 as an experimental feature, and has graduated to stable status in 3.4.",
    ],
    usedByFiles: [
      "client/src/pages/vue/basics/PropsEmits.tsx",
    ],
  },
  {
    id: "blog-vuejs-org-posts-vue-3-5",
    title: "blog.vuejs.org/posts/vue-3-5",
    url: "https://blog.vuejs.org/posts/vue-3-5",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "3.5 introduces a globally imported API, onWatcherCleanup(), for registering cleanup callbacks in watchers",
      "Reactive Props Destructure has been stabilized in 3.5. With the feature now enabled by default, variables destructured from a defineProps call in <script setup> are now reactive. Notably, this feature significantly simplifies declaring props with default values by leveraging JavaScript's native default value syntax:",
      "useId() is an API that can be used to generate unique-per-application IDs that are guaranteed to be stable across the server and client renders. They can be used to generate IDs for form elements and accessibility attributes, and can be used in SSR applications without leading to hydration mismatches:",
    ],
    usedByFiles: [
      "client/src/pages/vue/advanced/LatestFeatures.tsx",
      "client/src/pages/vue/basics/Reactivity.tsx",
      "client/src/pages/vue/composition/ComputedWatch.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-agent-teams",
    title: "code.claude.com/docs/en/agent-teams",
    url: "https://code.claude.com/docs/en/agent-teams",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Split-pane mode requires either [tmux](https://github.com/tmux/tmux/wiki) or iTerm2 with the [`it2` CLI](https://github.com/mkusaka/it2). Set up the one you'll run Claude Code in:",
      "* **iTerm2**: install the [`it2` CLI](https://github.com/mkusaka/it2), then enable the Python API in **iTerm2 > Settings > General > Magic > Enable Python API**.",
      "If a setup prompt for `it2` appears in iTerm2, select **Install it2 now** to open the panes in your iTerm2 window.",
      "Teammates work independently, each in its own context window, and communicate directly with each other.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ide-agent-teams/AgentOrchestration.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-authentication",
    title: "code.claude.com/docs/en/authentication",
    url: "https://code.claude.com/docs/en/authentication",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "Claude Code opens a browser window for you to log in on first launch, except in cases such as these, where it can skip the login prompt:",
      "you've set the `ANTHROPIC_API_KEY` environment variable and you approve the key when Claude Code asks whether to use it",
    ],
    usedByFiles: [
      "client/src/pages/git/ai-agent/ClaudeCodeSetup.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-checkpointing",
    title: "code.claude.com/docs/en/checkpointing",
    url: "https://code.claude.com/docs/en/checkpointing",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "Once Claude has edited a file with its file editing tools in your conversation, `/rewind` undoes changes that Bash commands make to that file afterward.",
      "A file that only Bash commands changed isn't tracked and stays as it is.",
      "by default about 30 days after the session last saved one",
      "rewinding restores only the files Claude had already edited in your conversation",
      "**Foreground forked skill**: a [skill with `context: fork`](https://code.claude.com/docs/en/skills#run-skills-in-a-subagent) that runs in the foreground edits your working tree during your own turn, so rewinding restores its edits as usual.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-intro/SlashCommands.tsx",
      "client/src/pages/claude-code/best-practices/EffectiveWorkflows.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-claude-directory-cleaned-up-automatically",
    title: "code.claude.com/docs/en/claude-directory#cleaned-up-automatically",
    url: "https://code.claude.com/docs/en/claude-directory#cleaned-up-automatically",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Claude Code deletes the files in the paths below once they're older than cleanupPeriodDays, as long as it can safely determine the retention period. The default is 30 days and the minimum is 1; setting 0 fails with a validation error.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-intro/SlashCommands.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-cli-reference",
    title: "code.claude.com/docs/en/cli-reference",
    url: "https://code.claude.com/docs/en/cli-reference",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "Stop the run once estimated spend on API calls reaches this amount (print mode only).",
      "Spend can pass the cap",
      "| claude auth login | Sign in to your Anthropic",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/cicd-headless/HeadlessMode.tsx",
      "client/src/pages/claude-code/claude-core/TokenOptimization.tsx",
      "client/src/pages/claude-code/claude-intro/ClaudeCodeIntro.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-commands",
    title: "code.claude.com/docs/en/commands",
    url: "https://code.claude.com/docs/en/commands",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      // 2026-08-23 再照合。末尾が「Doesn't appear in the command menu」から
      // 「Hidden from the command menu」へ書き換わっていた（挙動の説明は同じ）
      "Write a JavaScript heap snapshot and a memory breakdown to `~/Desktop`, or your home directory on Linux without a Desktop folder, for diagnosing high memory usage. Attach only the `-diagnostics.json` file when reporting a memory issue; the `.heapsnapshot` contains your full conversation and credentials, so don't share it. [Hidden from the command menu](#how-the-command-menu-matches-what-you-type); type it in full.",
      "/clear [name] | Start a new conversation with empty context. Pass a name to label the previous conversation in the /resume picker. To free up context while continuing the same conversation, use /compact instead. Resume the previous conversation with /resume, or, in the same Claude Code process, restore it from the rewind menu's previous-session entry. Aliases: /reset, /new",
      "Initialize project with a `CLAUDE.md` guide. Set `CLAUDE_CODE_NEW_INIT=1` for an interactive flow that also walks through skills, hooks, and personal memory files.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-core/TokenOptimization.tsx",
      "client/src/pages/claude-code/claude-intro/SlashCommands.tsx",
      "client/src/pages/claude-code/multi-ai-architecture/MultiAICoexistence.tsx",
      "client/src/pages/claude-code/reference/ClaudeCheatsheet.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-costs",
    title: "code.claude.com/docs/en/costs",
    url: "https://code.claude.com/docs/en/costs",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "You can also customize compaction behavior in your CLAUDE.md file at the root of your project:",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-intro/SlashCommands.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-fast-mode",
    title: "code.claude.com/docs/en/fast-mode",
    url: "https://code.claude.com/docs/en/fast-mode",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "On the Anthropic API, fast mode is supported on Fable 5.2, Opus 5.5, and Opus 5. It isn't generally available for [Opus 5.6](#opus-5-6-and-fast-mode).",
      "Fast mode for Claude Fable 5.2 and Claude Opus 5.5 is available. Fast mode for Claude Opus 5 is in [research preview](#research-preview).",
      "Fast mode for Opus 4.8 was deprecated on October 30, 2026, and removed on November 30, 2026.",
      "* **If you select Opus 5.6**: it runs at standard speed, even though `/fast` shows **ON**.",
      "On Fable 5.2, that setting alone has no effect until you run `/fast` while using Fable 5.2.",
      "* On the Anthropic API, Claude Code switches you from most models without fast mode to Opus 5.5 by default",
      "| Fable 5.2 | \\$16 | \\$80 |",
      "| Opus 5.5 | \\$8 | \\$40 |\n| Opus 5 | \\$10 | \\$50 |",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/best-practices/EffectiveWorkflows.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-hooks",
    title: "code.claude.com/docs/en/hooks",
    url: "https://code.claude.com/docs/en/hooks",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "* **Agent hooks** (type: \"agent\"): spawn a subagent that can use tools like Read, Grep, and Glob to verify conditions before returning a decision. Agent hooks are experimental and may change.",
      "Hook events receive these fields as JSON, in addition to event-specific fields documented in each hook event section. For command hooks, this JSON arrives via stdin.",
      "| `PreModelSwitch` | Yes | Blocks the model switch and shows stderr to the user |",
      "| `WorktreeCreate` | Yes | Any non-zero exit code causes worktree creation to fail |",
      "* **`Setup`**: only `command` hooks\n* **`SessionStart`**: only `command` and `mcp_tool` hooks.",
      "When `SessionStart` fires again later in the session, after `/clear` or a compaction, its `mcp_tool` hooks run.",
      "For anything the session needs at launch, use a `type: \"command\"` hook on `SessionStart` instead.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/agent-extensions/CustomSkills.tsx",
      "client/src/pages/claude-code/hooks-advanced/HooksGuide.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-interactive-mode",
    title: "code.claude.com/docs/en/interactive-mode",
    url: "https://code.claude.com/docs/en/interactive-mode",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Use /btw to ask a question about your current work without adding to the conversation history.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-core/ContextEngineering.tsx",
      "client/src/pages/claude-code/claude-intro/ClaudeCodeIntro.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-mcp",
    title: "code.claude.com/docs/en/mcp",
    url: "https://code.claude.com/docs/en/mcp",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      // 2026-08-23 再照合。本文は変わっていないが、箇条書きを 1 行に潰した引用は
      // 行頭記号の正規化が効かず照合できない。原文の改行のまま持つ
      "* **Output warning threshold**: the [transcript viewer](https://code.claude.com/docs/en/interactive-mode.md#transcript-viewer) displays a warning when any MCP tool output exceeds a fixed 10,000 tokens\n* **Configurable limit**: you can adjust the maximum allowed MCP output tokens using the `MAX_MCP_OUTPUT_TOKENS` environment variable\n* **Default limit**: the default maximum is 25,000 tokens",
      "when a successful result with no image content exceeds the token limit, Claude Code saves it to a file and replaces it in the conversation with a message that names the file path",
      "Local scope is the default. A local-scoped server loads only in the project where you added it and stays private to you. Claude Code stores it in `~/.claude.json` under that project's path. Use local scope for personal development servers, experimental configurations, or servers with credentials you don't want in version control.",
      "a project-scoped server from `.mcp.json` that you haven't approved yet. Run `claude` in your terminal from the project folder and approve the server when asked.",
      "Pending approval (run `claude` here and approve when asked)",
      "A cloned repository can't approve its own servers:",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/mcp/MCPSetup.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-memory",
    title: "code.claude.com/docs/en/memory",
    url: "https://code.claude.com/docs/en/memory",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Relative paths resolve relative to the file containing the import, not the working directory. Imported files can recursively import other files, with a maximum depth of four hops.",
      "On Windows, write import paths with forward slashes, as in `@C:/Users/me/docs/api-conventions.md`. If you separate folders with backslashes, the file isn't loaded.",
      // 2026-08-23 再照合。「walking up the directory tree」の一文は
      // 「How CLAUDE.md files load」節の下記の書き方に差し替わっていた（読み込み順の説明は同じ）
      "Claude Code loads `CLAUDE.md` and `CLAUDE.local.md` from your current working directory and the directories above it. If you start in `/app`, put your instructions in `/app/CLAUDE.md` instead of `/CLAUDE.md`, because Claude Code skips the filesystem root when it checks parent directories.",
      "By default, Claude reads `AGENTS.md` only when you have no `CLAUDE.md` in your working directory or above it.",
      "Reading `AGENTS.md` directly requires Claude Code v2.1.277 or later.",
      "**Don't count, and keep loading alongside `AGENTS.md`**: your `~/.claude/CLAUDE.md`, your organization's managed `CLAUDE.md`, and `.claude/rules/` files",
      "You used `/plugin` to disable the built-in plugin that reads `AGENTS.md`",
      "Before v2.1.281, some sessions, such as those on Amazon Bedrock or with telemetry disabled, read `CLAUDE.md` files only.",
      "If you don't need Claude-specific content, a symlink also works:",
      "If you find one, Claude reads it instead of `AGENTS.md` unless you set **Project instructions** to `claude-md-and-agents-md`.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-core/ContextManagement.tsx",
      "client/src/pages/claude-code/multi-ai-architecture/MultiAICoexistence.tsx",
      "client/src/pages/claude-code/multi-ai-architecture/SingleSourceOfTruth.tsx",
      "client/src/pages/claude-code/multi-ai-architecture/FileMap.tsx",
      "client/src/pages/claude-code/multi-ai-architecture/AgentDocs.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-memory-md",
    title: "code.claude.com/docs/en/memory.md",
    url: "https://code.claude.com/docs/en/memory.md",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "**Size**: target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence.",
      "All discovered files are concatenated into context rather than overriding each other. Across the directory tree, content is ordered from the highest directory down to your working directory, so instructions closer to where you launched Claude are read last. Within each directory, `CLAUDE.local.md` is appended after `CLAUDE.md`, so your personal notes are the last thing Claude reads at that level.",
      "Relative paths resolve relative to the file containing the import, not the working directory. Imported files can recursively import other files, with a maximum depth of four hops.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/multi-ai-architecture/AgentDocs.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-model-config",
    title: "code.claude.com/docs/en/model-config",
    url: "https://code.claude.com/docs/en/model-config",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      // 2026-08-23 再照合。既定モデルの対応表は原文のまま。改行を戻して照合できる形にした
      "| Pro, Max, Ultra, Team, and Anthropic API | Opus 5.6 |\n| Enterprise | Opus 5.5. To select Opus 5.6, [your organization must allow it](#organization-model-restrictions) |",
      "* `medium`: Fable 5.2, Opus 5.5 and later, Sonnet 5.5 and later, and Haiku 5.5\n   * `xhigh`: Opus 4.7\n   * `high`: other models",
      "| Opus 4.7 and later, Sonnet 5 and later, and Haiku 5.5 | `low`, `medium`, `high`, `xhigh`, `max` |\n| Opus 4.6 and Sonnet 4.6 | `low`, `medium`, `high`, `max` |",
      "You can't turn thinking off on Opus 5.5 and later, Sonnet 5.5 and later, Haiku 5.5, or the Fable models.",
      "2. **At startup**: launch with claude --model <alias|name>",
      "Aliases [update over time](#version-history). To pin a model version, use its full name, such as `claude-opus-5-5`, or set the alias's environment variable, such as `ANTHROPIC_DEFAULT_OPUS_MODEL`.",
      "The `fable` alias gives you Fable 5.2, or Fable 5 in [Claude apps gateway](https://code.claude.com/docs/en/claude-apps-gateway) sessions.",
      "In your user settings file, Claude Code ignores a top-level `effortLevel` key for Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2, and newer models.",
      "`s` in the `/effort` slider or the `/model` picker: apply the level to this session only",
      "Include `ultrathink` anywhere in your prompt to request deeper reasoning on that turn without changing your session effort setting.",
      "* The terminal prompt, where the word shows in rainbow colors when it can raise the turn. Requires Claude Code v2.1.311 or later.",
      "2. A level you pick in the session, such as with `/effort`, the `/model` picker, or [`applyFlagSettings()`](https://code.claude.com/docs/en/agent-sdk/typescript#applyflagsettings)",
      "3. Launching with `--effort`",
      "In [Claude apps gateway](https://code.claude.com/docs/en/claude-apps-gateway) sessions, run `/model claude-fable-5-2` instead.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-core/ExtendedThinking.tsx",
      "client/src/pages/claude-code/reference/ClaudeCheatsheet.tsx",
      "client/src/pages/claude-code/claude-intro/SlashCommands.tsx",
      "client/src/pages/claude-code/claude-core/TokenOptimization.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-permission-modes",
    title: "code.claude.com/docs/en/permission-modes",
    url: "https://code.claude.com/docs/en/permission-modes",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      // 2026-08-23 再照合。「cycle modes」が「cycle permission modes」になり、
      // 循環の記述に「→ back to default」が加わっていた
      "press `Shift+Tab` to cycle permission modes. From `auto`, the first press switches to `default`, and the cycle then runs `default` → `acceptEdits`, then `plan` where available.",
      "When enabled, `bypassPermissions` and `auto` come last in the cycle, in that order.",
      "If you set `dontAsk` mode, Claude Code auto-denies every tool call that would otherwise prompt you",
      "Use this mode for CI pipelines or restricted environments where you pre-define what Claude may do.",
      "With Claude Code v2.1.283 or later, auto mode is the built-in starting permission mode for interactive terminal and VS Code sessions. On earlier versions, it's the built-in starting permission mode only on Pro, Max, Ultra, and Team plans.",
      "**Plan**: All plans.",
      "In Claude Code v2.1.302 or later, `claude -p` and [Agent SDK](https://code.claude.com/docs/en/agent-sdk/permissions.md#permission-modes) runs with [no permission mode set](#which-mode-a-session-starts-in) start in Manual mode.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/reference/ClaudeCheatsheet.tsx",
      "client/src/pages/claude-code/claude-core/PermissionModes.tsx",
      "client/src/pages/claude-code/claude-core/SecurityPermissions.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-permissions",
    title: "code.claude.com/docs/en/permissions",
    url: "https://code.claude.com/docs/en/permissions",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Rules are evaluated in order: deny, then ask, then allow. The first match in that order determines the outcome, and rule specificity doesn't change the order.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-core/SecurityPermissions.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-plugins",
    title: "code.claude.com/docs/en/plugins/components",
    url: "https://code.claude.com/docs/en/plugins/components",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "**Command name**: `/<plugin>:<directory>`, so `skills/review/SKILL.md` in `my-plugin` is `/my-plugin:review`.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ide-agent-teams/PluginsEcosystem.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-settings",
    title: "code.claude.com/docs/en/settings",
    url: "https://code.claude.com/docs/en/settings",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      // 2026-08-23 再照合。優先順位の節が書き直され、各段の呼び名が
      // Managed settings / Command line arguments / Project local settings /
      // Shared project settings / User settings になった（順位そのものは同じ 5 段）
      "When the same key appears in more than one place, Claude Code uses the value from the highest level that sets it. The stack below shows the levels, highest on top; a key at a higher level overrides the same key anywhere below it.",
      "Nothing in your own settings files or `--settings` overrides a managed key",
      "2. **Command line**: JSON you pass with `--settings <file-or-json>`, for one session only.",
      "3. **Project local settings** (`.claude/settings.local.json`): your personal settings for this project.\n4. **Shared project settings** (`.claude/settings.json`): settings checked into source control.\n5. **User settings** (`~/.claude/settings.json`): your personal settings for every project.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-core/SecurityPermissions.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-setup",
    title: "code.claude.com/docs/en/setup",
    url: "https://code.claude.com/docs/en/setup",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      // 2026-08-23 再照合。動作要件は原文のまま。入れ子の箇条書きを改行のまま持つ
      "* **Operating system**:\n  * macOS 13.0+\n  * Windows 10 1809+ or Windows Server 2019+\n  * Ubuntu 20.04+\n  * Debian 10+\n  * Alpine Linux 3.19+\n* **Hardware**: 4 GB+ RAM, x64 or ARM64 processor",
      "Claude Code requires a Pro, Max, Ultra, Team, Enterprise, or Console account. The free claude.ai plan does not include Claude Code access.",
      "You can also install Claude Code as a global npm package.",
      "On an older Node.js version, npm by default prints an `EBADENGINE` warning and completes the install.",
      "The installed `claude` binary does not itself invoke Node.",
      "The npm package requires [Node.js 18 or later](https://nodejs.org/en/download).",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-intro/ClaudeCodeIntro.tsx",
      "client/src/pages/claude-code/claude-intro/InstallSetup.tsx",
      "client/src/pages/git/ai-agent/ClaudeCodeSetup.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-skills",
    title: "code.claude.com/docs/en/skills",
    url: "https://code.claude.com/docs/en/skills",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "**Custom commands have been merged into skills.** Your existing `.claude/commands/` files keep working.",
      "| File under `.claude/commands/` | File name without extension | `.claude/commands/deploy.md` → `/deploy` |",
      "Claude Code skills follow the Agent Skills open standard, which works across multiple AI tools. Claude Code extends the standard with additional features like invocation control, subagent execution, and dynamic context injection.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/agent-extensions/CustomSkills.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-sub-agents",
    title: "code.claude.com/docs/en/sub-agents",
    url: "https://code.claude.com/docs/en/sub-agents",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "2. The `model` field in the subagent's definition, including `inherit`",
      "The main conversation's model",
      "1. The per-invocation `model` parameter",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/agent-extensions/Subagents.tsx",
    ],
  },
  {
    id: "code-claude-com-docs-en-discover-plugins",
    title: "code.claude.com/docs/en/discover-plugins",
    url: "https://code.claude.com/docs/en/discover-plugins",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Type `/plugins` in the prompt box to open **Manage plugins**.",
      "On the **Plugins** tab, search for `commit-commands` and click **Install**. If the tab lists no plugins, add `anthropics/claude-plugins-official` on the **Marketplaces** tab first.",
      "run `/plugin` with no plugin name: the panel opens on the **Discover** tab, which lists the plugins from your marketplaces",
      "The **Installed** tab in `/plugin` lists your plugins with actions to enable, disable, update, or uninstall each one. In a Claude Code session, run `/plugin` and press **Tab** to reach it, or run `/plugin enable`, `/plugin disable`, or `/plugin uninstall` to open the panel and make that change there.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ide-agent-teams/PluginsEcosystem.tsx",
    ],
  },
  {
    id: "datatracker-ietf-org-doc-draft-ietf-httpapi-ratelimit-headers",
    title: "datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/",
    url: "https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "RateLimit header fields for HTTP draft-ietf-httpapi-ratelimit-headers-12",
    ],
    usedByFiles: [
      "client/src/pages/api/build/RateLimiting.tsx",
    ],
  },
  {
    id: "developers-cloudflare-com-r2-pricing",
    title: "developers.cloudflare.com/r2/pricing/",
    url: "https://developers.cloudflare.com/r2/pricing/",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "There are no charges for egress for any storage class.",
    ],
    usedByFiles: [
      "client/src/pages/infra/database/BeyondRelational.tsx",
      "client/src/pages/infra/edge/Cloudflare.tsx",
    ],
  },
  {
    id: "developers-figma-com-docs-code-connect",
    title: "developers.figma.com/docs/code-connect/",
    url: "https://developers.figma.com/docs/code-connect/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Code Connect is a bridge between your codebase and Figma's Dev Mode, connecting components in your repositories directly to components in your design files.",
    ],
    usedByFiles: [
      "client/src/pages/devflow/designops/Handoff.tsx",
    ],
  },
  {
    id: "developers-figma-com-docs-figma-mcp-server-code-to-canvas",
    title: "developers.figma.com/docs/figma-mcp-server/code-to-canvas/",
    url: "https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "With the Figma MCP server, you can capture live UI from your browser and turn it into editable Figma design layers. Capture a single screen or an entire flow in one session.",
    ],
    usedByFiles: [
      "client/src/pages/react/cdd-flow/DesignCodeSync.tsx",
    ],
  },
  {
    id: "developers-figma-com-docs-figma-mcp-server-remote-server-installation",
    title: "developers.figma.com/docs/figma-mcp-server/remote-server-installation/",
    url: "https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "claude mcp add --transport http figma https://mcp.figma.com/mcp",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/mcp/MCPPractical.tsx",
    ],
  },
  {
    id: "devguide-python-org-versions",
    title: "devguide.python.org/versions/",
    url: "https://devguide.python.org/versions/",
    kind: "official-docs",
    verifiedAt: "2026-11-08",
    quotes: [
      "3.10 PEP 619 end-of-life 2021-10-04 2026-10-01",
      "3.14 PEP 745 bugfix 2025-10-07 2030-10",
    ],
    usedByFiles: [
      "client/src/pages/ai-ml/python-ml/PythonSetup.tsx",
    ],
  },
  {
    id: "docs-aws-amazon-com-amazons3-latest-userguide-usingobjects-html",
    title: "docs.aws.amazon.com/AmazonS3/latest/userguide/UsingObjects.html",
    url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/UsingObjects.html",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Amazon S3 is an object store that uses unique key-values to store as many objects as you want. You store these objects in one or more buckets, and each object can be up to 50 TB in size.",
    ],
    usedByFiles: [
      "client/src/pages/infra/aws/StorageCdn.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-concepts-workflows-and-actions-workflows",
    title: "docs.github.com/en/actions/concepts/workflows-and-actions/workflows",
    url: "https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Workflows are defined in the.github/workflows directory in a repository. A repository can have multiple workflows, each of which can perform a different set of tasks",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/Intro.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-get-started-quickstart",
    title: "docs.github.com/en/actions/get-started/quickstart",
    url: "https://docs.github.com/en/actions/get-started/quickstart",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "For GitHub to discover any GitHub Actions workflows in your repository, you must save the workflow files in a directory called.github/workflows.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/WorkflowBasics.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-how-tos-monitor-workflows-enable-debug-logg",
    title: "docs.github.com/en/actions/how-tos/monitor-workflows/enable-debug-logging",
    url: "https://docs.github.com/en/actions/how-tos/monitor-workflows/enable-debug-logging",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "To enable step debug logging, set the following secret or variable in the repository that contains the workflow: ACTIONS_STEP_DEBUG to true. If both the secret and variable are set, the value of the secret takes precedence over the variable.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/ReuseTroubleshoot.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-how-tos-write-workflows-choose-when-workflo",
    title: "docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-wor",
    url: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "For all other events, this behavior prevents you from accidentally creating recursive workflow runs. For example, if a workflow run pushes code using the repository's GITHUB_TOKEN, a new workflow will not run even when the repository contains a workflow configured to run when push events occur.",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/AutoTestRefactor.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-reference-security-oidc",
    title: "docs.github.com/en/actions/reference/security/oidc",
    url: "https://docs.github.com/en/actions/reference/security/oidc",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "The job or workflow must grant the id-token: write permission to allow GitHub's OIDC provider to create a JSON Web Token (JWT):",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/SecretsCd.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-reference-security-securely-using-pull-requ",
    title: "docs.github.com/en/actions/reference/security/securely-using-pull_request_target",
    url: "https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Workflows triggered by pull_request_target run with elevated trust: the job receives the base repository's GITHUB_TOKEN and access to repository and organization secrets. This is the same trust given to events like push that only collaborators can trigger, and it is what makes pull_request_target useful for automation that responds to pull requests from forks, such as labeling, triage, or for posting authenticated status checks.",
      "pull_request_target makes one critical and subtle change: the workflow, and any subsequent actions/checkout call that does not specify a ref, is taken from the",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/Labels.tsx",
      "client/src/pages/git/github-actions/Reference.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-reference-workflows-and-actions-events-that",
    title: "docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows",
    url: "https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "The GITHUB_TOKEN has read-only permissions in pull requests from forked repositories.",
      "This event runs in the context of the default branch of the base repository, rather than in the context of the merge commit, as the pull_request event does. This prevents execution of unsafe code from the head of the pull request that could alter your repository or steal any secrets you use in your workflow. This event allows your workflow to do things like label or comment on pull requests from forks.",
      "With the exception of GITHUB_TOKEN, secrets are not passed to the runner when a workflow is triggered from a forked repository. The GITHUB_TOKEN has read-only permissions in pull requests from forked repositories.",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/AutoTestRefactor.tsx",
      "client/src/pages/git/github-actions/Reference.tsx",
      "client/src/pages/git/github-actions/SecretsPermissions.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-reference-workflows-and-actions-workflow-sy",
    title: "docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idsteps",
    url: "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepsif",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "When you use expressions in an if conditional, you can, optionally, omit the ${{ }} expression syntax because GitHub Actions automatically evaluates the if conditional as an expression. However, this exception does not apply everywhere. You must always use the ${{ }} expression syntax or escape with '', \"\", or () when the expression starts with!, since! is reserved notation in YAML",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/TriggersJobs.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-reference-workflows-and-actions-workflow-sy-2",
    title: "docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstrat",
    url: "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstrategyfail-fast",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "jobs.<job_id>.strategy.fail-fast applies to the entire matrix. If jobs.<job_id>.strategy.fail-fast is set to true or its expression evaluates to true, GitHub will cancel all in-progress and queued jobs in the matrix if any job in the matrix fails. This property defaults to true.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/TriggersJobs.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-reference-workflows-and-actions-workflow-sy-3",
    title: "docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#name",
    url: "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#name",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "The name of the workflow. GitHub displays the names of your workflows under your repository's \"Actions\" tab. If you omit name, GitHub displays the workflow file path relative to the root of the repository.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/WorkflowBasics.tsx",
    ],
  },
  {
    id: "docs-github-com-en-actions-security-for-github-actions-security-guides",
    title: "docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-gi",
    url: "https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "With the exception of GITHUB_TOKEN, secrets are not passed to the runner when a workflow is triggered from a forked repository.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/SecretsPermissions.tsx",
    ],
  },
  {
    id: "docs-github-com-en-authentication-keeping-your-account-and-data-secure",
    title: "docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-perso",
    url: "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "In the upper-right corner of any page on GitHub, click your profile picture, then click",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/SecretsPermissions.tsx",
    ],
  },
  {
    id: "docs-github-com-en-billing-concepts-product-billing-github-actions",
    title: "docs.github.com/en/billing/concepts/product-billing/github-actions",
    url: "https://docs.github.com/en/billing/concepts/product-billing/github-actions",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "The following usage remains free independently and does not reduce the included compute usage: Standard GitHub-hosted runners in public repositories. See Choosing the runner for a job. Self-hosted runners.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/Intro.tsx",
    ],
  },
  {
    id: "docs-github-com-en-code-security-tutorials-secure-your-dependencies-au",
    title: "docs.github.com/en/code-security/tutorials/secure-your-dependencies/automate-dependabot-wi",
    url: "https://docs.github.com/en/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Your secrets are available in Dependabot secrets rather than as GitHub Actions secrets.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/SecretsPermissions.tsx",
    ],
  },
  {
    id: "docs-github-com-en-communities-using-templates-to-encourage-useful-iss",
    title: "docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-request",
    url: "https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "When blank_issues_enabled is set to false, users with write access or above (Write, Maintain, or Admin roles) will still see the **Blank issue** option in the template chooser, labeled **Maintainers only**. Contributors with Read or Triage roles will only see the configured templates.",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/Templates.tsx",
    ],
  },
  {
    id: "docs-github-com-en-communities-using-templates-to-encourage-useful-iss-2",
    title: "docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-request",
    url: "https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/creating-a-pull-request-template-for-your-repository",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "When you add a pull request template to your repository, project contributors will automatically see the template's contents in the pull request body.",
    ],
    usedByFiles: [
      "client/src/pages/devflow/review/PullRequest.tsx",
    ],
  },
  {
    id: "docs-github-com-en-copilot-concepts-agents-cloud-agent-about-cloud-age",
    title: "docs.github.com/en/copilot/concepts/agents/cloud-agent/about-cloud-agent",
    url: "https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "An environment is the place where the agent executes its work, such as a cloud sandbox, a GitHub Actions runner, or a remote custom environment.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/GithubCopilot.tsx",
    ],
  },
  {
    id: "docs-github-com-en-copilot-concepts-prompting-response-customization",
    title: "docs.github.com/en/copilot/concepts/prompting/response-customization",
    url: "https://docs.github.com/en/copilot/concepts/prompting/response-customization",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "These are specified in files called AGENTS.md, CLAUDE.md, or GEMINI.md.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/ChoosingTools.tsx",
    ],
  },
  {
    id: "docs-github-com-en-copilot-how-tos-copilot-cli-set-up-copilot-cli-inst",
    title: "docs.github.com/en/copilot/how-tos/copilot-cli/set-up-copilot-cli/install-copilot-cli",
    url: "https://docs.github.com/en/copilot/how-tos/copilot-cli/set-up-copilot-cli/install-copilot-cli",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "shell copy brew install --cask copilot-cli",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/GithubCopilot.tsx",
    ],
  },
  {
    id: "docs-github-com-en-copilot-how-tos-copilot-on-github-customize-copilot",
    title: "docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instruct",
    url: "https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "You can create one or more AGENTS.md files, stored anywhere within the repository. When Copilot is working, the nearest AGENTS.md file in the directory tree will take precedence.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/GithubCopilot.tsx",
    ],
  },
  {
    id: "docs-github-com-en-enterprise-cloud-latest-admin-managing-iam-iam-conf",
    title: "docs.github.com/en/enterprise-cloud@latest/admin/managing-iam/iam-configuration-reference/",
    url: "https://docs.github.com/en/enterprise-cloud@latest/admin/managing-iam/iam-configuration-reference/username-considerations-for-external-authentication",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Usernames for user accounts on GitHub can only contain alphanumeric characters and dashes (-).",
    ],
    usedByFiles: [
      "client/src/pages/git/github/Account.tsx",
    ],
  },
  {
    id: "docs-github-com-en-integrations-how-tos-slack-customize-notifications",
    title: "docs.github.com/en/integrations/how-tos/slack/customize-notifications",
    url: "https://docs.github.com/en/integrations/how-tos/slack/customize-notifications",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "By default, when you configure workflow notifications without passing any filters, it is configured for workflows triggered via pull requests targeting your default branch. You can pass one or multiple entries.",
      "Currently, it is only possible to have one required label filter per repository.",
      "When a label filter is set, only notifications for events including the specified label will be sent.",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/Notifications.tsx",
    ],
  },
  {
    id: "docs-github-com-en-issues-planning-and-tracking-with-projects-automati",
    title: "docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/auto",
    url: "https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/automating-projects-using-actions",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "GITHUB_TOKEN is scoped to the repository level and cannot access projects. To access projects you can either create a GitHub App (recommended for organization projects) or a personal access token (recommended for user projects).",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/Projects.tsx",
    ],
  },
  {
    id: "docs-github-com-en-pull-requests-how-tos-review-pull-requests-approvin",
    title: "docs.github.com/en/pull-requests/how-tos/review-pull-requests/approving-a-pull-request-wit",
    url: "https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/approving-a-pull-request-with-required-reviews",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Pull request authors cannot approve their own pull requests.",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/MergeGovernance.tsx",
    ],
  },
  {
    id: "docs-github-com-en-repositories-managing-your-repositorys-settings-and",
    title: "docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizin",
    url: "https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners",
    kind: "official-docs",
    verifiedAt: "2026-08-23",
    quotes: [
      // 2026-08-23 再照合。CODEOWNERS の例は原文のまま。コメント行の改行を戻した
      "# Order is important; the last matching pattern takes the most\n# precedence. When someone opens a pull request that only\n# modifies JS files, only @js-owner and not the global\n# owner(s) will be requested for a review.",
      "Code owners are automatically requested for review when someone opens a pull request that modifies code that they own.",
      "To use a CODEOWNERS file, create a new file called CODEOWNERS in the.github/, root, or docs/ directory of the repository, in the branch where you'd like to add the code owners.",
    ],
    usedByFiles: [
      "client/src/pages/devflow/review/PullRequest.tsx",
      "client/src/pages/git/flow-automation/Assignment.tsx",
    ],
  },
  {
    id: "dora-dev-insights-dora-metrics-history",
    title: "dora.dev/insights/dora-metrics-history/",
    url: "https://dora.dev/insights/dora-metrics-history/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "In 2023, DORA made a significant adjustment to the stability metrics. The metric historically known as \"mean time to recover (MTTR)\" or \"time to restore service\" was renamed and redefined as failed deployment recovery time.",
    ],
    usedByFiles: [
      "client/src/pages/devflow/devops/Dora.tsx",
    ],
  },
  {
    id: "github-blog-changelog-2023-02-02-github-actions-updating-the-default-g",
    title: "github.blog/changelog/2023-02-02-github-actions-updating-the-default-github_token-permissi",
    url: "https://github.blog/changelog/2023-02-02-github-actions-updating-the-default-github_token-permissions-to-read-only/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "As a default, this is too permissive, so to improve security we would like to change the default going forward to a read-only token. You can still flip it to read/write if needed. This change will not impact any existing enterprises, organizations or repositories.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/Reference.tsx",
    ],
  },
  {
    id: "github-blog-security-application-security-token-authentication-require",
    title: "github.blog/security/application-security/token-authentication-requirements-for-git-operat",
    url: "https://github.blog/security/application-security/token-authentication-requirements-for-git-operations/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Beginning August 13, 2021, we will no longer accept account passwords when authenticating Git operations on GitHub.com.",
    ],
    usedByFiles: [
      "client/src/pages/git/github-actions/SecretsPermissions.tsx",
    ],
  },
  {
    id: "github-com-actions-labeler-blob-v7-0-0-readme-md",
    title: "github.com/actions/labeler/blob/v7.0.0/README.md",
    // 2026-08-23: main は動く出典で、引用が後から黙って外れる。リリースタグに固定した
    url: "https://github.com/actions/labeler/blob/v7.0.0/README.md",
    kind: "official-repo",
    verifiedAt: "2026-08-23",
    quotes: [
      "# Add 'Documentation' label to any file changes within 'docs' or 'guides' folders\nDocumentation:\n- changed-files:\n  - any-glob-to-any-file:\n    - docs/*\n    - guides/*",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/Labels.tsx",
    ],
  },
  {
    id: "github-com-anthropics-claude-code-action",
    title: "github.com/anthropics/claude-code-action",
    url: "https://github.com/anthropics/claude-code-action",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "A general-purpose Claude Code action for GitHub PRs and issues that can answer questions and implement code changes. This action intelligently detects when to activate based on your workflow context-whether responding to @claude mentions, issue assignments, or executing automation tasks with explicit prompts.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/cicd-headless/GitHubActions.tsx",
    ],
  },
  {
    id: "github-com-anthropics-claude-code-action-blob-v1-0-200-docs-usage-md",
    title: "github.com/anthropics/claude-code-action/blob/v1.0.200/docs/usage.md",
    // 2026-08-23: main も v1 も動く参照なので、不変のリリースタグに固定した
    url: "https://github.com/anthropics/claude-code-action/blob/v1.0.200/docs/usage.md",
    kind: "official-repo",
    verifiedAt: "2026-08-23",
    quotes: [
      "- uses: anthropics/claude-code-action@v1\n  with:\n    anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}\n    # Or use OAuth token instead:\n    # claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/AutoTestRefactor.tsx",
    ],
  },
  {
    id: "github-com-anthropics-claude-code-changelog-2-1-186",
    title: "anthropics/claude-code CHANGELOG（2.1.186）",
    url: "https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md",
    kind: "official-repo",
    verifiedAt: "2026-11-07",
    quotes: [
      "Added `teammateMode: \"iterm2\"` setting with a warning when auto mode cannot find the `it2` CLI",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ide-agent-teams/AgentOrchestration.tsx",
    ],
  },
  {
    id: "github-com-features-copilot-plans",
    title: "github.com/features/copilot/plans",
    url: "https://github.com/features/copilot/plans",
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "Free For getting started with GitHub Copilot. $ 0 USD Get started Open in VS Code What's included: 2,000 completions per month",
      "Pro For everyday coding with agents in GitHub Copilot. $ 10 USD per user / month Get started Everything in Free and: Access to Copilot in the cloud and code review Unlimited code completion and next edit suggestions",
      "Free plan Limited chat and agent usage",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/GithubCopilot.tsx",
    ],
  },
  {
    id: "github-com-google-gemini-gemini-cli-blob-main-docs-cli-checkpointing-m",
    title: "github.com/google-gemini/gemini-cli/blob/main/docs/cli/checkpointing.md",
    url: "https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/checkpointing.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "Gemini CLI includes a Checkpointing feature that automatically saves a snapshot of your project's state before any file modifications are made by AI-powered tools. This lets you safely experiment with and apply code changes, knowing you can instantly revert back to the state before the tool was run.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/GeminiCli.tsx",
    ],
  },
  {
    id: "github-com-google-gemini-gemini-cli-blob-main-docs-reference-configura",
    title: "github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md",
    url: "https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "--approval-mode <mode>: Sets the approval mode for tool calls. Available modes: default: Prompt for approval on each tool call (default behavior) auto_edit: Automatically approve edit tools (replace, write_file) while prompting for others yolo: Automatically approve all tool calls (equivalent to --yolo) plan: Read-only mode for tool calls (requires experimental planning to be enabled).",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/GeminiCli.tsx",
    ],
  },
  {
    id: "github-com-google-labs-code-design-md-blob-main-docs-spec-md",
    title: "github.com/google-labs-code/design.md/blob/main/docs/spec.md",
    url: "https://github.com/google-labs-code/design.md/blob/main/docs/spec.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "spacing: <scale-level>: <Dimension | number>",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/multi-ai-architecture/DesignMd.tsx",
    ],
  },
  {
    id: "github-com-mdn-browser-compat-data-blob-main-css-properties-gap-json",
    title: "github.com/mdn/browser-compat-data/blob/main/css/properties/gap.json",
    url: "https://github.com/mdn/browser-compat-data/blob/main/css/properties/gap.json",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "support\": { \"chrome\": { \"version_added\":",
    ],
    usedByFiles: [
      "client/src/pages/react/css-layout/Flexbox.tsx",
    ],
  },
  {
    id: "github-com-openai-codex-blob-main-readme-md",
    title: "github.com/openai/codex/blob/main/README.md",
    url: "https://github.com/openai/codex/blob/main/README.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "Codex CLI can also be installed via the following package managers:",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/OpenAiCodex.tsx",
    ],
  },
  {
    id: "github-com-openai-codex-blob-main-docs-install-md",
    title: "github.com/openai/codex/blob/main/docs/install.md",
    url: "https://github.com/openai/codex/blob/main/docs/install.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "Codex is written in Rust, so it honors the RUST_LOG environment variable to configure its logging behavior.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/OpenAiCodex.tsx",
    ],
  },
  {
    id: "github-com-stoplightio-prism-blob-master-docs-getting-started-03-cli-m",
    title: "github.com/stoplightio/prism/blob/master/docs/getting-started/03-cli.md",
    url: "https://github.com/stoplightio/prism/blob/master/docs/getting-started/03-cli.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "prism mock https://raw.githack.com/OAI/OpenAPI-Specification/master/examples/v3.0/petstore-expanded.yaml ✔ success Prism is listening on http://127.0.0.1:4010 ● note GET http://127.0.0.1:4010/pets",
    ],
    usedByFiles: [
      "client/src/pages/react/api-design/OpenApiSwagger.tsx",
    ],
  },
  {
    id: "github-com-stoplightio-prism-blob-master-docs-guides-01-mocking-md",
    title: "github.com/stoplightio/prism/blob/master/docs/guides/01-mocking.md",
    url: "https://github.com/stoplightio/prism/blob/master/docs/guides/01-mocking.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "If a response has an example, it will be used for that response. If there are multiple examples, then they can be selected by name. In the following OpenAPI description, the operation has a 200 OK response and multiple examples:",
    ],
    usedByFiles: [
      "client/src/pages/api/build/MockServer.tsx",
    ],
  },
  {
    id: "github-com-vercel-next-js-blob-v15-5-4-docs-01-app-03-api-reference-05",
    title: "github.com/vercel/next.js/blob/v15.5.4/docs/01-app/03-api-reference/05-config/01-next-conf",
    url: "https://github.com/vercel/next.js/blob/v15.5.4/docs/01-app/03-api-reference/05-config/01-next-config-js/ppr.mdx",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "In Next.js 15, you can incrementally adopt Partial Prerendering in layouts and pages by setting the ppr option in next.config.js to incremental, and exporting the experimental_ppr route config option at the top of the file:",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Ppr.tsx",
    ],
  },
  {
    id: "github-com-vercel-next-js-blob-v15-5-4-packages-next-src-server-lib-ex",
    title: "github.com/vercel/next.js/blob/v15.5.4/packages/next/src/server/lib/experimental/ppr.ts",
    url: "https://github.com/vercel/next.js/blob/v15.5.4/packages/next/src/server/lib/experimental/ppr.ts",
    kind: "official-repo",
    verifiedAt: "2026-08-23",
    quotes: [
      // 2026-08-23 再照合。v15.5.4 のソースは原文のまま。JSDoc の改行を戻した
      "/**\n * If set to `incremental`, only those leaf pages that export\n * `experimental_ppr = true` will have partial prerendering enabled. If any\n * page exports this value as `false` or does not export it at all will not\n * have partial prerendering enabled. If set to a boolean, the options for\n * `experimental_ppr` will be ignored.\n */",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Ppr.tsx",
    ],
  },
  {
    id: "help-figma-com-hc-en-us-articles-15023124644247-guide-to-dev-mode",
    title: "help.figma.com/hc/en-us/articles/15023124644247-Guide-to-Dev-Mode",
    url: "https://help.figma.com/hc/en-us/articles/15023124644247-Guide-to-Dev-Mode",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Dev Mode in Figma gives you everything you need to navigate design files and transform designs into code. With Dev Mode, designers and developers can stay on the same page, making sure important details aren't lost in the handoff process.",
    ],
    usedByFiles: [
      "client/src/pages/devflow/designops/Handoff.tsx",
    ],
  },
  {
    id: "kiro-dev-docs-upgrade-guides-migrating-from-q",
    title: "kiro.dev/docs/upgrade-guides/migrating-from-q/",
    url: "https://kiro.dev/docs/upgrade-guides/migrating-from-q/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Kiro CLI is the next update of the Q CLI. Your existing Q Developer CLI workflows, subscription, and authentication continue to work without any changes.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/AmazonQDeveloper.tsx",
    ],
  },
  {
    id: "learn-chatgpt-com-docs-agent-approvals-security",
    title: "learn.chatgpt.com/docs/agent-approvals-security",
    url: "https://learn.chatgpt.com/docs/agent-approvals-security",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "OS-level sandbox Codex enforces the sandbox differently depending on your OS:",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/ai-coding-agents/OpenAiCodex.tsx",
    ],
  },
  {
    id: "learn-microsoft-com-en-us-windows-wsl-compare-versions",
    title: "learn.microsoft.com/en-us/windows/wsl/compare-versions",
    url: "https://learn.microsoft.com/en-us/windows/wsl/compare-versions",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "A traditional VM experience can be slow to boot up, is isolated, consumes a lot of resources, and requires your time to manage it. WSL 2 does not have these attributes.",
    ],
    usedByFiles: [
      "client/src/pages/git/advanced/WSL2.tsx",
    ],
  },
  {
    id: "learn-microsoft-com-en-us-windows-wsl-install",
    title: "learn.microsoft.com/en-us/windows/wsl/install",
    url: "https://learn.microsoft.com/en-us/windows/wsl/install",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "You must be running Windows 10 version 2004 and higher (Build 19041 and higher) or Windows 11 to use the commands below.",
    ],
    usedByFiles: [
      "client/src/pages/git/advanced/WSL2.tsx",
    ],
  },
  {
    id: "nextjs-org-blog-next-10",
    title: "nextjs.org/blog/next-10",
    url: "https://nextjs.org/blog/next-10",
    kind: "official-post",
    verifiedAt: "2026-08-16",
    quotes: [
      "- **Built-in Image Component and Automatic Image Optimization**: Automatically optimize images using the new next/image component",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-basics/WhatIsNextjs.tsx",
    ],
  },
  {
    id: "nextjs-org-blog-next-15",
    title: "nextjs.org/blog/next-15",
    url: "https://nextjs.org/blog/next-15",
    kind: "official-post",
    verifiedAt: "2026-08-16",
    quotes: [
      "Next.js now supports the TypeScript next.config.ts file type and provides a NextConfig type for autocomplete and type-safe options:",
      "We are happy to announce that next dev --turbo is now **stable and ready** to speed up your development experience.",
      "npx @next/codemod@canary next-async-request-api.",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Features.tsx",
    ],
  },
  {
    id: "nextjs-org-blog-next-15-1",
    title: "nextjs.org/blog/next-15-1",
    url: "https://nextjs.org/blog/next-15-1",
    kind: "official-post",
    verifiedAt: "2026-08-16",
    quotes: [
      "The after() API is now stable following its introduction in the first Next.js 15 RC.",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Features.tsx",
    ],
  },
  {
    id: "nextjs-org-blog-turbopack-for-development-stable",
    title: "nextjs.org/blog/turbopack-for-development-stable",
    url: "https://nextjs.org/blog/turbopack-for-development-stable",
    kind: "official-post",
    verifiedAt: "2026-08-16",
    quotes: [
      "This release specifically marks the next dev --turbo command as stable. Production builds (next build --turbo) are not supported yet, but keep reading for an update as they are in progress.",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Features.tsx",
    ],
  },
  {
    id: "nextjs-org-docs-app-api-reference-components-link",
    title: "nextjs.org/docs/app/api-reference/components/link",
    url: "https://nextjs.org/docs/app/api-reference/components/link",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Prefetching happens when a <Link /> component enters the user's viewport (initially or through scroll). Next.js prefetches and loads the linked route (denoted by the href) and its data in the background to improve the performance of client-side navigations. If the prefetched data has expired by the time the user hovers over a <Link />, Next.js will attempt to prefetch it again. **Prefetching is only enabled in production**.",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-basics/NextRouting.tsx",
    ],
  },
  {
    id: "nextjs-org-docs-app-api-reference-config-next-config-js-authinterrupts",
    title: "nextjs.org/docs/app/api-reference/config/next-config-js/authInterrupts",
    url: "https://nextjs.org/docs/app/api-reference/config/next-config-js/authInterrupts",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "The authInterrupts configuration option allows you to use forbidden and unauthorized APIs in your application.",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Features.tsx",
    ],
  },
  {
    id: "nextjs-org-docs-app-api-reference-file-conventions-error",
    title: "nextjs.org/docs/app/api-reference/file-conventions/error",
    url: "https://nextjs.org/docs/app/api-reference/file-conventions/error",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Error boundaries must be Client Components",
    ],
    usedByFiles: [
      "client/src/pages/react/architecture/ArchOverview.tsx",
    ],
  },
  {
    id: "nextjs-org-docs-app-api-reference-functions-cachelife",
    title: "nextjs.org/docs/app/api-reference/functions/cacheLife",
    url: "https://nextjs.org/docs/app/api-reference/functions/cacheLife",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "'use cache' import { cacheLife } from 'next/cache' export default async function BlogPage() { cacheLife('days')",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Ppr.tsx",
    ],
  },
  {
    id: "nextjs-org-docs-app-api-reference-functions-fetch",
    title: "nextjs.org/docs/app/api-reference/functions/fetch",
    url: "https://nextjs.org/docs/app/api-reference/functions/fetch",
    kind: "official-docs",
    verifiedAt: "2026-08-23",
    quotes: [
      // 2026-08-23 再照合。revalidate の説明は原文のまま。箇条書きの改行を戻した
      "* **`false`** - Cache the resource indefinitely. Semantically equivalent to `revalidate: Infinity`. The HTTP cache may evict older resources over time.\n* **`0`** - Prevent the resource from being cached.\n* **`number`** - (in seconds) Specify the resource should have a cache lifetime of at most `n` seconds.",
    ],
    usedByFiles: [
      "client/src/pages/api/practice/NextApi.tsx",
    ],
  },
  {
    id: "nextjs-org-docs-app-api-reference-functions-forbidden",
    title: "nextjs.org/docs/app/api-reference/functions/forbidden",
    url: "https://nextjs.org/docs/app/api-reference/functions/forbidden",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "| Version | Changes | | --------- | ----------------------- | | v15.1.0 | forbidden introduced. |",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Features.tsx",
    ],
  },
  {
    id: "nextjs-org-docs-app-guides-data-security",
    title: "nextjs.org/docs/app/guides/data-security",
    url: "https://nextjs.org/docs/app/guides/data-security",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "By default, when a Server Action is created and exported, it is reachable via a direct POST request, not just through your application's UI. This means, even if a Server Action or utility function is not imported elsewhere in your code, it can still be called externally.",
    ],
    usedByFiles: [
      "client/src/pages/api/practice/NextApi.tsx",
    ],
  },
  {
    id: "nextjs-org-docs-app-guides-upgrading-version-15",
    title: "nextjs.org/docs/app/guides/upgrading/version-15",
    url: "https://nextjs.org/docs/app/guides/upgrading/version-15",
    kind: "official-docs",
    verifiedAt: "2026-08-23",
    quotes: [
      // 2026-08-23 再照合。3 語だけでは誤って一致しうるので、
      // 非同期化の一文まで含めて原文の改行のまま持つ
      "Previously synchronous Request-time APIs that rely on request information are now **asynchronous**:\n\n* [`cookies`](/docs/app/api-reference/functions/cookies)\n* [`headers`](/docs/app/api-reference/functions/headers)\n* [`draftMode`](/docs/app/api-reference/functions/draft-mode)",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Features.tsx",
    ],
  },
  {
    id: "nuxt-com-docs-3-x-getting-started-upgrade",
    title: "nuxt.com/docs/3.x/getting-started/upgrade",
    url: "https://nuxt.com/docs/3.x/getting-started/upgrade",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "When you set your compatibilityVersion to 4, defaults throughout your Nuxt configuration will change to opt in to Nuxt v4 behavior, but you can granularly re-enable Nuxt v3 behavior when testing, following the commented out lines above.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-basics/WhatIsNuxt.tsx",
    ],
  },
  {
    id: "nuxt-com-docs-4-x-directory-structure-app-layouts",
    title: "nuxt.com/docs/4.x/directory-structure/app/layouts",
    url: "https://nuxt.com/docs/4.x/directory-structure/app/layouts",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Layouts are enabled by adding <NuxtLayout> to your app.vue:",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-basics/RoutingLayouts.tsx",
    ],
  },
  {
    id: "nuxt-com-docs-4-x-directory-structure-app-pages",
    title: "nuxt.com/docs/4.x/directory-structure/app/pages",
    url: "https://nuxt.com/docs/4.x/directory-structure/app/pages",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "If you need a catch-all route, you create it by using a file named like [",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-basics/RoutingLayouts.tsx",
    ],
  },
  {
    id: "nuxt-com-docs-4-x-directory-structure-tsconfig",
    title: "nuxt.com/docs/4.x/directory-structure/tsconfig",
    url: "https://nuxt.com/docs/4.x/directory-structure/tsconfig",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Nuxt automatically generates multiple TypeScript configuration files (.nuxt/tsconfig.app.json,.nuxt/tsconfig.server.json,.nuxt/tsconfig.node.json and.nuxt/tsconfig.shared.json) that include recommended basic TypeScript configuration for your project, references to auto-imports, API route types, path aliases, and more.",
    ],
    usedByFiles: [
      "client/src/pages/vue/advanced/LatestFeatures.tsx",
      "client/src/pages/vue/nuxt-basics/WhatIsNuxt.tsx",
    ],
  },
  {
    id: "nuxt-com-docs-4-x-getting-started-data-fetching",
    title: "nuxt.com/docs/4.x/getting-started/data-fetching",
    url: "https://nuxt.com/docs/4.x/getting-started/data-fetching",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "The payload is a JavaScript object accessible through useNuxtApp().payload. It is used on the client to avoid refetching the same data when the code is executed in the browser during hydration.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-basics/DataFetching.tsx",
    ],
  },
  {
    id: "nuxt-com-docs-4-x-getting-started-deployment",
    title: "nuxt.com/docs/4.x/getting-started/deployment",
    url: "https://nuxt.com/docs/4.x/getting-started/deployment",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "When running nuxt build with the Node server preset, the result will be an entry point that launches a ready-to-run Node server.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-server/Deploy.tsx",
    ],
  },
  {
    id: "nuxt-com-docs-4-x-getting-started-upgrade",
    title: "nuxt.com/docs/4.x/getting-started/upgrade",
    url: "https://nuxt.com/docs/4.x/getting-started/upgrade",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Nuxt now defaults to a new directory structure, with backwards compatibility (so if Nuxt detects you are using the old structure, such as with a top-level app/pages/ directory, this new structure will not apply).",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-basics/WhatIsNuxt.tsx",
      "client/src/pages/vue/nuxt-server/ServerApi.tsx",
    ],
  },
  {
    id: "openapi-ts-dev-openapi-fetch",
    title: "openapi-ts.dev/openapi-fetch/",
    url: "https://openapi-ts.dev/openapi-fetch/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "only present if 4XX or 5XX response } = await",
    ],
    usedByFiles: [
      "client/src/pages/api/practice/ReactApi.tsx",
    ],
  },
  {
    id: "opentelemetry-io-docs-what-is-opentelemetry",
    title: "opentelemetry.io/docs/what-is-opentelemetry/",
    url: "https://opentelemetry.io/docs/what-is-opentelemetry/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Open source, as well as vendor- and tool-agnostic, meaning that it can be used with a broad variety of observability backends, including open source tools like Jaeger and Prometheus, as well as commercial offerings.",
    ],
    usedByFiles: [
      "client/src/pages/infra/observability/Monitoring.tsx",
    ],
  },
  {
    id: "owasp-org-api-security-editions-2023-en-0x11-t10",
    title: "owasp.org/API-Security/editions/2023/en/0x11-t10/",
    url: "https://owasp.org/API-Security/editions/2023/en/0x11-t10/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "API1:2023 - Broken Object Level Authorization",
    ],
    usedByFiles: [
      "client/src/pages/api/quality/Security.tsx",
    ],
  },
  {
    id: "platform-claude-com-docs-en-about-claude-model-deprecations",
    title: "platform.claude.com/docs/en/about-claude/model-deprecations",
    url: "https://platform.claude.com/docs/en/about-claude/model-deprecations",
    kind: "official-docs",
    verifiedAt: "2026-11-08",
    quotes: [
      "| June 15, 2026   | `claude-sonnet-4-20250514` | `claude-sonnet-5-5`     |",
    ],
    usedByFiles: [
      "client/src/pages/ai-ml/lmops/LmopsWorkflow.tsx",
    ],
  },
  {
    id: "platform-claude-com-docs-en-build-with-claude-prompt-caching",
    title: "platform.claude.com/docs/en/build-with-claude/prompt-caching",
    url: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Cache read tokens are 0.1 times the base input tokens price",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/claude-core/TokenOptimization.tsx",
    ],
  },
  {
    id: "platform-claude-com-docs-en-models-overview",
    title: "platform.claude.com/docs/en/models/overview",
    url: "https://platform.claude.com/docs/en/models/overview",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "| Claude API ID | `claude-fable-5-2` | `claude-opus-5-6` | `claude-sonnet-5-6` | `claude-haiku-5-5` |",
      "| [Context window](https://platform.claude.com/docs/en/build-with-claude/context-windows) | 1M tokens | 1M tokens | 1M tokens | 1M tokens |",
    ],
    usedByFiles: [
      "client/src/pages/ai-ml/lmops/LlmBasics.tsx",
      "client/src/pages/ai-ml/lmops/LmopsWorkflow.tsx",
    ],
  },
  {
    id: "r3f-docs-pmnd-rs-getting-started-your-first-scene",
    title: "r3f.docs.pmnd.rs/getting-started/your-first-scene",
    url: "https://r3f.docs.pmnd.rs/getting-started/your-first-scene",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Note that we don't need to import anything, All three.js objects will be treated as native JSX elements, just like you can just write <div /> or <span /> in regular ReactDOM. The general rule is that Fiber components are available under the camel-case version of their name in three.js.",
    ],
    usedByFiles: [
      "client/src/pages/threejs/practical/r3f-basics.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-boxpistols-dev-album-main-client-src-hooks-u",
    title: "raw.githubusercontent.com/BoxPistols/dev-album/main/client/src/hooks/useChatHistory.ts",
    url: "https://raw.githubusercontent.com/BoxPistols/dev-album/main/client/src/hooks/useChatHistory.ts",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "function saveMessages(messages: ChatMessage[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages)); }",
    ],
    usedByFiles: [
      "client/src/pages/PolicyChatQuota.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-google-labs-code-design-md-main-readme-md",
    title: "raw.githubusercontent.com/google-labs-code/design.md/main/README.md",
    url: "https://raw.githubusercontent.com/google-labs-code/design.md/main/README.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "The linter runs eleven rules against a parsed DESIGN.md. Each rule produces findings at a fixed severity level.",
      "Valid component properties: backgroundColor, textColor, typography, rounded, padding, size, height, width.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/multi-ai-architecture/DesignMd.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-integrations-slack-master-readme-md",
    title: "raw.githubusercontent.com/integrations/slack/master/README.md",
    url: "https://raw.githubusercontent.com/integrations/slack/master/README.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "| Event | Is filtered | | ---------------------- | ----------------- | | Pull | ✅ Yes | | Comment (PR and Issue) | ✅ Yes | | Issue | ✅ Yes | | Review | ✅ Yes | | Commit/Push | ❌ No | | Branch | ❌ No |",
    ],
    usedByFiles: [
      "client/src/pages/git/flow-automation/Notifications.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-mrdoob-three-js-r185-examples-jsm-controls-ma",
    title: "raw.githubusercontent.com/mrdoob/three.js/r185/examples/jsm/controls/MapControls.js",
    // 2026-08-23: dev ブランチは動く出典。リリースタグ r185 に固定した
    url: "https://raw.githubusercontent.com/mrdoob/three.js/r185/examples/jsm/controls/MapControls.js",
    kind: "official-repo",
    verifiedAt: "2026-08-23",
    quotes: [
      "/**\n * This class is intended for transforming a camera over a map from bird's eye perspective.\n * The class shares its implementation with {@link OrbitControls} but uses a specific preset\n * for mouse/touch interaction and disables screen space panning by default.\n *\n * - Orbit: Right mouse, or left mouse + ctrl/meta/shiftKey",
    ],
    usedByFiles: [
      "client/src/pages/threejs/applied/orbit-controls.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-mrdoob-three-js-r185-src-materials-meshphongm",
    title: "raw.githubusercontent.com/mrdoob/three.js/r185/src/materials/MeshPhongMaterial.js",
    // 2026-08-23: dev ブランチは動く出典。リリースタグ r185 に固定した
    url: "https://raw.githubusercontent.com/mrdoob/three.js/r185/src/materials/MeshPhongMaterial.js",
    kind: "official-repo",
    verifiedAt: "2026-08-23",
    quotes: [
      "\t\t * @type {number}\n\t\t * @default 30\n\t\t */\n\t\tthis.shininess = 30;",
    ],
    usedByFiles: [
      "client/src/pages/threejs/basics/material.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-mui-material-ui-master-docs-data-material-in",
    title: "raw.githubusercontent.com/mui/material-ui/master/docs/data/material/integrations/nextjs/ne",
    url: "https://raw.githubusercontent.com/mui/material-ui/master/docs/data/material/integrations/nextjs/nextjs.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "Start by ensuring that you already have @mui/material and next installed. Then, run one of the following commands to install the dependencies:",
      "diff title=\"app/layout.tsx\" +import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-css/TailwindMui.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-mui-material-ui-master-docs-data-material-mi",
    title: "raw.githubusercontent.com/mui/material-ui/master/docs/data/material/migration/upgrade-to-v",
    url: "https://raw.githubusercontent.com/mui/material-ui/master/docs/data/material/migration/upgrade-to-v7/upgrade-to-v7.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "The deprecated Grid component has been renamed to GridLegacy. The Grid2 component has been moved to the Grid namespace.",
    ],
    usedByFiles: [
      "client/src/pages/react/mui/MuiComponents.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-mui-material-ui-master-packages-mui-material",
    title: "raw.githubusercontent.com/mui/material-ui/master/packages/mui-material/src/styles/createTy",
    url: "https://raw.githubusercontent.com/mui/material-ui/master/packages/mui-material/src/styles/createTypography.js",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "const variants = { h1: buildVariant(fontWeightLight, 96, 1.167, -1.5), h2: buildVariant(fontWeightLight, 60, 1.2, -0.5), h3: buildVariant(fontWeightRegular, 48, 1.167, 0),",
    ],
    usedByFiles: [
      "client/src/pages/react/mui/MuiIntro.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nitrojs-nitro-main-docs-2-deploy-0-index-md",
    title: "raw.githubusercontent.com/nitrojs/nitro/main/docs/2.deploy/0.index.md",
    url: "https://raw.githubusercontent.com/nitrojs/nitro/main/docs/2.deploy/0.index.md",
    kind: "official-repo",
    verifiedAt: "2026-11-07",
    quotes: [
      "When deploying to production using CI/CD, Nitro tries to detect the provider environment and set the right preset automatically, with no configuration required. The following providers can be auto-detected with zero config:",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-server/Deploy.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nodejs-release-main-schedule-json",
    title: "Node.jsのリリーススケジュール（nodejs/Release）",
    url: "https://raw.githubusercontent.com/nodejs/Release/main/schedule.json",
    kind: "official-repo",
    verifiedAt: "2026-11-08",
    quotes: [
      "\"end\": \"2026-04-30\",\n    \"codename\": \"Iron\"",
      "\"end\": \"2028-04-30\",\n    \"codename\": \"Krypton\"",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/cicd-headless/HeadlessMode.tsx",
      "client/src/pages/git/github-actions/TriggersJobs.tsx",
      "client/src/pages/infra/devops/Containers.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nuxt-nuxt-3-x-docs-1-getting-started-18-upgr",
    title: "raw.githubusercontent.com/nuxt/nuxt/3.x/docs/1.getting-started/18.upgrade.md",
    url: "https://raw.githubusercontent.com/nuxt/nuxt/3.x/docs/1.getting-started/18.upgrade.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "Until the release, it is possible to test many of Nuxt 4's breaking changes from Nuxt version 3.12+.",
    ],
    usedByFiles: [
      "client/src/pages/vue/advanced/LatestFeatures.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nuxt-nuxt-main-docs-1-getting-started-15-pre",
    title: "raw.githubusercontent.com/nuxt/nuxt/v4.7.1/docs/1.getting-started/17.prerendering.md",
    url: "https://raw.githubusercontent.com/nuxt/nuxt/v4.7.1/docs/1.getting-started/17.prerendering.md",
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "You can now deploy the.output/public directory to any static hosting service or preview it locally with npx serve.output/public.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-server/RenderingModes.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nuxt-nuxt-main-docs-2-directory-structure-1",
    title: "raw.githubusercontent.com/nuxt/nuxt/main/docs/2.directory-structure/1.app/1.middleware.md",
    url: "https://raw.githubusercontent.com/nuxt/nuxt/main/docs/2.directory-structure/1.app/1.middleware.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "3. Global route middleware, placed in the app/middleware/ with a.global suffix and is run on every route change.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-server/MiddlewarePlugins.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nuxt-nuxt-main-docs-2-directory-structure-1-2",
    title: "raw.githubusercontent.com/nuxt/nuxt/main/docs/2.directory-structure/1.app/1.plugins.md",
    url: "https://raw.githubusercontent.com/nuxt/nuxt/main/docs/2.directory-structure/1.app/1.plugins.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "You can use.server or.client suffix in the file name to load a plugin only on the server or client side.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-server/MiddlewarePlugins.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nuxt-nuxt-main-docs-3-guide-1-concepts-1-ren",
    title: "raw.githubusercontent.com/nuxt/nuxt/main/docs/3.guide/1.concepts/1.rendering.md",
    url: "https://raw.githubusercontent.com/nuxt/nuxt/main/docs/3.guide/1.concepts/1.rendering.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "- isr: number | boolean{lang=ts} - The behavior is the same as swr except that we are able to add the response to the CDN cache on platforms that support this (currently Netlify or Vercel). If true is used, the content persists until the next deploy inside the CDN.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-server/RenderingModes.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nuxt-nuxt-main-docs-3-guide-6-going-further",
    title: "raw.githubusercontent.com/nuxt/nuxt/main/docs/3.guide/6.going-further/10.runtime-config.md",
    url: "https://raw.githubusercontent.com/nuxt/nuxt/main/docs/3.guide/6.going-further/10.runtime-config.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "- On client-side, only keys in runtimeConfig.public and runtimeConfig.app (which is used by Nuxt internally) are available, and the object is both writable and reactive.",
      "Only a specially-named environment variable can override a runtime config property. That is, an uppercase environment variable starting with NUXT_ which uses _ to separate keys and case changes.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-server/Deploy.tsx",
      "client/src/pages/vue/nuxt-server/ServerApi.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-nuxt-nuxt-main-docs-4-api-2-composables-use",
    title: "raw.githubusercontent.com/nuxt/nuxt/main/docs/4.api/2.composables/use-fetch.md",
    url: "https://raw.githubusercontent.com/nuxt/nuxt/main/docs/4.api/2.composables/use-fetch.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "It automatically generates a key for the request, provides type hints for request url based on server routes, and infers API response type.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-server/ServerApi.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-pyenv-pyenv-master-commands-md",
    title: "pyenv COMMANDS.md",
    url: "https://raw.githubusercontent.com/pyenv/pyenv/master/COMMANDS.md",
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "Usage: pyenv latest [-k|--known] [--pre[release]] <prefix>",
      "-k/--known      Select from all known versions instead of installed",
    ],
    usedByFiles: [
      "client/src/pages/ai-ml/python-ml/PythonSetup.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-storybookjs-storybook-v8-6-14-migration-md",
    title: "raw.githubusercontent.com/storybookjs/storybook/v8.6.14/MIGRATION.md",
    url: "https://raw.githubusercontent.com/storybookjs/storybook/v8.6.14/MIGRATION.md",
    kind: "official-repo",
    verifiedAt: "2026-08-16",
    quotes: [
      "In Storybook 8, we have dropped Node.js 16 support since it reached end-of-life on 2023-09-11. Storybook 8 supports Node.js 18 and above.",
    ],
    usedByFiles: [
      "client/src/pages/react/storybook/SbSetup.tsx",
    ],
  },
  {
    id: "raw-githubusercontent-com-vueuse-vueuse-v14-4-0-packages-core-usefetch-in",
    title: "raw.githubusercontent.com/vueuse/vueuse/v14.4.0/packages/core/useFetch/index.ts",
    // 2026-08-23: main は動く出典。リリースタグ v14.4.0 に固定した
    url: "https://raw.githubusercontent.com/vueuse/vueuse/v14.4.0/packages/core/useFetch/index.ts",
    kind: "official-repo",
    verifiedAt: "2026-08-23",
    quotes: [
      "   * Will automatically refetch when:\n   * - the URL is changed if the URL is a ref\n   * - the payload is changed if the payload is a ref\n   *\n   * @default false\n   */\n  refetch?: MaybeRefOrGetter<boolean>",
    ],
    usedByFiles: [
      "client/src/pages/api/practice/VueApi.tsx",
    ],
  },
  {
    id: "react-dev-blog-2024-04-25-react-19-upgrade-guide",
    title: "react.dev/blog/2024/04/25/react-19-upgrade-guide",
    url: "https://react.dev/blog/2024/04/25/react-19-upgrade-guide",
    kind: "official-post",
    verifiedAt: "2026-08-16",
    quotes: [
      "Run all codemods listed in this guide with the React 19 codemod recipe:",
    ],
    usedByFiles: [
      "client/src/pages/react/react19/React19Upgrade.tsx",
    ],
  },
  {
    id: "react-dev-blog-2024-12-05-react-19",
    title: "react.dev/blog/2024/12/05/react-19",
    url: "https://react.dev/blog/2024/12/05/react-19",
    kind: "official-post",
    verifiedAt: "2026-08-16",
    quotes: [
      "New function components will no longer need forwardRef, and we will be publishing a codemod to automatically update your components to use the new ref prop. In future versions we will deprecate and remove forwardRef.",
    ],
    usedByFiles: [
      "client/src/pages/react/architecture/DesignSystem.tsx",
    ],
  },
  {
    id: "react-dev-learn-react-compiler",
    title: "react.dev/learn/react-compiler",
    url: "https://react.dev/learn/react-compiler",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Learn what React Compiler does and how it automatically optimizes your React application by handling memoization for you, eliminating the need for manual useMemo, useCallback, and React.memo.",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-advanced/Next15Ppr.tsx",
    ],
  },
  {
    id: "react-dev-learn-react-compiler-installation",
    title: "react.dev/learn/react-compiler/installation",
    url: "https://react.dev/learn/react-compiler/installation",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "<TerminalBlock> npm install -D babel-plugin-react-compiler@latest </TerminalBlock>",
    ],
    usedByFiles: [
      "client/src/pages/react/react19/React19Features.tsx",
    ],
  },
  {
    id: "react-dev-learn-reusing-logic-with-custom-hooks",
    title: "react.dev/learn/reusing-logic-with-custom-hooks",
    url: "https://react.dev/learn/reusing-logic-with-custom-hooks",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "If your linter is configured for React, it will enforce this naming convention. Scroll up to the sandbox above and rename useOnlineStatus to getOnlineStatus. Notice that the linter won't allow you to call useState or useEffect inside of it anymore. Only Hooks and components can call other Hooks!",
    ],
    usedByFiles: [
      "client/src/pages/react/hooks-deep/CustomHooks.tsx",
    ],
  },
  {
    id: "router-vuejs-org-guide-essentials-dynamic-matching-html",
    title: "router.vuejs.org/guide/essentials/dynamic-matching.html",
    url: "https://router.vuejs.org/guide/essentials/dynamic-matching.html",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "One thing to note when using routes with params is that when the user navigates from /users/johnny to /users/jolyne,",
    ],
    usedByFiles: [
      "client/src/pages/vue/state-routing/Router.tsx",
    ],
  },
  {
    id: "schemathesis-readthedocs-io-en-stable-reference-cli",
    title: "schemathesis.readthedocs.io/en/stable/reference/cli/",
    url: "https://schemathesis.readthedocs.io/en/stable/reference/cli/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "-u, --url URL Type: String Default: null Specifies the base URL for the API under test. Required for file-based schemas. $ st run openapi.yaml --url https://api.example.com",
    ],
    usedByFiles: [
      "client/src/pages/api/quality/ContractTesting.tsx",
    ],
  },
  {
    id: "spec-openapis-org-oas-v3-0-3",
    title: "spec.openapis.org/oas/v3.0.3",
    url: "https://spec.openapis.org/oas/v3.0.3",
    kind: "standard",
    verifiedAt: "2026-08-16",
    quotes: [
      "null is not supported as a type (see nullable for an alternative solution).",
    ],
    usedByFiles: [
      "client/src/pages/api/openapi/SchemaComponents.tsx",
    ],
  },
  {
    id: "spec-openapis-org-oas-v3-1-0",
    title: "spec.openapis.org/oas/v3.1.0",
    url: "https://spec.openapis.org/oas/v3.1.0",
    kind: "standard",
    verifiedAt: "2026-08-16",
    quotes: [
      "A self-contained or composite resource which defines or describes an API or elements of an API. The OpenAPI document MUST contain at least one paths field, a components field or a webhooks field.",
      "Determines whether this parameter is mandatory. If the parameter location is \"path\", this property is REQUIRED and its value MUST be true. Otherwise, the property MAY be included and its default value is false.",
      "This object is a superset of the JSON Schema Specification Draft 2020-12.",
    ],
    usedByFiles: [
      "client/src/pages/api/openapi/DocumentStructure.tsx",
      "client/src/pages/api/openapi/WhatIsOpenApi.tsx",
    ],
  },
  {
    id: "storybook-js-org-docs-8-builders-vite",
    title: "raw.githubusercontent.com/storybookjs/storybook/v8.6.14/docs/builders/vite.mdx",
    url: "https://raw.githubusercontent.com/storybookjs/storybook/v8.6.14/docs/builders/vite.mdx",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Out of the box, Storybook's Vite builder includes a set of configuration defaults for the supported frameworks, which are merged alongside your existing configuration file. For an optimal experience when using the Vite builder, we recommend applying any configuration directly inside Vite's configuration file (i.e., [`vite.config.js|ts`](https://vitejs.dev/config/)). When Storybook loads, it automatically merges the configuration into its own.",
    ],
    usedByFiles: [
      "client/src/pages/react/storybook/SbSetup.tsx",
    ],
  },
  {
    id: "storybook-js-org-docs-8-essentials",
    title: "raw.githubusercontent.com/storybookjs/storybook/v8.6.14/docs/essentials/index.mdx",
    url: "https://raw.githubusercontent.com/storybookjs/storybook/v8.6.14/docs/essentials/index.mdx",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "A major strength of Storybook are [addons](https://storybook.js.org/addons) that extend Storybook's UI and behavior. Storybook ships by default with a set of \"essential\" addons that add to the initial user experience. There are many third-party addons as well as \"official\" addons developed by the Storybook core team.",
    ],
    usedByFiles: [
      "client/src/pages/react/storybook/SbIntro.tsx",
    ],
  },
  {
    id: "storybook-js-org-docs-8-writing-tests-test-addon",
    title: "raw.githubusercontent.com/storybookjs/storybook/v8.6.14/docs/writing-tests/test-addon.mdx",
    url: "https://raw.githubusercontent.com/storybookjs/storybook/v8.6.14/docs/writing-tests/test-addon.mdx",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Storybook's Test addon allows you to test your components directly inside Storybook. On its own, it transforms your [stories](../writing-stories/index.mdx) into [component tests](./component-testing.mdx), which test the rendering and behavior of your components in a real browser environment.",
    ],
    usedByFiles: [
      "client/src/pages/react/storybook/SbAdvanced.tsx",
    ],
  },
  {
    id: "styled-components-com-docs-faqs",
    title: "styled-components.com/docs/faqs",
    url: "https://styled-components.com/docs/faqs",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "If you're using styled-components v6+, TypeScript types are included out of the box and you should not need a separate types package.",
    ],
    usedByFiles: [
      "client/src/pages/react/css-basics/StyledComponents.tsx",
    ],
  },
  {
    id: "tailwindcss-com-docs-dark-mode",
    title: "tailwindcss.com/docs/dark-mode",
    url: "https://tailwindcss.com/docs/dark-mode",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "If you want your dark theme to be driven by a CSS selector instead of the prefers-color-scheme media query, override the dark variant to use your custom selector:",
    ],
    usedByFiles: [
      "client/src/pages/react/design-tokens/DarkModeImpl.tsx",
    ],
  },
  {
    id: "tailwindcss-com-docs-installation-framework-guides-nextjs",
    title: "tailwindcss.com/docs/installation/framework-guides/nextjs",
    url: "https://tailwindcss.com/docs/installation/framework-guides/nextjs",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "02 Install Tailwind CSS Install @tailwindcss/postcss and its peer dependencies via npm. Terminal npm install tailwindcss @tailwindcss/postcss postcss",
    ],
    usedByFiles: [
      "client/src/pages/react/nextjs-css/TailwindMui.tsx",
    ],
  },
  {
    id: "tailwindcss-com-docs-theme",
    title: "tailwindcss.com/docs/theme",
    url: "https://tailwindcss.com/docs/theme",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Use @theme when you want a design token to map directly to a utility class, and use:root for defining regular CSS variables that shouldn't have corresponding utility classes.",
    ],
    usedByFiles: [
      "client/src/pages/react/design-tokens/TokensPractice.tsx",
    ],
  },
  {
    id: "tailwindcss-com-docs-upgrade-guide",
    title: "tailwindcss.com/docs/upgrade-guide",
    url: "https://tailwindcss.com/docs/upgrade-guide",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Using a JavaScript config file JavaScript config files are still supported for backward compatibility, but they are no longer detected automatically in v4. If you still need to use a JavaScript config file, you can load it explicitly using the @config directive: CSS @config \"../../tailwind.config.js\";",
    ],
    usedByFiles: [
      "client/src/pages/react/tailwind/Intro.tsx",
    ],
  },
  {
    id: "vercel-com-docs-functions-runtimes-edge",
    title: "vercel.com/docs/functions/runtimes/edge",
    url: "https://vercel.com/docs/functions/runtimes/edge",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Vercel recommends [migrating to Node.js](/docs/functions/runtimes/node-js) for improved performance and reliability.",
    ],
    usedByFiles: [
      "client/src/pages/infra/edge/EdgeFunctions.tsx",
    ],
  },
  {
    id: "vercel-com-docs-plans-hobby",
    title: "vercel.com/docs/plans/hobby",
    url: "https://vercel.com/docs/plans/hobby",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Optionally, add team members. Developer seats cost **$20 per user",
    ],
    usedByFiles: [
      "client/src/pages/react/deploy/Vercel.tsx",
    ],
  },
  {
    id: "vercel-com-kb-guide-a-record-and-caa-with-vercel",
    title: "vercel.com/kb/guide/a-record-and-caa-with-vercel",
    url: "https://vercel.com/kb/guide/a-record-and-caa-with-vercel",
    kind: "official-docs",
    verifiedAt: "2026-11-07",
    quotes: [
      "Use the `A` record value shown in your project's **Settings** > **Domains**. Vercel assigns anycast IP addresses per project, so the value can differ between projects.",
    ],
    usedByFiles: [
      "client/src/pages/react/deploy/Vercel.tsx",
    ],
  },
  {
    id: "vite-dev-config-server-options-server-port",
    title: "vite.dev/config/server-options#server-port",
    url: "https://vite.dev/config/server-options#server-port",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Specify server port. Note if the port is already being used, Vite will automatically try the next available port so this may not be the actual port the server ends up listening on.",
    ],
    usedByFiles: [
      "client/src/pages/vue/nuxt-basics/WhatIsNuxt.tsx",
    ],
  },
  {
    id: "vuejs-org-guide-scaling-up-state-management-html",
    title: "vuejs.org/guide/scaling-up/state-management.html",
    url: "https://vuejs.org/guide/scaling-up/state-management.html",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Existing users may be familiar with Vuex, the previous official state management library for Vue. With Pinia serving the same role in the ecosystem, Vuex is now in maintenance mode. It still works, but will no longer receive new features. It is recommended to use Pinia for new applications.",
    ],
    usedByFiles: [
      "client/src/pages/vue/state-routing/Pinia.tsx",
    ],
  },
  {
    id: "www-anthropic-com-engineering-managed-agents",
    title: "www.anthropic.com/engineering/managed-agents",
    url: "https://www.anthropic.com/engineering/managed-agents",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Managed Agents is a meta-harness in the same spirit, unopinionated about the specific harness that Claude will need in the future. Rather, it is a system with general interfaces that allow many different harnesses. For example, Claude Code is an excellent harness that we use widely across tasks.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/best-practices/HarnessEngineering.tsx",
    ],
  },
  {
    id: "www-chromatic-com-docs-threshold",
    title: "www.chromatic.com/docs/threshold/",
    url: "https://www.chromatic.com/docs/threshold/",
    kind: "official-docs",
    verifiedAt: "2026-08-16",
    quotes: [
      "Diff threshold values closer to 0 are more sensitive, but more likely to have false positives, while values closer to 1 are less sensitive, but less likely to have false positives. Chromatic's default threshold is.063, which balances high visual accuracy with low false positives (for example, from artifacts like anti-aliasing).",
    ],
    usedByFiles: [
      "client/src/pages/react/cdd-flow/DesignQA.tsx",
    ],
  },
  {
    id: "www-langchain-com-blog-improving-deep-agents-with-harness-engineering",
    title: "www.langchain.com/blog/improving-deep-agents-with-harness-engineering",
    url: "https://www.langchain.com/blog/improving-deep-agents-with-harness-engineering",
    kind: "official-post",
    verifiedAt: "2026-08-16",
    quotes: [
      "We used a simple recipe to iteratively improve deepagents-cli (our coding agent) 13.7 points from 52.8 to 66.5 on Terminal Bench 2.0. We only tweaked the harness and kept the model fixed, gpt-5.2-codex.",
    ],
    usedByFiles: [
      "client/src/pages/claude-code/best-practices/HarnessEngineering.tsx",
    ],
  },
  {
    id: "www-openapis-org-blog-2016-01-09-next-steps-for-the-oai-an-exciting-20",
    title: "www.openapis.org/blog/2016/01/09/next-steps-for-the-oai-an-exciting-2016-looms-ahead",
    url: "https://www.openapis.org/blog/2016/01/09/next-steps-for-the-oai-an-exciting-2016-looms-ahead",
    kind: "standard",
    verifiedAt: "2026-08-16",
    quotes: [
      "1. OADF renamed to \"OpenAPI Specification\" The initially suggested name for the harbored specification was OADF (\"Open API Definition Format\") - a name that seemingly begged to be replaced by something catchier; the members of the OAI have decided on \"OpenAPI Specification\" (abbreviated to \"OAS\") to be the new name going forward.",
    ],
    usedByFiles: [
      "client/src/pages/react/api-design/OpenApiSwagger.tsx",
    ],
  },
  {
    id: "www-rfc-editor-org-rfc-rfc9111",
    title: "www.rfc-editor.org/rfc/rfc9111",
    url: "https://www.rfc-editor.org/rfc/rfc9111",
    kind: "standard",
    verifiedAt: "2026-08-16",
    quotes: [
      "The public response directive indicates that a cache MAY store the response even if it would otherwise be prohibited, subject to the constraints defined in Section 3. In other words, public explicitly marks the response as cacheable. For example, public permits a shared cache to reuse a response to a request containing an Authorization header field (Section 3.5).",
    ],
    usedByFiles: [
      "client/src/pages/api/rest-design/Caching.tsx",
    ],
  },
  {
    id: "www-rfc-editor-org-rfc-rfc9457",
    title: "www.rfc-editor.org/rfc/rfc9457",
    url: "https://www.rfc-editor.org/rfc/rfc9457",
    kind: "standard",
    verifiedAt: "2026-08-16",
    quotes: [
      "The canonical model for problem details is a JSON",
    ],
    usedByFiles: [
      "client/src/pages/api/advanced/Summary.tsx",
    ],
  },
  {
    id: "www-rfc-editor-org-rfc-rfc9745",
    title: "www.rfc-editor.org/rfc/rfc9745",
    url: "https://www.rfc-editor.org/rfc/rfc9745",
    kind: "standard",
    verifiedAt: "2026-08-16",
    quotes: [
      "The Deprecation HTTP response header field is used to signal to consumers of a resource (identified by a URI) that the resource will be or has been deprecated.",
      "The following example shows that the resource in context was deprecated on Friday, June 30, 2023 at 23:59:59 UTC:",
    ],
    usedByFiles: [
      "client/src/pages/api/build/Versioning.tsx",
    ],
  },
];
