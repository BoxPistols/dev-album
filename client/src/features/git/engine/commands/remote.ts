// GitHubとやり取りするコマンド: remote / fetch / pull / push / clone
import { short } from "../objects";
import {
  ancestors,
  EMPTY_REPO,
  headHash,
  isAncestor,
  resolve,
  upstreamOf,
} from "../repo";
import { fromUrl, serverAt, shownUrl, slugOf, withServer } from "../github";
import type { Repo, Result, Server, Upstream, World } from "../types";
import {
  absolute,
  done,
  failed,
  isUnborn,
  limited,
  moveHead,
  mustResolve,
  parse,
  save,
  unsupportedOption,
  workOf,
  type Command,
  type Ctx,
} from "./base";
import { blockedByMerge, carry } from "./carry";
import { into, mergeInto } from "./move";

export const remote: Command = (ctx, args) => {
  const { repo, world } = ctx;
  const [verb, name, url] = args;
  const names = Object.keys(repo.remotes).sort();
  if (verb === undefined || verb === "-v")
    return done(
      world,
      verb
        ? names.flatMap((key) => [
            `${key}\t${repo.remotes[key]} (fetch)`,
            `${key}\t${repo.remotes[key]} (push)`,
          ])
        : names,
      names.length
        ? "登録してある、つなぎ先の一覧です。"
        : "つなぎ先はまだ登録されていません。「git remote add origin URL」で登録します。",
    );
  if (verb === "add") {
    if (!name || !url)
      return failed(
        world,
        "usage: git remote add [<options>] <name> <url>",
        "名前とURLの両方が要ります。「git remote add origin URL」の形で、URLにはGitHubのCodeボタンで出るものを入れます。",
      );
    if (repo.remotes[name])
      return failed(
        world,
        `error: remote ${name} already exists.`,
        `${name}はもう登録されています。「git remote -v」で確かめ、違っていれば「git remote set-url ${name} URL」で直します。`,
      );
    return done(
      save(ctx, { remotes: { ...repo.remotes, [name]: url } }),
      "",
      `つなぎ先を${name}という名前で登録しました。まだ通信はしていません。`,
    );
  }
  if (verb === "set-url" || verb === "remove" || verb === "rm") {
    if (!name || !repo.remotes[name])
      return failed(
        world,
        `error: No such remote${verb === "set-url" ? "" : ":"} '${name ?? ""}'`,
        "「git remote」で、登録してある名前を確かめます。",
      );
    if (verb === "set-url") {
      if (!url)
        return failed(
          world,
          "usage: git remote set-url [--push] <name> <newurl> [<oldurl>]",
          "新しいURLを後ろに書きます。",
        );
      return done(
        save(ctx, { remotes: { ...repo.remotes, [name]: url } }),
        "",
        `${name}のURLを変えました。`,
      );
    }
    const without = <T>(
      record: Readonly<Record<string, T>>,
      keep: (key: string, value: T) => boolean,
    ) =>
      Object.fromEntries(
        Object.entries(record).filter(([key, value]) => keep(key, value)),
      );
    return done(
      save(ctx, {
        remotes: without(repo.remotes, (key) => key !== name),
        tracking: without(repo.tracking, (key) => !key.startsWith(`${name}/`)),
        upstream: without(repo.upstream, (_, up) => up.remote !== name),
        remoteHead: repo.remoteHead?.startsWith(`${name}/`)
          ? null
          : repo.remoteHead,
      }),
      "",
      `${name}の登録を消しました。`,
    );
  }
  return limited(
    world,
    "この端末で使えるのは、git remote、git remote -v、add、set-url、removeです。",
  );
};

const ACCESS = [
  "fatal: Could not read from remote repository.",
  "",
  "Please make sure you have the correct access rights",
  "and the repository exists.",
];

/** つなぎ先が見つからないときの答え */
function unreachable(world: World, remote: string, url?: string): Result {
  if (url === undefined)
    return failed(
      world,
      [`fatal: '${remote}' does not appear to be a git repository`, ...ACCESS],
      `「${remote}」というつなぎ先は登録されていません。「git remote -v」で確かめ、無ければ「git remote add origin URL」で登録します。`,
    );
  if (slugOf(url) === undefined)
    return failed(
      world,
      [`fatal: '${url}' does not appear to be a git repository`, ...ACCESS],
      "URLの形が違います。GitHubのページの「Code」ボタンから写します。",
    );
  return failed(
    world,
    url.startsWith("https://")
      ? [
          "remote: Repository not found.",
          `fatal: repository '${url}' not found`,
        ]
      : ["ERROR: Repository not found.", ...ACCESS],
    [
      "その名前のリポジトリが、この練習用のGitHubにはありません。",
      ...Object.keys(world.servers).map((slug) => `あるのは${slug}です。`),
    ].join(""),
  );
}

interface Fetched {
  repo: Repo;
  lines: string[];
}

/** リモートの位置を取ってくる。手元のブランチとファイルは変えない */
function fetchFrom(
  repo: Repo,
  name: string,
  url: string,
  server: Server,
  only?: string,
): Fetched {
  const targets = Object.keys(server.branches)
    .filter((branch) => only === undefined || branch === only)
    .sort();
  const moved = targets.filter(
    (branch) => repo.tracking[`${name}/${branch}`] !== server.branches[branch],
  );
  const width = Math.max(
    10,
    ...(only ? targets : []).map((branch) => branch.length),
    ...moved.map((branch) => branch.length),
  );
  const lines = [
    ...(only
      ? [` * ${"branch".padEnd(17)} ${only.padEnd(width)} -> FETCH_HEAD`]
      : []),
    ...moved.map((branch) => {
      const old = repo.tracking[`${name}/${branch}`];
      const hash = server.branches[branch];
      const to = `${branch.padEnd(width)} -> ${name}/${branch}`;
      if (!old) return ` * ${"[new branch]".padEnd(17)} ${to}`;
      return isAncestor(server.commits, old, hash)
        ? `   ${`${short(old)}..${short(hash)}`.padEnd(17)} ${to}`
        : ` + ${`${short(old)}...${short(hash)}`.padEnd(17)} ${to}  (forced update)`;
    }),
  ];
  const refs = [
    ...Object.values(repo.branches),
    ...Object.values(repo.tracking),
    ...(repo.detached ? [repo.detached] : []),
  ];
  const strangers =
    refs.length > 0 &&
    moved.some((branch) => !repo.commits[server.branches[branch]]) &&
    ![...ancestors(repo.commits, refs)].some((hash) => server.commits[hash]);
  return {
    repo: {
      ...repo,
      commits: { ...repo.commits, ...server.commits },
      tracking: {
        ...repo.tracking,
        ...Object.fromEntries(
          moved.map((branch) => [`${name}/${branch}`, server.branches[branch]]),
        ),
      },
    },
    lines: lines.length
      ? [
          ...(strangers ? ["warning: no common commits"] : []),
          `From ${fromUrl(url)}`,
          ...lines,
        ]
      : [],
  };
}

/** 名前を書かなかったときの、つなぎ先 */
const defaultRemote = (repo: Repo) =>
  repo.upstream[repo.branch]?.remote ??
  (Object.keys(repo.remotes).length === 1
    ? Object.keys(repo.remotes)[0]
    : "origin");

const noSuchRef = (world: World, lines: string[], name: string) =>
  failed(
    world,
    [...lines, `fatal: couldn't find remote ref ${name}`],
    `GitHubに「${name}」というブランチがありません。名前の打ち間違いか、まだpushされていないかを確かめます。`,
  );

export const fetch: Command = (ctx, args) => {
  const FETCH = { "--all": "all" };
  const { rest, unknown } = parse(args, FETCH);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "fetch", FETCH, unknown);
  const [name = defaultRemote(repo), only] = rest;
  const url = repo.remotes[name];
  if (!url && rest.length === 0)
    return done(
      world,
      "",
      "つなぎ先が登録されていないので、何も取ってきていません。",
    );
  const server = url ? serverAt(world, url) : undefined;
  if (!url || !server) return unreachable(world, name, url);
  if (only && !server.branches[only]) return noSuchRef(world, [], only);
  const fetched = fetchFrom(repo, name, url, server, only);
  return done(
    save(ctx, fetched.repo),
    fetched.lines,
    fetched.lines.length
      ? `GitHubの最新の位置を、${name}/…に控えました。手元のブランチとファイルは変わっていません。取り込むには、git pullかgit mergeです。`
      : "GitHubに新しいものはありませんでした。",
  );
};

const PULL = {
  "--ff-only": "ff-only",
  "--no-rebase": "merge",
  "--no-edit": "no-edit",
  "--no-ff": "no-ff",
  "--rebase": "rebase",
  "-r": "rebase",
};

const DIVERGED = [
  "hint: You have divergent branches and need to specify how to reconcile them.",
  "hint: You can do so by running one of the following commands sometime before",
  "hint: your next pull:",
  "hint: ",
  "hint:   git config pull.rebase false  # merge",
  "hint:   git config pull.rebase true   # rebase",
  "hint:   git config pull.ff only       # fast-forward only",
  "hint: ",
  'hint: You can replace "git config" with "git config --global" to set a default',
  "hint: preference for all repositories. You can also pass --rebase, --no-rebase,",
  "hint: or --ff-only on the command line to override the configured default per",
  "hint: invocation.",
  "fatal: Need to specify how to reconcile divergent branches.",
];

export const pull: Command = (ctx, args) => {
  const { flags, rest, unknown } = parse(args, PULL);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "pull", PULL, unknown);
  const setting = (key: string) => repo.config[key] ?? world.config[key];
  if (
    flags.has("rebase") ||
    (setting("pull.rebase") === "true" && !flags.has("merge"))
  )
    return limited(
      world,
      "この端末では、pullの--rebaseは使えません。マージで取り込む「git pull --no-rebase」を使います。",
    );
  if (mustResolve(repo).length)
    return failed(
      world,
      [
        "error: Pulling is not possible because you have unmerged files.",
        "hint: Fix them up in the work tree, and then use 'git add/rm <file>'",
        "hint: as appropriate to mark resolution and make a commit.",
        "fatal: Exiting because of an unresolved conflict.",
      ],
      "前のマージの競合が残っています。直してgit addするか、git merge --abortでやめます。",
    );
  if (repo.pending?.kind === "merge")
    return failed(
      world,
      [
        "error: You have not concluded your merge (MERGE_HEAD exists).",
        "hint: Please, commit your changes before merging.",
        "fatal: Exiting because of unfinished merge.",
      ],
      "前のマージがまだ終わっていません。git commitで仕上げます。",
    );
  const upstream = repo.detached ? undefined : upstreamOf(repo);
  const [name = defaultRemote(repo), given] = rest;
  const url = repo.remotes[name];
  if (url || rest.length) {
    const server = url ? serverAt(world, url) : undefined;
    if (!url || !server) return unreachable(world, name, url);
  }
  const branch =
    given ?? (upstream?.remote === name ? upstream.branch : undefined);
  const server = url ? serverAt(world, url)! : undefined;
  if (given && !server!.branches[given]) return noSuchRef(world, [], given);
  const fetched = server
    ? fetchFrom(repo, name, url, server, given)
    : { repo, lines: [] };
  const next: Ctx = {
    ...ctx,
    world: save(ctx, fetched.repo),
    repo: fetched.repo,
  };
  if (!branch)
    return failed(
      next.world,
      [
        ...fetched.lines,
        ...(repo.detached
          ? ["You are not currently on a branch."]
          : ["There is no tracking information for the current branch."]),
        "Please specify which branch you want to merge with.",
        "See git-pull(1) for details.",
        "",
        "    git pull <remote> <branch>",
        "",
        ...(repo.detached
          ? []
          : [
              "If you wish to set tracking information for this branch you can do so with:",
              "",
              `    git branch --set-upstream-to=${url ? name : "<remote>"}/<branch> ${repo.branch}`,
              "",
            ]),
      ],
      `どのブランチを取り込むかが決まっていません。「git pull origin ${repo.branch}」のように書くと取り込めます。`,
    );
  const theirs = server!.branches[branch];
  if (!theirs)
    return failed(
      next.world,
      [
        ...fetched.lines,
        `Your configuration specifies to merge with the ref 'refs/heads/${branch}'`,
        "from the remote, but no such ref was fetched.",
      ],
      `GitHubに「${branch}」がありません。まだpushされていないか、消されています。`,
    );
  const mine = headHash(repo);
  if (!mine) {
    const moved = carry(
      fetched.repo,
      workOf(ctx),
      server!.commits[theirs].tree,
    );
    const stopped = blockedByMerge(next, moved);
    if (stopped)
      return {
        ...stopped,
        output: [...fetched.lines, stopped.output].join("\n"),
      };
    return done(
      save(
        next,
        {
          ...moveHead(fetched.repo, theirs, "initial pull"),
          index: moved.index,
        },
        moved.work,
      ),
      fetched.lines,
      "GitHubにあったコミットを、手元に写しました。",
    );
  }
  const { commits } = fetched.repo;
  const diverged =
    !isAncestor(commits, theirs, mine) && !isAncestor(commits, mine, theirs);
  const onlyForward = flags.has("ff-only") || setting("pull.ff") === "only";
  if (
    diverged &&
    !onlyForward &&
    !flags.has("merge") &&
    !flags.has("no-ff") &&
    setting("pull.rebase") === undefined
  )
    return failed(
      next.world,
      [...fetched.lines, ...DIVERGED],
      "手元とGitHubの両方に、別々の新しいコミットがあります。「git pull --no-rebase」と打つと、マージで合わせられます。",
    );
  const result = mergeInto(next, {
    theirs,
    label: theirs,
    message: `Merge branch '${branch}' of ${fromUrl(url)}${into(repo)}`,
    reflog: ["pull", ...args].join(" "),
    noFastForward: flags.has("no-ff"),
    fastForwardOnly: onlyForward && diverged,
  });
  const upToDate = isAncestor(commits, theirs, mine);
  return {
    ...result,
    output: [...fetched.lines, result.output].join("\n"),
    ...(upToDate
      ? {
          note: {
            kind: "done" as const,
            text: "GitHubに新しいコミットはありませんでした。手元は最新です。",
          },
        }
      : result.ok && result.note
        ? {
            note: {
              kind: "done" as const,
              text: diverged
                ? `GitHubのコミットを取ってきて、手元の変更と合わせました。`
                : `GitHubの新しいコミットを取ってきて、手元の${repo.branch}とファイルに反映しました。`,
            },
          }
        : {}),
  };
};

const PUSH = {
  "-u": "upstream",
  "--set-upstream": "upstream",
  "-d": "delete",
  "--delete": "delete",
  "-f": "force",
  "--force": "force",
  "--force-with-lease": "force",
};

const refused = (url: string) =>
  `error: failed to push some refs to '${shownUrl(url)}'`;

interface PushPlan {
  local: string;
  target: string;
  /** 出力に出る、送る側の名前 */
  shown: string;
}

/** 何を、どのブランチへ送るか。決められないときは、その理由 */
function planPush(
  ctx: Ctx,
  remoteName: string,
  spec?: string,
  setsUpstream = false,
): PushPlan | Result {
  const { repo, world } = ctx;
  if (spec) {
    const [from, to = from] = spec.split(":");
    const local = from === "HEAD" ? repo.branch : from;
    return { local, target: to === "HEAD" ? repo.branch : to, shown: from };
  }
  if (repo.detached)
    return failed(
      world,
      [
        "fatal: You are not currently on a branch.",
        "To push the history leading to the current (detached HEAD)",
        "state now, use",
        "",
        `    git push ${remoteName} HEAD:<name-of-remote-branch>`,
        "",
      ],
      "ブランチを離れているので、送り先が決まりません。git switchでブランチへ移ってからpushします。",
    );
  const upstream = repo.upstream[repo.branch];
  if (!upstream && !setsUpstream)
    return failed(
      world,
      [
        `fatal: The current branch ${repo.branch} has no upstream branch.`,
        "To push the current branch and set the remote as upstream, use",
        "",
        `    git push --set-upstream ${remoteName} ${repo.branch}`,
        "",
        "To have this happen automatically for branches without a tracking",
        "upstream, see 'push.autoSetupRemote' in 'git help config'.",
        "",
      ],
      `このブランチを初めて送るときは、送り先を決めます。「git push -u origin ${repo.branch}」と打つと、次からはgit pushだけで送れます。`,
    );
  if (upstream && upstream.branch !== repo.branch && !setsUpstream)
    return failed(
      world,
      [
        "fatal: The upstream branch of your current branch does not match",
        "the name of your current branch.  To push to the upstream branch",
        "on the remote, use",
        "",
        `    git push ${remoteName} HEAD:${upstream.branch}`,
        "",
        "To push to the branch of the same name on the remote, use",
        "",
        `    git push ${remoteName} HEAD`,
        "",
        "To choose either option permanently, see push.default in 'git help config'.",
        "",
        "To avoid automatically configuring an upstream branch when its name",
        "won't match the local branch, see option 'simple' of branch.autoSetupMerge",
        "in 'git help config'.",
        "",
      ],
      `手元の名前とGitHubの名前が違います。同じ名前で送るなら、「git push -u origin ${repo.branch}」です。`,
    );
  return { local: repo.branch, target: repo.branch, shown: repo.branch };
}

function deleteOnServer(
  ctx: Ctx,
  names: string[],
  {
    remote: remoteName,
    url,
    slug,
  }: { remote: string; url: string; slug: string },
): Result {
  const { repo, world } = ctx;
  const server = world.servers[slug];
  const missing = names.find((name) => !server.branches[name]);
  if (names.length === 0 || missing !== undefined)
    return failed(
      world,
      names.length === 0
        ? "fatal: --delete doesn't make sense without any refs"
        : [
            `error: unable to delete '${missing}': remote ref does not exist`,
            refused(url),
          ],
      names.length === 0
        ? "消すブランチの名前を後ろに書きます。"
        : `GitHubに「${missing}」というブランチはありません。`,
    );
  if (names.includes("main"))
    return failed(
      world,
      [
        `To ${shownUrl(url)}`,
        " ! [remote rejected] main (refusing to delete the current branch: refs/heads/main)",
        refused(url),
      ],
      "mainは、このリポジトリのもとになるブランチなので消せません。",
    );
  const drop = <T>(record: Readonly<Record<string, T>>, keys: string[]) =>
    Object.fromEntries(
      Object.entries(record).filter(([key]) => !keys.includes(key)),
    );
  const next = save(ctx, {
    tracking: drop(
      repo.tracking,
      names.map((name) => `${remoteName}/${name}`),
    ),
  });
  return done(
    withServer(next, slug, {
      ...server,
      branches: drop(server.branches, names),
    }),
    [
      `To ${shownUrl(url)}`,
      ...names.map((name) => ` - ${"[deleted]".padEnd(17)} ${name}`),
    ],
    `GitHubの${names.join("、")}を消しました。手元のブランチは残っています。`,
  );
}

const isResult = (value: PushPlan | Result): value is Result =>
  "world" in value;

export const push: Command = (ctx, args) => {
  const { flags, rest, unknown } = parse(args, PUSH);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "push", PUSH, unknown);
  const [name = defaultRemote(repo), ...specs] = rest;
  const url = repo.remotes[name];
  if (!url && rest.length === 0)
    return failed(
      world,
      [
        "fatal: No configured push destination.",
        "Either specify the URL from the command-line or configure a remote repository using",
        "",
        "    git remote add <name> <url>",
        "",
        "and then push using the remote name",
        "",
        "    git push <name>",
        "",
      ],
      "送り先がまだ登録されていません。「git remote add origin URL」で登録してからpushします。",
    );
  if (specs.length > 1)
    return limited(world, "この端末では、一度に送れるブランチは1つです。");
  const [spec] = specs;
  const deletes = flags.has("delete") || spec?.startsWith(":");
  const source = spec?.split(":")[0];
  if (source && !deletes && !resolve(repo, source))
    return failed(
      world,
      [
        `error: src refspec ${source} does not match any`,
        `error: failed to push some refs to '${url ? shownUrl(url) : name}'`,
      ],
      isUnborn(repo)
        ? "送るコミットがまだありません。git addとgit commitをしてからpushします。"
        : `「${source}」というブランチが手元にありません。git branchで名前を確かめます。`,
    );
  if (!url) return unreachable(world, name);
  // 送る先のブランチが決まらないときは、つなぐ前に止まる
  const plan = deletes
    ? null
    : planPush(ctx, name, spec, flags.has("upstream"));
  if (plan && isResult(plan)) return plan;
  const slug = slugOf(url);
  const server = serverAt(world, url);
  if (!slug || !server) return unreachable(world, name, url);
  if (!plan)
    return deleteOnServer(
      ctx,
      specs.map((s) => s.replace(/^:/, "")),
      { remote: name, url, slug },
    );

  const { local, target, shown } = plan;
  const hash =
    repo.detached && spec?.startsWith("HEAD")
      ? repo.detached
      : resolve(repo, local);
  if (!hash || (!repo.branches[local] && !spec?.includes(":")))
    return failed(
      world,
      [`error: src refspec ${local} does not match any`, refused(url)],
      isUnborn(repo)
        ? "送るコミットがまだありません。git addとgit commitをしてからpushします。"
        : `「${local}」というブランチが手元にありません。git branchで名前を確かめます。`,
    );
  const old = server.branches[target];
  const link: Upstream = { remote: name, branch: target };
  const tracks = flags.has("upstream");
  const linked = tracks
    ? [`branch '${local}' set up to track '${name}/${target}'.`]
    : [];
  const patch: Partial<Repo> = {
    tracking: { ...repo.tracking, [`${name}/${target}`]: hash },
    upstream: tracks ? { ...repo.upstream, [local]: link } : repo.upstream,
  };
  if (old === hash)
    return done(
      save(ctx, patch),
      [...linked, "Everything up-to-date"],
      "GitHubはもう同じ状態です。コミットしていない変更は、pushしても送られません。",
    );
  const forward =
    !old || (repo.commits[old] && isAncestor(repo.commits, old, hash));
  if (!forward && !flags.has("force")) {
    const known = repo.commits[old] !== undefined;
    return failed(
      world,
      [
        `To ${shownUrl(url)}`,
        ` ! ${"[rejected]".padEnd(17)} ${shown} -> ${target} (${known ? "non-fast-forward" : "fetch first"})`,
        refused(url),
        ...(known
          ? target === repo.branch
            ? [
                "hint: Updates were rejected because the tip of your current branch is behind",
                "hint: its remote counterpart. If you want to integrate the remote changes,",
                "hint: use 'git pull' before pushing again.",
              ]
            : [
                "hint: Updates were rejected because a pushed branch tip is behind its remote",
                "hint: counterpart. If you want to integrate the remote changes, use 'git pull'",
                "hint: before pushing again.",
              ]
          : [
              "hint: Updates were rejected because the remote contains work that you do not",
              "hint: have locally. This is usually caused by another repository pushing to",
              "hint: the same ref. If you want to integrate the remote changes, use",
              "hint: 'git pull' before pushing again.",
            ]),
        "hint: See the 'Note about fast-forwards' in 'git push --help' for details.",
      ],
      "GitHubに、手元に無いコミットがあります。先にgit pullで取り込んでから、もう一度pushします。",
    );
  }
  const line = !old
    ? ` * ${"[new branch]".padEnd(17)} ${shown} -> ${target}`
    : forward
      ? `   ${`${short(old)}..${short(hash)}`.padEnd(17)} ${shown} -> ${target}`
      : ` + ${`${short(old)}...${short(hash)}`.padEnd(17)} ${shown} -> ${target} (forced update)`;
  return done(
    withServer(save(ctx, patch), slug, {
      commits: { ...server.commits, ...repo.commits },
      branches: { ...server.branches, [target]: hash },
    }),
    [`To ${shownUrl(url)}`, line, ...linked],
    `手元のコミットをGitHubの${target}に送りました。${tracks ? `次からは、${local}にいるときはgit pushだけで送れます。` : ""}`,
  );
};

/** フォルダがあるか。中にファイルがあるか、作ったフォルダか、リポジトリの根なら、ある */
const occupied = (world: World, dir: string) =>
  world.repos[dir] !== undefined ||
  Object.keys(world.files).some((path) => path.startsWith(`${dir}/`));

export function clone(world: World, args: string[]): Result {
  const { rest, unknown } = parse(args, {});
  if (unknown) return unsupportedOption(world, "clone", {}, unknown);
  const [url, folder] = rest;
  if (!url)
    return failed(
      world,
      "fatal: You must specify a repository to clone.",
      "写してくるリポジトリのURLを後ろに書きます。",
    );
  const name =
    folder ??
    url
      .replace(/\/$/, "")
      .split(/[/:]/)
      .pop()!
      .replace(/\.git$/, "");
  const root = absolute(world.cwd, name);
  if (occupied(world, root))
    return failed(
      world,
      `fatal: destination path '${name}' already exists and is not an empty directory.`,
      `「${name}」というフォルダがもうあります。「cd ${name}」で入れます。`,
    );
  const server = serverAt(world, url);
  const lead = `Cloning into '${name}'...`;
  if (!server) {
    if (slugOf(url) === undefined)
      return failed(
        world,
        `fatal: repository '${url}' does not exist`,
        "URLの形が違います。GitHubのページの「Code」ボタンから写します。",
      );
    const missing = unreachable(world, "origin", url);
    return { ...missing, output: `${lead}\n${missing.output}` };
  }
  const branch = server.branches.main
    ? "main"
    : Object.keys(server.branches)[0];
  const hash = branch ? server.branches[branch] : undefined;
  const tree = hash ? server.commits[hash].tree : {};
  const repo: Repo = {
    ...EMPTY_REPO,
    remotes: { origin: url },
    branch: branch ?? "main",
    index: tree,
    commits: server.commits,
    branches: hash ? { [branch]: hash } : {},
    tracking: Object.fromEntries(
      Object.entries(server.branches).map(([key, tip]) => [
        `origin/${key}`,
        tip,
      ]),
    ),
    remoteHead: hash ? `origin/${branch}` : null,
    upstream: {
      [branch ?? "main"]: { remote: "origin", branch: branch ?? "main" },
    },
    reflog: hash ? [{ hash, text: `clone: from ${shownUrl(url)}` }] : [],
  };
  return done(
    {
      ...world,
      dirs: [...world.dirs, root],
      repos: { ...world.repos, [root]: repo },
      files: {
        ...world.files,
        ...Object.fromEntries(
          Object.entries(tree).map(([path, content]) => [
            `${root}/${path}`,
            content,
          ]),
        ),
      },
    },
    hash
      ? lead
      : [lead, "warning: You appear to have cloned an empty repository."],
    `GitHubのリポジトリを、履歴ごと${name}フォルダに写しました。「cd ${name}」で中に入ります。`,
  );
}
