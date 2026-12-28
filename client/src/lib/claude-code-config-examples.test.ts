import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../pages/claude-code");

interface Example {
  where: string;
  body: string;
}

// ページに書いたテンプレートリテラルを、画面に出る文字列へ戻す
const readLiterals = (): Example[] =>
  readdirSync(ROOT, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .flatMap((file) => {
      const source = readFileSync(join(ROOT, file), "utf8");
      return [...source.matchAll(/`(?:[^`\\]|\\[\s\S])*`/g)]
        .filter(([raw]) => !/(^|[^\\])\$\{/.test(raw))
        .map((match) => ({
          where: `${file}:${source.slice(0, match.index).split("\n").length}`,
          body: new Function(`return ${match[0]}`)() as string,
        }));
    });

const withoutComments = (body: string) =>
  body
    .split("\n")
    .filter((line) => !/^\s*(#|\/\/|\$ )/.test(line))
    .join("\n")
    .trim();

// 1つの枠に2つのファイルを並べた例は、先頭のファイルだけを見る
const firstObject = (body: string) => body.replace(/\n\}\s*\n\{[\s\S]*$/, "\n}");

// 省略記号や空欄を含む物は、説明用の抜粋なので対象にしない
const settings = readLiterals()
  .map(({ where, body }) => ({ where, body: withoutComments(body) }))
  .filter(({ body }) => /^\{\s*"(hooks|permissions|enabledPlugins)"/.test(body))
  .filter(({ body }) => !body.includes("[...]") && !body.includes('"___"'));

interface HookEntry {
  matcher?: string;
  hooks: { type: string; command?: string }[];
}

const blockingCommands = (tool: string) =>
  settings
    .filter(({ body }) => body.includes('"PreToolUse"'))
    .flatMap(({ where, body }) => {
      const parsed = JSON.parse(firstObject(body)) as { hooks: Record<string, HookEntry[]> };
      return (parsed.hooks.PreToolUse ?? [])
        .filter((entry) => entry.matcher?.split("|").includes(tool))
        .flatMap((entry) => entry.hooks)
        .filter((hook) => hook.command?.includes("exit 2") && hook.command.includes("jq"))
        .map((hook) => ({ where, command: hook.command ?? "" }));
    });

const run = (command: string, toolInput: Record<string, string>) =>
  spawnSync("sh", ["-c", command], {
    input: JSON.stringify({ tool_input: toolInput }),
    encoding: "utf8",
  }).status;

const hasJq = spawnSync("jq", ["--version"]).status === 0;

describe("Claude Codeの設定例", () => {
  it("貼り付けてそのまま読めるJSONになっている", () => {
    expect(settings.length).toBeGreaterThan(10);
    const broken = settings.flatMap(({ where, body }) => {
      try {
        JSON.parse(firstObject(body));
        return [];
      } catch (error) {
        return [`${where} ${(error as Error).message}`];
      }
    });
    expect(broken).toEqual([]);
  });

  it("ファイルの保護と整形は、EditとWriteの両方を対象にする", () => {
    const writeOnly = readLiterals().filter(({ body }) => /"matcher": "Write"/.test(body));
    expect(writeOnly.map(({ where }) => where)).toEqual([]);
  });

  it.skipIf(!hasJq)("保護の例は、守るファイルだけを止める", () => {
    const commands = blockingCommands("Edit");
    expect(commands.length).toBeGreaterThanOrEqual(3);
    for (const { where, command } of commands) {
      expect(run(command, { file_path: "/app/.env" }), where).toBe(2);
      expect(run(command, { file_path: "/app/.env.local" }), where).toBe(2);
      expect(run(command, { file_path: "/app/src/environment.ts" }), where).toBe(0);
      if (!command.includes("*.lock")) continue;
      for (const name of ["yarn.lock", "package-lock.json", "pnpm-lock.yaml", "migrations/001.sql"]) {
        expect(run(command, { file_path: `/app/${name}` }), `${where} ${name}`).toBe(2);
      }
    }
  });

  it.skipIf(!hasJq)("危険なコマンドの例は、普段のコマンドを止めない", () => {
    const commands = blockingCommands("Bash");
    expect(commands.length).toBeGreaterThanOrEqual(1);
    for (const { where, command } of commands) {
      for (const danger of ["rm -rf dist", "rm -fr dist", 'psql -c "DROP TABLE users"']) {
        expect(run(command, { command: danger }), `${where} ${danger}`).toBe(2);
      }
      for (const safe of ["npm run format", "git log --format=%h", 'git commit -m "remove information"']) {
        expect(run(command, { command: safe }), `${where} ${safe}`).toBe(0);
      }
    }
  });
});
