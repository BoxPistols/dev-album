import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const DIR = resolve(__dirname, "../../../tutorials/multi-cli");
const hasJq = spawnSync("jq", ["--version"]).status === 0;

const finding = (over: object = {}) => ({
  file: "price.js",
  line: 2,
  severity: "medium",
  claim: "0個のときに割り算が壊れる",
  evidence: "return total / count;",
  check: "countに0を渡す",
  ...over,
});

let work: string;
let repo: string;

const git = (...args: string[]) =>
  execFileSync(
    "git",
    ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args],
    { cwd: repo, encoding: "utf8" },
  );

/** 模擬のコマンドを置く。bodyの中では、本物と同じ引数が使える */
function fake(name: string, body: string) {
  const path = join(work, "bin", name);
  writeFileSync(path, `#!/usr/bin/env bash\n${body}\n`);
  chmodSync(path, 0o755);
}

const codexReturns = (findings: object[]) => {
  writeFileSync(join(work, "codex.json"), JSON.stringify({ findings }));
  fake(
    "codex",
    `printf '%s\\n' "$@" > "${work}/codex.args"
[ -s review.diff ] || exit 9
while [ $# -gt 0 ]; do [ "$1" = "-o" ] && cp "${work}/codex.json" "$2"; shift; done`,
  );
};

const agyReturns = (result: object) => {
  writeFileSync(join(work, "agy.json"), JSON.stringify(result));
  fake(
    "agy",
    `printf '%s\\n' "$@" > "${work}/agy.args"
[ -s review.diff ] || exit 9
echo "// 書き換え" >> price.js
cat "${work}/agy.json"`,
  );
};

const run = (...args: string[]) =>
  spawnSync("bash", [join(DIR, "review.sh"), ...args], {
    cwd: repo,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${join(work, "bin")}${delimiter}${process.env.PATH}`,
    },
  });

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "multi-cli-"));
  repo = join(work, "repo");
  mkdirSync(repo);
  mkdirSync(join(work, "bin"));
  git("init", "-q", "-b", "main");
  writeFileSync(join(repo, "price.js"), "// 平均\n");
  git("add", ".");
  git("commit", "-qm", "最初");
  git("switch", "-qc", "feature");
  writeFileSync(
    join(repo, "price.js"),
    "function average(total, count) {\n  return total / count;\n}\n",
  );
  git("commit", "-qam", "平均を足す");
});

afterEach(() => rmSync(work, { recursive: true, force: true }));

describe.skipIf(!hasJq)("tutorials/multi-cli/review.sh", () => {
  it("2つの指摘を1つにまとめ、手元のファイルと作業ツリーを元のままにする", () => {
    codexReturns([finding()]);
    agyReturns({
      status: "SUCCESS",
      structured_output: { findings: [finding({ line: 3, severity: "high" })] },
    });
    const result = run();
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("# 指摘: 1件（読んだCLI: codex、agy）");
    expect(result.stdout).toContain("- codex [medium] 0個のとき");
    expect(result.stdout).toContain("- agy [high] 0個のとき");
    expect(git("status", "--porcelain")).toBe("");
    expect(git("worktree", "list").trim().split("\n")).toHaveLength(1);
    expect(git("branch").trim().split("\n")).toHaveLength(2);
  });

  it("Codexは読み取り専用、agyはサンドボックスと時間の上限つきで呼ぶ", () => {
    codexReturns([]);
    agyReturns({ status: "SUCCESS", structured_output: { findings: [] } });
    expect(run("main").status).toBe(0);
    const args = (name: string) =>
      readFileSync(join(work, `${name}.args`), "utf8");
    expect(args("codex")).toContain("--sandbox\nread-only\n");
    expect(args("agy")).toContain("--sandbox\n--print-timeout\n10m\n");
  });

  it("agyが操作を拒まれていたら、結果と一緒に知らせる", () => {
    codexReturns([]);
    agyReturns({
      status: "SUCCESS",
      denied_actions: [{ tool: "read" }],
      structured_output: { findings: [] },
    });
    const result = run();
    expect(result.status).toBe(0);
    expect(result.stderr).toContain("許可されなかった操作があります");
  });

  it("日本語の名前のファイルも、差分に読める形で書く", () => {
    writeFileSync(join(repo, "注文.js"), "export const a = 1;\n");
    git("add", ".");
    git("commit", "-qm", "注文");
    codexReturns([]);
    agyReturns({ status: "SUCCESS", structured_output: { findings: [] } });
    fake("codex", `cp review.diff "${work}/seen.diff"; exit 1`);
    expect(run().status).toBe(3);
    expect(readFileSync(join(work, "seen.diff"), "utf8")).toContain("注文.js");
  });

  it("引用したコードが無い指摘に印を付ける", () => {
    codexReturns([finding({ evidence: "return total / items;" })]);
    agyReturns({ status: "SUCCESS", structured_output: { findings: [] } });
    expect(run().stdout).toContain("- codex [medium] 【引用なし】");
  });

  it("agyの答えが途中で切れていたら、片方だけの結果として3で終わる", () => {
    codexReturns([finding()]);
    agyReturns({
      status: "SUCCESS",
      finished_reason: "print_timeout",
      structured_output: { findings: [] },
    });
    const result = run();
    expect(result.status).toBe(3);
    expect(result.stderr).toContain("agyは読めませんでした");
    expect(result.stdout).toContain("（読んだCLI: codex）");
  });

  it("両方とも失敗したら、理由を出して2で終わる", () => {
    fake("codex", "echo 'usage limit' >&2; exit 1");
    fake("agy", "echo 'authentication failed' >&2; exit 1");
    const result = run();
    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("usage limit");
    expect(result.stderr).toContain("authentication failed");
  });

  it("コミットしていない変更・無いブランチ・差分なしでは、CLIを呼ばずに止まる", () => {
    fake("codex", `touch "${work}/called"`);
    fake("agy", `touch "${work}/called"`);
    expect(run("no-such-branch").status).toBe(1);
    expect(run("feature").status).toBe(1);
    writeFileSync(join(repo, "memo.txt"), "途中");
    expect(run().status).toBe(1);
    expect(() => readFileSync(join(work, "called"))).toThrow();
  });
});

describe("tutorials/multi-cli/findings.schema.json", () => {
  it("すべての項目を必須にし、知らない項目を許さない", () => {
    const schema = JSON.parse(
      readFileSync(join(DIR, "findings.schema.json"), "utf8"),
    );
    const item = schema.properties.findings.items;
    for (const part of [schema, item]) {
      expect(part.additionalProperties).toBe(false);
      expect(part.required).toEqual(Object.keys(part.properties));
    }
  });
});
