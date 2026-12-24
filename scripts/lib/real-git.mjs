// 手元のgitで、端末の部品（features/git）と同じ手順を動かす。
// GitHubの代わりは手元の空のリポジトリで、sshの代わりのスクリプトがつなぐ。
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  flowClock,
  HANAKO,
} from "../../client/src/features/git/engine/replay.ts";
import { HOME } from "../../client/src/features/git/engine/shell.ts";

const PROGRESS =
  /^(remote: )?(Enumerating objects|Counting objects|Delta compression using|Compressing objects|Writing objects|Receiving objects|Resolving deltas|Unpacking objects|Total \d+ \(delta)/;

/** 端末に出る経過（\rで上書きされる行）と、色や画面の制御を除く */
const tidyLines = (output) =>
  output
    .replace(/\r\n/g, "\n")
    .replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "")
    .split("\n")
    .map((line) => line.split("\r").at(-1))
    .filter((line) => !PROGRESS.test(line))
    .join("\n");

export class RealGit {
  constructor({ servers = [], config = {} } = {}) {
    this.base = realpathSync(mkdtempSync(join(tmpdir(), "git-records-")));
    this.home = this.base + HOME;
    this.cwd = this.home;
    mkdirSync(this.home, { recursive: true });
    this.hub = join(this.base, "hub");
    mkdirSync(this.hub);
    const ssh = join(this.base, "ssh.sh");
    // 最後の引数は「git-upload-pack 'taro/my-site.git'」の形で渡ってくる
    writeFileSync(
      ssh,
      `#!/bin/sh
for last; do :; done
cd ${this.hub}
path=$(printf '%s' "$last" | sed "s/^[^']*'//; s/'$//")
if [ ! -d "$path" ]; then echo 'ERROR: Repository not found.' >&2; exit 1; fi
eval "$last" 2>/dev/null
`,
    );
    chmodSync(ssh, 0o755);
    const settings = {
      "init.defaultBranch": "main",
      "color.ui": "false",
      "advice.waitingForEditor": "false",
      "gc.auto": "0",
    };
    this.env = {
      PATH: process.env.PATH,
      HOME: this.home,
      TERM: "xterm",
      LANG: "C.UTF-8",
      LANGUAGE: "C",
      TZ: "Asia/Tokyo",
      COLUMNS: "80",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_CEILING_DIRECTORIES: this.home,
      GIT_EDITOR: "true",
      GIT_PAGER: "cat",
      GIT_SSH_COMMAND: ssh,
      GIT_CONFIG_COUNT: String(Object.keys(settings).length),
      ...Object.fromEntries(
        Object.entries(settings).flatMap(([key, value], i) => [
          [`GIT_CONFIG_KEY_${i}`, key],
          [`GIT_CONFIG_VALUE_${i}`, value],
        ]),
      ),
    };
    for (const slug of servers) {
      mkdirSync(join(this.hub, dirname(slug)), { recursive: true });
      this.git(["init", "-q", "--bare", join(this.hub, `${slug}.git`)]);
    }
    for (const [key, value] of Object.entries(config))
      this.git(["config", "--global", key, value]);
  }

  git(args, options = {}) {
    const found = spawnSync("git", args, {
      env: this.env,
      encoding: "utf8",
      ...options,
    });
    if (found.status !== 0)
      throw new Error(`git ${args.join(" ")}\n${found.stderr}`);
    return found.stdout;
  }

  /** 1行を、画面のある端末の中で実行する。画面に出る順番と同じ出力になる */
  run(line, now) {
    const date = `${now.seconds} +0900`;
    const place = join(this.base, "cwd");
    const script = join(this.base, "line.sh");
    writeFileSync(
      script,
      `cd '${this.cwd}'\n${line}\ncode=$?\npwd > '${place}'\nexit $code\n`,
    );
    const { stdout, status } = spawnSync(
      "script",
      ["-qec", `bash ${script}`, "/dev/null"],
      {
        env: { ...this.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
        encoding: "utf8",
        input: "",
      },
    );
    this.cwd = readFileSync(place, "utf8").trim();
    return {
      ok: status === 0,
      output: tidyLines(stdout)
        .replaceAll(this.home, HOME)
        .replaceAll(this.base, "")
        .replace(/\n$/, ""),
    };
  }

  step(step, now) {
    if (typeof step === "string") return this.run(step, now);
    if ("write" in step) {
      const file = step.write.startsWith("/")
        ? this.base + step.write
        : join(this.cwd, step.write);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, step.content);
    } else this.editOnGitHub(step, now);
    return { ok: true, output: "" };
  }

  editOnGitHub(
    { github, branch = "main", path, content, message, by = HANAKO },
    now,
  ) {
    const copy = mkdtempSync(join(this.base, "copy-"));
    const bare = join(this.hub, `${github}.git`);
    const date = `${now.seconds} +0900`;
    const env = {
      ...this.env,
      GIT_AUTHOR_NAME: by.name,
      GIT_AUTHOR_EMAIL: by.email,
      GIT_COMMITTER_NAME: by.name,
      GIT_COMMITTER_EMAIL: by.email,
      GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_DATE: date,
    };
    const inside = { cwd: copy, env };
    this.git(["clone", "-q", bare, copy], { env });
    const exists = this.git(["branch", "-r"], inside).includes(
      `origin/${branch}`,
    );
    this.git(
      ["checkout", "-q", ...(exists ? [branch] : ["-B", branch])],
      inside,
    );
    const file = join(copy, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    this.git(["add", "-A"], inside);
    this.git(["commit", "-q", "-m", message], inside);
    this.git(["push", "-q", "origin", branch], inside);
    rmSync(copy, { recursive: true });
  }

  files() {
    const listed = spawnSync(
      "find",
      [".", "-type", "f", "-not", "-path", "*/.git/*"],
      {
        cwd: this.home,
        encoding: "utf8",
      },
    ).stdout;
    return Object.fromEntries(
      listed
        .split("\n")
        .filter((path) => path && path !== "./.gitconfig")
        .map((path) => [
          HOME + path.slice(1),
          readFileSync(join(this.home, path), "utf8"),
        ]),
    );
  }

  close() {
    if (existsSync(this.base))
      rmSync(this.base, { recursive: true, force: true });
  }
}

/** 手順を最初から動かし、手順ごとの出力を返す */
export function replayReal(flow) {
  const real = new RealGit(flow);
  try {
    return flow.steps.map((step, i) => real.step(step, flowClock(i)));
  } finally {
    real.close();
  }
}

export const gitVersion = () =>
  spawnSync("git", ["--version"], { encoding: "utf8" })
    .stdout?.trim()
    .split(" ")[2];
