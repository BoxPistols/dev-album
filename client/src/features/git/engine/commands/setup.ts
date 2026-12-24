// 始めるときのコマンド: init / config
import { EMPTY_REPO, findRoot } from "../repo";
import type { Result, World } from "../types";
import {
  absolute,
  done,
  failed,
  limited,
  parse,
  unsupportedOption,
} from "./base";

export function init(world: World, args: string[]): Result {
  const INIT = { "-b": "branch=", "--initial-branch": "branch=" };
  const { values, rest, unknown } = parse(args, INIT);
  if (unknown) return unsupportedOption(world, "init", INIT, unknown);
  const root = rest[0] ? absolute(world.cwd, rest[0]) : world.cwd;
  if (world.repos[root])
    return done(
      world,
      `Reinitialized existing Git repository in ${root}/.git/`,
      "ここはもうリポジトリになっています。履歴は消えていません。",
    );
  const branch = values.branch ?? world.config["init.defaultBranch"] ?? "main";
  return done(
    {
      ...world,
      dirs: world.dirs.includes(root) ? world.dirs : [...world.dirs, root],
      repos: { ...world.repos, [root]: { ...EMPTY_REPO, branch } },
    },
    `Initialized empty Git repository in ${root}/.git/`,
    `このフォルダの記録を始めました。最初のブランチは${branch}です（自分のPCでは、設定によってmasterになります）。`,
  );
}

const CONFIG = {
  "--global": "global",
  "--local": "local",
  "-l": "list",
  "--list": "list",
  "--get": "get",
  "--unset": "unset",
};

const LOCAL_DEFAULTS = [
  "core.repositoryformatversion=0",
  "core.filemode=true",
  "core.bare=false",
  "core.logallrefupdates=true",
];

/** 設定の名前。セクションと項目の名前は、大文字と小文字を区別しない */
const normalize = (key: string) => {
  const parts = key.split(".");
  parts[0] = parts[0].toLowerCase();
  const last = parts.length - 1;
  parts[last] = parts[last].toLowerCase();
  return parts.join(".");
};

const find = (config: Readonly<Record<string, string>>, key: string) =>
  Object.keys(config).find((name) => normalize(name) === normalize(key));

const JAPANESE: Record<string, string> = {
  "user.name": "名前",
  "user.email": "メールアドレス",
};

export function config(world: World, args: string[]): Result {
  const { flags, rest, unknown } = parse(args, CONFIG);
  if (unknown) return unsupportedOption(world, "config", CONFIG, unknown);
  const root = findRoot(world);
  const repo = root === undefined ? undefined : world.repos[root];
  const global = flags.has("global");
  if (flags.has("local") && !repo)
    return failed(
      world,
      "fatal: --local can only be used inside a git repository",
      "リポジトリの外では、--globalを使います。",
    );
  if (flags.has("list")) {
    const entries = (record: Readonly<Record<string, string>>) =>
      Object.entries(record).map(
        ([key, value]) => `${normalize(key)}=${value}`,
      );
    const local = repo
      ? [
          ...LOCAL_DEFAULTS,
          ...Object.entries(repo.remotes).flatMap(([name, url]) => [
            `remote.${name}.url=${url}`,
            `remote.${name}.fetch=+refs/heads/*:refs/remotes/${name}/*`,
          ]),
          ...Object.entries(repo.upstream).flatMap(([name, up]) => [
            `branch.${name}.remote=${up.remote}`,
            `branch.${name}.merge=refs/heads/${up.branch}`,
          ]),
          ...entries(repo.config),
        ]
      : [];
    return done(
      world,
      [
        ...(flags.has("local") ? [] : entries(world.config)),
        ...(global ? [] : local),
      ],
      "いまの設定の一覧です。",
    );
  }
  const [key, value, ...extra] = rest;
  if (key === undefined)
    return limited(
      world,
      '設定の名前を後ろに書きます。「git config --global user.name "Taro"」で設定し、「git config user.name」で確かめます。',
    );
  if (!key.includes("."))
    return failed(
      world,
      `error: key does not contain a section: ${key}`,
      "設定の名前は、user.nameのように「.」でつないで書きます。",
    );
  const name = find(world.config, key) ?? key;
  if (flags.has("unset")) {
    const from = global || !repo ? world.config : repo.config;
    if (find(from, key) === undefined)
      return failed(
        world,
        "",
        `${key}は設定されていないので、消すものがありません。${!global && find(world.config, key) ? "PC全体の設定を消すなら、--globalを付けます。" : ""}`,
      );
    const drop = (record: Readonly<Record<string, string>>) =>
      Object.fromEntries(
        Object.entries(record).filter(
          ([other]) => normalize(other) !== normalize(key),
        ),
      );
    return done(
      global || !repo
        ? { ...world, config: drop(world.config) }
        : {
            ...world,
            repos: {
              ...world.repos,
              [root!]: { ...repo, config: drop(repo.config) },
            },
          },
      "",
      `${key}の設定を消しました。`,
    );
  }
  if (value === undefined) {
    const local =
      repo && !global ? repo.config[find(repo.config, key) ?? key] : undefined;
    const found =
      local ?? (flags.has("local") ? undefined : world.config[name]);
    return found === undefined
      ? failed(
          world,
          "",
          `${key}は、まだ設定されていません。設定が無いときは、何も表示されません。`,
        )
      : done(world, found, `${key}に入っている値です。`);
  }
  if (!global && !repo)
    return failed(
      world,
      "fatal: not in a git directory",
      "リポジトリの外です。PC全体の設定にするなら、--globalを付けます。",
    );
  const note =
    extra.length > 0
      ? `${key}に入ったのは「${value}」だけです。空白を含む値は、引用符で囲みます。`
      : `${JAPANESE[key] ?? key}を設定しました。成功したときは何も表示されません。「git config ${key}」で確かめられます。`;
  return done(
    global
      ? { ...world, config: { ...world.config, [name]: value } }
      : {
          ...world,
          repos: {
            ...world.repos,
            [root!]: { ...repo!, config: { ...repo!.config, [key]: value } },
          },
        },
    "",
    note,
  );
}
