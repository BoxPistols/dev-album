// 端末の入口。1行を読んで、gitかシェルのコマンドを動かす。
import {
  absolute,
  contextOf,
  done,
  failed,
  limited,
  notARepo,
  type Command,
  type Ctx,
} from "./commands/base";
import { diff, log, reflog, show } from "./commands/inspect";
import { branch, checkout, merge, switchBranch } from "./commands/move";
import { add, commit, rm, status } from "./commands/record";
import { clone, fetch, pull, push, remote } from "./commands/remote";
import { config, init } from "./commands/setup";
import { reset, restore, revert, stash } from "./commands/undo";
import { GIT_COMMANDS, likelyCommand, similarCommands } from "./suggest";
import type { Result, Stamp, World } from "./types";
import { readLine, type Step, type Word } from "./words";

/** 端末の持ち主のホームフォルダ */
export const HOME = "/Users/taro";

const IN_REPO: Readonly<Record<string, Command>> = {
  add,
  branch,
  checkout,
  commit,
  diff,
  fetch,
  log,
  merge,
  pull,
  push,
  reflog,
  remote,
  reset,
  restore,
  revert,
  rm,
  show,
  stage: add,
  stash,
  status,
  switch: switchBranch,
};

export const GIT_SUPPORTED: readonly string[] = [
  ...Object.keys(IN_REPO).filter((name) => name !== "stage"),
  "clone",
  "config",
  "init",
].sort();

export const SHELL_SUPPORTED = [
  "ls",
  "cat",
  "echo",
  "touch",
  "mkdir",
  "rm",
  "cd",
  "pwd",
  "clear",
  "help",
] as const;

const isDir = (world: World, path: string) =>
  path === HOME ||
  HOME.startsWith(`${path}/`) ||
  path === "/" ||
  world.dirs.includes(path) ||
  world.repos[path] !== undefined ||
  Object.keys(world.files).some((file) => file.startsWith(`${path}/`));

const parentOf = (path: string) => path.slice(0, path.lastIndexOf("/")) || "/";

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** フォルダの直下にある名前。フォルダには最後に/を付ける */
export function entriesOf(world: World, dir: string): string[] {
  const prefix = dir === "/" ? "/" : `${dir}/`;
  const names = new Set<string>();
  const add = (path: string, folder: boolean) => {
    if (!path.startsWith(prefix)) return;
    const [first, ...rest] = path.slice(prefix.length).split("/");
    if (first) names.add(rest.length || folder ? `${first}/` : first);
  };
  Object.keys(world.files).forEach((path) => add(path, false));
  world.dirs.forEach((path) => add(path, true));
  Object.keys(world.repos).forEach((path) => add(path, true));
  if (world.repos[dir]) names.add(".git/");
  return [...names].sort((a, b) => (a < b ? -1 : 1));
}

function expand(world: World, word: Word): string[] {
  const text = word.text.replace(/^~(?=$|\/)/, HOME);
  if (!word.glob) return [text];
  const pattern = new RegExp(
    `^${text.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*")}$`,
  );
  const hits = entriesOf(world, world.cwd)
    .map((name) => name.replace(/\/$/, ""))
    .filter((name) => !name.startsWith(".") && pattern.test(name));
  return hits.length ? hits : [text];
}

const missingFile = (world: World, command: string, path: string) =>
  failed(
    world,
    `${command}: ${path}: No such file or directory`,
    `「${path}」が見つかりません。lsで、いまのフォルダにあるファイルを確かめます。`,
  );

type ShellCommand = (world: World, args: string[]) => Result;

const ls: ShellCommand = (world, args) => {
  const all = args.some((arg) => /^-\w*a/.test(arg));
  const [path] = args.filter((arg) => !arg.startsWith("-"));
  const target = path ? absolute(world.cwd, path) : world.cwd;
  if (world.files[target] !== undefined) return done(world, path);
  if (!isDir(world, target)) return missingFile(world, "ls", path);
  const names = entriesOf(world, target)
    .map((name) => name.replace(/\/$/, ""))
    .filter((name) => all || !name.startsWith("."));
  const shown = all ? [".", "..", ...names] : names;
  return done(
    world,
    shown.join("  "),
    names.length
      ? all && world.repos[target]
        ? "いまのフォルダの中身です。.gitの中に、Gitの記録が入っています。"
        : "いまのフォルダの中身です。"
      : "このフォルダは空です。",
  );
};

const cat: ShellCommand = (world, args) => {
  if (args.length === 0)
    return limited(
      world,
      "見たいファイルの名前を後ろに書きます。「cat README.md」の形です。",
    );
  const parts: string[] = [];
  for (const path of args) {
    const target = absolute(world.cwd, path);
    const content = world.files[target];
    if (content === undefined)
      return isDir(world, target)
        ? failed(
            world,
            `cat: ${path}: Is a directory`,
            "フォルダの中を見るのは、lsです。",
          )
        : missingFile(world, "cat", path);
    parts.push(content);
  }
  return done(
    world,
    parts.join("").replace(/\n$/, ""),
    `${args.join("、")}の中身です。`,
  );
};

const touch: ShellCommand = (world, args) => {
  const files = { ...world.files };
  for (const path of args) {
    const target = absolute(world.cwd, path);
    if (!isDir(world, parentOf(target)))
      return missingFile(world, "touch", path);
    files[target] ??= "";
  }
  return done(
    { ...world, files },
    "",
    `空のファイル ${args.join("、")} を作りました。`,
  );
};

const mkdir: ShellCommand = (world, args) => {
  const deep = args.includes("-p");
  const paths = args.filter((arg) => !arg.startsWith("-"));
  const dirs = new Set(world.dirs);
  for (const path of paths) {
    const target = absolute(world.cwd, path);
    if (isDir(world, target) && !deep)
      return failed(
        world,
        `mkdir: ${path}: File exists`,
        "同じ名前のフォルダがもうあります。",
      );
    if (!isDir(world, parentOf(target)) && !deep)
      return missingFile(world, "mkdir", path);
    for (let dir = target; dir.startsWith(`${HOME}/`); dir = parentOf(dir))
      dirs.add(dir);
  }
  return done(
    { ...world, dirs: [...dirs] },
    "",
    `フォルダ ${paths.join("、")} を作りました。Gitは空のフォルダを記録しないので、git statusには中にファイルを置くと出ます。`,
  );
};

const remove: ShellCommand = (world, args) => {
  const recursive = args.some((arg) => /^-\w*[rR]/.test(arg));
  const force = args.some((arg) => /^-\w*f/.test(arg));
  const paths = args.filter((arg) => !arg.startsWith("-"));
  const files = { ...world.files };
  let { dirs, repos } = world;
  for (const path of paths) {
    const target = absolute(world.cwd, path);
    if (nameOf(target) === ".git" && world.repos[parentOf(target)]) {
      if (!recursive)
        return failed(
          world,
          `rm: ${path}: is a directory`,
          "フォルダごと消すときは、-rを付けます。",
        );
      return limited(
        world,
        ".gitを消すと、これまでの記録がすべて消えます。この端末では、消さずに止めています。",
      );
    }
    if (files[target] !== undefined) {
      delete files[target];
      continue;
    }
    if (!isDir(world, target)) {
      if (force) continue;
      return missingFile(world, "rm", path);
    }
    if (!recursive)
      return failed(
        world,
        `rm: ${path}: is a directory`,
        "フォルダごと消すときは、-rを付けます。",
      );
    if (world.cwd === target || world.cwd.startsWith(`${target}/`))
      return limited(world, "いまいるフォルダは、この端末では消せません。");
    const inside = (name: string) =>
      name === target || name.startsWith(`${target}/`);
    for (const name of Object.keys(files)) if (inside(name)) delete files[name];
    dirs = dirs.filter((name) => !inside(name));
    repos = Object.fromEntries(
      Object.entries(repos).filter(([name]) => !inside(name)),
    );
  }
  return done(
    { ...world, files, dirs, repos },
    "",
    `${paths.join("、")}を消しました。${
      repos === world.repos ||
      Object.keys(repos).length === Object.keys(world.repos).length
        ? ""
        : "中にあったGitの記録も消えています。元に戻すときは、「最初の状態に戻す」を押します。"
    }`,
  );
};

const cd: ShellCommand = (world, [path = HOME]) => {
  const target = absolute(world.cwd, path);
  if (world.files[target] !== undefined)
    return failed(
      world,
      `cd: not a directory: ${path}`,
      "フォルダではなく、ファイルの名前です。中身を見るのは、catです。",
    );
  if (!isDir(world, target))
    return failed(
      world,
      `cd: no such file or directory: ${path}`,
      `「${path}」というフォルダはありません。lsで名前を確かめます。`,
    );
  return done(
    { ...world, cwd: target },
    "",
    world.repos[target]
      ? "リポジトリのフォルダに入りました。ここでgitのコマンドが使えます。"
      : "いるフォルダを変えました。",
  );
};

const help: ShellCommand = (world) =>
  limited(
    world,
    `使えるコマンド: ${SHELL_SUPPORTED.join("、")}。gitの後ろには ${GIT_SUPPORTED.join("、")} が使えます。`,
  );

const SHELL: Readonly<Record<string, ShellCommand>> = {
  ls,
  cat,
  touch,
  mkdir,
  rm: remove,
  cd,
  pwd: (world) => done(world, world.cwd, "いまいるフォルダの場所です。"),
  clear: (world) => done(world),
  help,
};

const NO_ARGUMENT: Readonly<Record<string, string>> = {
  touch: "作るファイルの名前を後ろに書きます。",
  mkdir: "作るフォルダの名前を後ろに書きます。",
  rm: "消すファイルの名前を後ろに書きます。",
};

/** HEAD@{3}のような書き方で、記録の数を超えているとき */
function beyondReflog({ world, repo }: Ctx, args: string[]): Result | null {
  const count = repo.reflog.length;
  const over = args.some((arg) => {
    const step = /^(?:--source=)?(?:HEAD|@)@\{(\d+)\}[~^\d]*$/.exec(arg);
    return step !== null && Number(step[1]) >= count;
  });
  return over && count > 0
    ? failed(
        world,
        `fatal: log for 'HEAD' only has ${count} entries`,
        "そこまでさかのぼる記録はありません。git reflogで、いくつあるかを確かめます。",
      )
    : null;
}

/** リポジトリの外で打ったとき。git diffだけは、2つのファイルを比べる使い方を案内する */
function outside(world: World, name: string): Result {
  const result = notARepo(world);
  return name === "diff"
    ? {
        ...result,
        output: [
          "warning: Not a git repository. Use --no-index to compare two paths outside a working tree",
          "usage: git diff --no-index [<options>] <path> <path>",
        ].join("\n"),
      }
    : result;
}

function git(world: World, args: string[], now: Stamp): Result {
  const [name, ...rest] = args;
  if (name === undefined || name === "help" || name === "--help")
    return help(world, []);
  if (name === "--version" || name === "-v" || name === "version")
    return done(world, "git version 2.43.0", "入っているGitのバージョンです。");
  if (rest.includes("--help") || rest.includes("-h"))
    return limited(
      world,
      `本物のgitでは、「git ${name} --help」で説明書が開きます。この端末では省いています。`,
    );
  if (name === "init") return init(world, rest);
  if (name === "clone") return clone(world, rest);
  if (name === "config") return config(world, rest);
  const command = IN_REPO[name];
  if (command) {
    const ctx = contextOf(world, now);
    if (!ctx) return outside(world, name);
    return beyondReflog(ctx, rest) ?? command(ctx, rest);
  }
  if (name.startsWith("-"))
    return limited(
      world,
      "gitの後ろには、statusやaddのような名前を先に書きます。",
    );
  if (GIT_COMMANDS.includes(name))
    return limited(
      world,
      `git ${name}は本物のGitにあるコマンドですが、この端末では使えません。使えるのは ${GIT_SUPPORTED.join("、")} です。`,
    );
  const similar = similarCommands(name);
  const likely = likelyCommand(name);
  return failed(
    world,
    [
      `git: '${name}' is not a git command. See 'git --help'.`,
      ...(similar.length
        ? [
            "",
            `The most similar command${similar.length === 1 ? " is" : "s are"}`,
            ...similar.map((other) => `\t${other}`),
          ]
        : []),
    ],
    likely
      ? `「${name}」というコマンドはありません。「git ${likely}」の打ち間違いかもしれません。`
      : `「${name}」というコマンドはありません。helpと打つと、使えるコマンドが出ます。`,
  );
}

function redirected(world: World, step: Step, output: string): Result {
  const { path, append } = step.redirect!;
  const target = absolute(world.cwd, path.replace(/^~(?=\/)/, HOME));
  if (!isDir(world, parentOf(target)))
    return failed(
      world,
      `zsh: no such file or directory: ${path}`,
      "その場所のフォルダがありません。mkdirで先に作ります。",
    );
  const old = append ? (world.files[target] ?? "") : "";
  return done(
    { ...world, files: { ...world.files, [target]: `${old}${output}\n` } },
    "",
    append
      ? `${path}の最後に、1行足しました。`
      : `${path}の中身を、この1行にしました。`,
  );
}

/** gitを付け忘れたときに、付けると動くコマンド */
const forgotGit = (name: string) =>
  GIT_SUPPORTED.includes(name) || name === "rebase" || name === "tag";

function unknownCommand(world: World, name: string, line: string): Result {
  const similar = likelyCommand(name);
  const help = /[\u3000]/.test(line)
    ? "全角の空白が入っています。日本語入力を切って、半角の空白で打ちます。"
    : /[Ａ-Ｚａ-ｚ０-９]/.test(name)
      ? "全角の文字で打たれています。日本語入力を切って、半角で打ちます。"
      : name === "$" || name === "%"
        ? "先頭の$や%は、ここから打つという印です。その後ろだけを打ちます。"
        : forgotGit(name)
          ? `先頭にgitが要ります。「git ${line.trim()}」です。`
          : /^g[it]{1,3}$/i.test(name) || /^(got|gut|fit|hit)$/.test(name)
            ? "gitの打ち間違いかもしれません。"
            : /^git[a-z]+$/.test(name) && similar
              ? "gitの後ろに、半角の空白が要ります。"
              : `「${name}」は、この端末に無いコマンドです。helpと打つと、使えるコマンドが出ます。`;
  return failed(world, `zsh: command not found: ${name}`, help);
}

/**
 * constructorのような、JavaScriptのどのオブジェクトにも最初からある名前。
 * 名前から中身を引く一覧で取り違えるので、ファイルやブランチの名前としては受け取らない
 */
const isReserved = (text: string) =>
  text.split(/[/:~^.]+/).some((part) => part in Object.prototype);

/** 名前として使う言葉のうち、受け取れないもの。メッセージと、echoで書く文は除く */
function reservedIn({ words, redirect }: Step): string | undefined {
  const [command, verb] = words.map(({ text }) => text);
  const hasMessage = verb === "commit" || verb === "merge";
  const names = words
    .map(({ text }) => text)
    .filter(
      (_, i, all) => !(hasMessage && /^(-\w*m|--message)$/.test(all[i - 1])),
    );
  return [
    ...(command === "echo" ? [] : names),
    ...(redirect ? [redirect.path] : []),
  ].find(isReserved);
}

function runStep(world: World, step: Step, line: string, now: Stamp): Result {
  const reserved = reservedIn(step);
  if (reserved !== undefined)
    return limited(
      world,
      `この端末では、「${reserved}」という名前は使えません。ほかの名前にします。`,
    );
  const [name, ...args] = step.words.flatMap((word) => expand(world, word));
  if (name === "echo") {
    const text = (args[0] === "-e" ? args.slice(1) : args).join(" ");
    return step.redirect
      ? redirected(world, step, text)
      : done(
          world,
          text,
          "ファイルに書くなら、後ろに > ファイル名 を付けます。",
        );
  }
  if (step.redirect && name !== "cat")
    return limited(world, "この端末で > が使えるのは、echoだけです。");
  if (name === "git") return git(world, args, now);
  const command = SHELL[name];
  if (!command) return unknownCommand(world, name, line);
  if (step.redirect)
    return limited(world, "この端末で > が使えるのは、echoだけです。");
  const operands = args.filter((arg) => !arg.startsWith("-"));
  if (operands.length === 0 && NO_ARGUMENT[name])
    return limited(world, NO_ARGUMENT[name]);
  return command(world, args);
}

/** 1行を実行する。nowは、コミットに残す日時 */
export function run(world: World, line: string, now: Stamp): Result {
  const parsed = readLine(line);
  if ("problem" in parsed)
    return parsed.problem === "quote"
      ? limited(
          world,
          "引用符が閉じていません。最初と最後を、同じ引用符で囲みます。",
        )
      : limited(
          world,
          parsed.near === "|" || parsed.near === "||" || parsed.near === "&"
            ? `この端末では、${parsed.near} は使えません。1つずつ実行します。`
            : `「${parsed.near}」の前後に、コマンドかファイルの名前が要ります。`,
        );
  let result: Result = done(world);
  const outputs: string[] = [];
  for (const step of parsed.steps) {
    if (step.onlyIfOk && !result.ok) break;
    result = runStep(result.world, step, line, now);
    if (result.output) outputs.push(result.output);
  }
  return { ...result, output: outputs.join("\n") };
}
