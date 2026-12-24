import { findRoot, headHash, statusOf, withWorkTree, workTree } from "../repo";
import type { Note, Person, Repo, Result, Stamp, Tree, World } from "../types";

/** リポジトリの中で動くコマンドに渡すもの */
export interface Ctx {
  world: World;
  root: string;
  repo: Repo;
  now: Stamp;
}

export type Command = (ctx: Ctx, args: string[]) => Result;

const text = (output: string | readonly string[]) =>
  typeof output === "string" ? output : output.join("\n");

export const done = (
  world: World,
  output: string | readonly string[] = "",
  note?: string,
): Result => ({
  world,
  output: text(output),
  ok: true,
  ...(note ? { note: { kind: "done", text: note } } : {}),
});

/** 本物と同じ形のエラーと、日本語の助け */
export const failed = (
  world: World,
  output: string | readonly string[],
  help: string,
): Result => ({
  world,
  output: text(output),
  ok: false,
  note: { kind: "help", text: help },
});

/** 本物のgitにはあるが、この端末が扱っていないこと */
export const limited = (world: World, note: string): Result => ({
  world,
  output: "",
  ok: false,
  note: { kind: "limit", text: note },
});

export const NOT_A_REPO =
  "fatal: not a git repository (or any of the parent directories): .git";

export const notARepo = (world: World): Result => {
  const [root] = Object.keys(world.repos);
  return failed(
    world,
    NOT_A_REPO,
    root
      ? `ここはGitのリポジトリの外です。「cd ${root.split("/").pop()}」で、リポジトリのフォルダに入ります。`
      : "ここはまだGitのリポジトリではありません。git initで始めるか、git cloneで写してきます。",
  );
};

export function contextOf(world: World, now: Stamp): Ctx | null {
  const root = findRoot(world);
  return root === undefined
    ? null
    : { world, root, repo: world.repos[root], now };
}

/** リポジトリの状態と、要るなら作業ツリーを置き換えた世界 */
export function save(ctx: Ctx, repo: Partial<Repo>, tree?: Tree): World {
  const world = tree ? withWorkTree(ctx.world, ctx.root, tree) : ctx.world;
  return {
    ...world,
    repos: { ...world.repos, [ctx.root]: { ...ctx.repo, ...repo } },
  };
}

export const workOf = (ctx: Ctx) => workTree(ctx.world, ctx.root);
export const statusIn = (ctx: Ctx) => statusOf(ctx.repo, workOf(ctx));

/** いま、その名前のファイルかフォルダがある */
export const isKnownFile = (ctx: Ctx, name: string): boolean =>
  Object.keys(workOf(ctx)).some(under(repoPath(ctx, name)));

/** いまいるブランチの先を動かす */
export function moveHead(
  repo: Repo,
  hash: string,
  reflog: string,
): Partial<Repo> {
  return {
    ...(repo.detached
      ? { detached: hash }
      : { branches: { ...repo.branches, [repo.branch]: hash } }),
    // ブランチを離れているときは、場所が変わらなければ記録も増えない
    reflog:
      repo.detached === hash
        ? repo.reflog
        : [{ hash, text: reflog }, ...repo.reflog],
  };
}

export function identityOf({ world, repo }: Ctx): Person | null {
  const get = (key: string) => repo.config[key] ?? world.config[key];
  const name = get("user.name");
  const email = get("user.email");
  return name && email ? { name, email } : null;
}

export function whoAreYou(ctx: Ctx): Result {
  const get = (key: string) => ctx.repo.config[key] ?? ctx.world.config[key];
  const email = get("user.email");
  return failed(
    ctx.world,
    [
      "Author identity unknown",
      "",
      "*** Please tell me who you are.",
      "",
      "Run",
      "",
      '  git config --global user.email "you@example.com"',
      '  git config --global user.name "Your Name"',
      "",
      "to set your account's default identity.",
      "Omit --global to set the identity only in this repository.",
      "",
      email
        ? `fatal: empty ident name (for <${email}>) not allowed`
        : "fatal: unable to auto-detect email address (got 'taro@my-pc.(none)')",
    ],
    email
      ? "名前がまだ設定されていません。「git config --global user.name」の行を、自分の名前に変えて実行します。PCのアカウントの名前が、代わりに使われることもあります。"
      : get("user.name")
        ? "メールアドレスがまだ設定されていません。「git config --global user.email」の行を、自分のものに変えて実行します。"
        : "コミットには「誰が」を残すので、名前とメールアドレスの設定が要ります。上の2行を、自分の名前に変えて実行します。",
  );
}

/** 「..」や「./」を解いた、絶対パス */
export function absolute(cwd: string, path: string): string {
  const parts = (path.startsWith("/") ? path : `${cwd}/${path}`).split("/");
  const solid: string[] = [];
  for (const part of parts) {
    if (part === "..") solid.pop();
    else if (part && part !== ".") solid.push(part);
  }
  return `/${solid.join("/")}`;
}

/** 打たれたパスを、リポジトリの根からのパスにする。根そのものは空の文字列 */
export function repoPath(ctx: Ctx, path: string): string {
  return absolute(ctx.world.cwd, path).slice(ctx.root.length + 1);
}

/** リポジトリの根からのパスを、いまいるフォルダから見たパスにする */
export function shownPath(ctx: Ctx, path: string): string {
  const inside = ctx.world.cwd.slice(ctx.root.length + 1);
  if (!inside) return path;
  const here = inside.split("/");
  const there = path.split("/");
  while (here.length && here[0] === there[0]) {
    here.shift();
    there.shift();
  }
  return `${"../".repeat(here.length)}${there.join("/")}` || "./";
}

/** ファイルかフォルダを指すパスに、合うかどうか */
export const under = (target: string) => (path: string) =>
  target === "" || path === target || path.startsWith(`${target}/`);

export interface Parsed {
  flags: Set<string>;
  values: Record<string, string>;
  rest: string[];
  /** --より後ろ。--が無ければundefined */
  paths?: string[];
  /** 扱っていないオプション */
  unknown?: string;
  /** 値が要るのに、後ろに何も無いオプション */
  missing?: string;
}

/**
 * オプションを読む。specは、書き方から名前への対応。
 * 名前の最後が=のものは、値を取る
 */
export function parse(
  args: readonly string[],
  spec: Readonly<Record<string, string>>,
): Parsed {
  const parsed: Parsed = { flags: new Set(), values: {}, rest: [] };
  const queue = [...args];
  const take = (option: string, attached?: string) => {
    const name = spec[option];
    if (name === undefined) {
      parsed.unknown ??= option;
      return;
    }
    if (!name.endsWith("=")) {
      parsed.flags.add(name);
      return;
    }
    const value = attached ?? queue.shift();
    if (value === undefined) parsed.missing ??= option;
    else parsed.values[name.slice(0, -1)] = value;
  };
  while (queue.length > 0) {
    const arg = queue.shift()!;
    if (arg === "--") {
      parsed.paths = queue.splice(0);
    } else if (arg.startsWith("--")) {
      const at = arg.indexOf("=");
      if (at < 0) take(arg);
      else take(arg.slice(0, at), arg.slice(at + 1));
    } else if (/^-[A-Za-z]/.test(arg)) {
      // -amは、-aと-mをつなげた書き方
      for (let i = 1; i < arg.length; i++) {
        const option = `-${arg[i]}`;
        const attached = arg.slice(i + 1);
        if (spec[option]?.endsWith("=") && attached) {
          take(option, attached);
          break;
        }
        take(option);
      }
    } else parsed.rest.push(arg);
  }
  return parsed;
}

/** 扱っていないオプションが付いていたときの答え */
export function unsupportedOption(
  world: World,
  command: string,
  spec: Readonly<Record<string, string>>,
  option: string,
): Result {
  const known = Object.keys(spec);
  return limited(
    world,
    `この端末では、git ${command}の${option}は使えません。${known.length ? `使えるオプション: ${known.join("、")}。` : ""}`,
  );
}

export const badRevision = (world: World, name: string): Result =>
  failed(
    world,
    [
      `fatal: ambiguous argument '${name}': unknown revision or path not in the working tree.`,
      "Use '--' to separate paths from revisions, like this:",
      "'git <command> [<revision>...] -- [<file>...]'",
    ],
    `「${name}」というコミットもブランチもファイルも見つかりません。git log --onelineで番号を、git branchでブランチの名前を確かめます。`,
  );

export const mustResolve = (repo: Repo) => Object.keys(repo.conflicts).sort();

export const isUnborn = (repo: Repo) => headHash(repo) === undefined;

export const noteOf = (kind: Note["kind"], message: string): Note => ({
  kind,
  text: message,
});
