// 枝を作る・移る・合わせるコマンド: branch / switch / checkout / merge
import { diffStat, gapLabel, trackingLines } from "../format";
import { makeCommit, short, subject } from "../objects";
import {
  ancestors,
  compareTrees,
  detachedPlace,
  headCommit,
  headHash,
  headTree,
  isAncestor,
  mergeBase,
  resolve,
  upstreamOf,
} from "../repo";
import { mergeTrees } from "../merge";
import type { Repo, Result, Tree, World } from "../types";
import {
  done,
  failed,
  identityOf,
  isUnborn,
  limited,
  moveHead,
  mustResolve,
  parse,
  repoPath,
  save,
  shownPath,
  under,
  unsupportedOption,
  whoAreYou,
  workOf,
  type Command,
  type Ctx,
} from "./base";
import { abortPending, blockedBy, blockedByMerge, carry } from "./carry";
import { restoreFiles } from "./undo";

/** gitが受け付けるブランチの名前か（git check-ref-formatの主な決まり） */
export const isBranchName = (name: string) =>
  name !== "" &&
  name !== "HEAD" &&
  name !== "@" &&
  !/^[-/]|[ ~^:?*[\\\x00-\x1f\x7f]|\.\.|@\{|\/\/|\/$|\.$|(^|\/)\.|\.lock(\/|$)/.test(
    name,
  );

const badName = (ctx: Ctx, name: string) =>
  failed(
    ctx.world,
    `fatal: '${name}' is not a valid branch name`,
    "ブランチの名前に、空白や一部の記号は使えません。feature/update-contentのように、英数字・ハイフン・スラッシュで付けます。",
  );

const exists = (ctx: Ctx, name: string) =>
  failed(
    ctx.world,
    `fatal: a branch named '${name}' already exists`,
    `「${name}」はもうあります。移るだけなら、「git switch ${name}」です。`,
  );

const BRANCH = {
  "-d": "delete",
  "--delete": "delete",
  "-D": "force-delete",
  "-a": "all",
  "--all": "all",
  "-r": "remotes",
  "--remotes": "remotes",
  "-v": "verbose",
  "-vv": "verbose",
  "--verbose": "verbose",
  "-m": "move",
  "--move": "move",
  "-M": "force-move",
  "--list": "list",
  "--show-current": "current",
};

function listBranches(ctx: Ctx, args: string[], flags: Set<string>): Result {
  const { repo, world } = ctx;
  const detail = args.includes("-vv") ? 2 : flags.has("verbose") ? 1 : 0;
  const local = flags.has("remotes")
    ? []
    : Object.keys(repo.branches)
        .sort()
        .map((name) => ({
          mark: !repo.detached && name === repo.branch ? "* " : "  ",
          label: name,
          hash: repo.branches[name],
          name,
        }));
  if (repo.detached && !flags.has("remotes"))
    local.unshift({
      mark: "* ",
      label: `(HEAD detached ${detachedPlace(repo)})`,
      hash: repo.detached,
      name: "",
    });
  const prefix = flags.has("all") ? "remotes/" : "";
  const remote =
    flags.has("all") || flags.has("remotes")
      ? [
          ...(repo.remoteHead
            ? [
                {
                  mark: "  ",
                  label: `${prefix}${repo.remoteHead.split("/")[0]}/HEAD`,
                  hash: "",
                  name: "",
                },
              ]
            : []),
          ...Object.keys(repo.tracking)
            .sort()
            .map((name) => ({
              mark: "  ",
              label: prefix + name,
              hash: repo.tracking[name],
              name: "",
            })),
        ]
      : [];
  const rows = [...local, ...remote];
  const width = Math.max(0, ...rows.map(({ label }) => label.length));
  const lines = rows.map(({ mark, label, hash, name }) => {
    if (!hash)
      return `${mark}${detail ? label.padEnd(width) : label} -> ${repo.remoteHead}`;
    if (!detail) return mark + label;
    const gap = name ? gapLabel(repo, name) : "";
    const upstream = name ? upstreamOf(repo, name) : undefined;
    const link =
      detail === 2 && upstream
        ? ` [${upstream.name}${gap ? `: ${gap}` : ""}]`
        : gap
          ? ` [${gap}]`
          : "";
    return `${mark}${label.padEnd(width)} ${short(hash)}${link} ${subject(repo.commits[hash])}`;
  });
  return done(
    world,
    lines,
    lines.length
      ? "*の付いた行が、いまいるブランチです。"
      : "まだブランチがありません。最初のコミットをすると、mainができます。",
  );
}

function deleteBranches(ctx: Ctx, names: string[], force: boolean): Result {
  const { repo, world } = ctx;
  if (names.length === 0)
    return failed(
      world,
      "fatal: branch name required",
      "消すブランチの名前を後ろに書きます。",
    );
  const branches = { ...repo.branches };
  const upstream = { ...repo.upstream };
  const lines: string[] = [];
  let problem = "";
  for (const name of names) {
    const hash = branches[name];
    if (name === repo.branch && !repo.detached) {
      lines.push(
        `error: cannot delete branch '${name}' used by worktree at '${ctx.root}'`,
      );
      problem = `いまいるブランチは消せません。git switch mainのように、ほかのブランチへ移ってから消します。`;
      continue;
    }
    if (!hash) {
      lines.push(`error: branch '${name}' not found`);
      problem = `「${name}」というブランチはありません。git branchで名前を確かめます。`;
      continue;
    }
    const target = upstreamOf(repo, name)?.hash ?? headHash(repo);
    if (!force && target && !isAncestor(repo.commits, hash, target)) {
      lines.push(
        `error: the branch '${name}' is not fully merged.`,
        `If you are sure you want to delete it, run 'git branch -D ${name}'`,
      );
      problem = `「${name}」には、まだ取り込んでいないコミットがあります。消してもよければ、-Dで消します。`;
      continue;
    }
    delete branches[name];
    delete upstream[name];
    lines.push(`Deleted branch ${name} (was ${short(hash)}).`);
  }
  const next = save(ctx, { branches, upstream });
  return problem
    ? failed(next, lines, problem)
    : done(
        next,
        lines,
        "ブランチの名前だけが消えました。取り込んだコミットは、履歴に残っています。",
      );
}

export const branch: Command = (ctx, args) => {
  const { flags, rest, unknown } = parse(
    args.map((arg) => (arg === "-vv" ? "-v" : arg)),
    BRANCH,
  );
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "branch", BRANCH, unknown);
  if (flags.has("current"))
    return done(
      world,
      repo.detached ? "" : repo.branch,
      "いまいるブランチの名前です。",
    );
  if (flags.has("delete") || flags.has("force-delete")) {
    if (flags.has("remotes"))
      return limited(
        world,
        "この端末では、「git branch -d -r」は使えません。GitHubのブランチを消すときは、「git push origin --delete」の後ろに名前を書きます。",
      );
    return deleteBranches(ctx, rest, flags.has("force-delete"));
  }
  if (flags.has("move") || flags.has("force-move")) {
    if (repo.detached && rest.length === 1)
      return failed(
        world,
        "fatal: cannot rename the current branch while not on any",
        "いまはブランチを離れています。git switchでブランチに移ってから、名前を変えます。",
      );
    const [from, to] = rest.length > 1 ? rest : [repo.branch, rest[0]];
    if (!to)
      return failed(
        world,
        "fatal: branch name required",
        "新しい名前を後ろに書きます。",
      );
    if (!isBranchName(to)) return badName(ctx, to);
    if (repo.branches[to] && to !== from)
      return flags.has("force-move")
        ? limited(
            world,
            `「${to}」はもうあります。本物のgitでは、-Mを付けると、もとの${to}が上書きされて消えます。この端末では止めています。`,
          )
        : exists(ctx, to);
    const isCurrent = from === repo.branch;
    if (!repo.branches[from] && !(isCurrent && isUnborn(repo)))
      return failed(
        world,
        `fatal: no branch named '${from}'`,
        `「${from}」というブランチはありません。`,
      );
    const renamed = <T>(record: Readonly<Record<string, T>>) =>
      Object.fromEntries(
        Object.entries(record).map(([name, value]) => [
          name === from ? to : name,
          value,
        ]),
      );
    return done(
      save(ctx, {
        branches: renamed(repo.branches),
        upstream: renamed(repo.upstream),
        branch: isCurrent ? to : repo.branch,
        reflog:
          isCurrent && headHash(repo)
            ? [
                {
                  hash: headHash(repo)!,
                  text: `Branch: renamed refs/heads/${from} to refs/heads/${to}`,
                },
                // 名前を変えるとき、gitは番号を1つ飛ばす
                { hash: headHash(repo)!, text: "" },
                ...repo.reflog,
              ]
            : repo.reflog,
      }),
      "",
      `ブランチの名前を、${from}から${to}に変えました。`,
    );
  }
  if (rest.length === 0 || flags.has("list"))
    return listBranches(ctx, args, flags);

  const [name, start] = rest;
  const from = start ?? "HEAD";
  const hash = resolve(repo, from);
  if (!isBranchName(name)) return badName(ctx, name);
  if (repo.branches[name]) return exists(ctx, name);
  if (!hash)
    return failed(
      world,
      `fatal: not a valid object name: '${start ?? repo.branch}'`,
      start
        ? `「${start}」という場所が見つかりません。`
        : "枝分かれのもとになるコミットが、まだありません。先に1つコミットします。",
    );
  return done(
    save(ctx, { branches: { ...repo.branches, [name]: hash } }),
    "",
    `「${name}」を作りました。いまいる場所は変わりません。移るには、「git switch ${name}」です。`,
  );
};

/** 持っていく変更の一覧（M README.md） */
const localChanges = (ctx: Ctx, repo: Repo, work: Tree) => {
  const head = headTree(repo);
  return [...new Set([...Object.keys(head), ...Object.keys(repo.index)])]
    .filter(
      (path) =>
        repo.index[path] !== head[path] || work[path] !== repo.index[path],
    )
    .sort()
    .map((path) => {
      const isGone = repo.index[path] === undefined || work[path] === undefined;
      const letter = isGone ? "D" : head[path] === undefined ? "A" : "M";
      return `${letter}\t${shownPath(ctx, path)}`;
    });
};

const DETACHED = (name: string, commit: string) => [
  `Note: switching to '${name}'.`,
  "",
  "You are in 'detached HEAD' state. You can look around, make experimental",
  "changes and commit them, and you can discard any commits you make in this",
  "state without impacting any branches by switching back to a branch.",
  "",
  "If you want to create a new branch to retain commits you create, you may",
  "do so (now or later) by using -c with the switch command. Example:",
  "",
  "  git switch -c <new-branch-name>",
  "",
  "Or undo this operation with:",
  "",
  "  git switch -",
  "",
  "Turn off this advice by setting config variable advice.detachedHead to false",
  "",
  `HEAD is now at ${commit}`,
];

/** マージや取り消しの途中は、ほかのブランチへ移れない */
function inProgress(ctx: Ctx, command: "switch" | "checkout"): Result | null {
  const { repo, world } = ctx;
  const conflicted = mustResolve(repo);
  const kind = repo.pending?.kind;
  const help = `${kind === "revert" ? "取り消し" : "マージ"}の途中です。先に仕上げるか、「git ${kind ?? "merge"} --abort」でやめてから移ります。`;
  if (kind && command === "switch")
    return failed(
      world,
      [
        `fatal: cannot switch branch while ${kind === "merge" ? "merging" : "reverting"}`,
        `Consider "git ${kind} --quit" or "git worktree add".`,
      ],
      help,
    );
  if (conflicted.length)
    return failed(
      world,
      [
        ...conflicted.map((path) => `${path}: needs merge`),
        "error: you need to resolve your current index first",
      ],
      help,
    );
  return kind ? limited(world, help) : null;
}

interface Destination {
  /** 移る先のブランチ。無ければ、コミットを直接見る */
  branch?: string;
  hash: string;
  /** 打たれた名前 */
  name: string;
  created?: boolean;
  /** 新しいブランチが追いかけるリモートのブランチ */
  track?: string;
  /** --detachを付けた。知っていて離れるので、説明は出ない */
  knowingly?: boolean;
  /** 移る先を書いていない。中身は動かないので、変更の一覧も出ない */
  stays?: boolean;
}

/** detachedから離れるときに出る、直前の場所の案内 */
function leaving(repo: Repo, to: Destination): string[] {
  if (!repo.detached || (repo.detached === to.hash && !to.branch)) return [];
  if (repo.detached === to.hash) return [];
  const kept = ancestors(repo.commits, [
    ...Object.values(repo.branches),
    ...Object.values(repo.tracking),
    to.hash,
  ]);
  const lost: string[] = [];
  for (
    let hash: string | undefined = repo.detached;
    hash && !kept.has(hash);
    hash = repo.commits[hash].parents[0]
  )
    lost.push(hash);
  const describe = (hash: string) =>
    `${short(hash)} ${subject(repo.commits[hash])}`;
  if (lost.length === 0)
    return [`Previous HEAD position was ${describe(repo.detached)}`];
  return [
    `Warning: you are leaving ${lost.length} commit${lost.length === 1 ? "" : "s"} behind, not connected to`,
    "any of your branches:",
    "",
    ...lost.slice(0, 4).map((hash) => `  ${describe(hash)}`),
    ...(lost.length > 4 ? [` ... and ${lost.length - 4} more.`] : []),
    "",
    `If you want to keep ${lost.length === 1 ? "it" : "them"} by creating a new branch, this may be a good time`,
    "to do so with:",
    "",
    ` git branch <new-branch-name> ${short(repo.detached)}`,
    "",
  ];
}

function go(ctx: Ctx, to: Destination): Result {
  const { repo } = ctx;
  const target = repo.commits[to.hash].tree;
  const moved = carry(repo, workOf(ctx), target);
  const stopped = blockedBy(ctx, moved, "checkout");
  if (stopped) return stopped;

  const staying = !repo.detached && to.branch === repo.branch && !to.created;
  const from = repo.detached ?? repo.branch;
  const [remote, ...rest] = to.track?.split("/") ?? [];
  const patch: Partial<Repo> = {
    index: moved.index,
    detached: to.branch ? null : to.hash,
    branch: to.branch ?? repo.branch,
    previous: from,
    branches: to.created
      ? { ...repo.branches, [to.branch!]: to.hash }
      : repo.branches,
    upstream: to.track
      ? { ...repo.upstream, [to.branch!]: { remote, branch: rest.join("/") } }
      : repo.upstream,
    reflog: [
      {
        hash: to.hash,
        text: `checkout: moving from ${from} to ${to.branch ?? to.name}`,
      },
      ...repo.reflog,
    ],
  };
  const next = save(ctx, patch, moved.work);
  const after = next.repos[ctx.root];
  const changes =
    (to.created && !to.track) || to.stays
      ? []
      : localChanges(ctx, after, moved.work);
  const kept = changes.length
    ? "記録していない変更は、そのまま持ってきています。"
    : "";
  if (!to.branch)
    return done(
      next,
      [
        ...changes,
        ...(repo.detached || to.knowingly
          ? [
              ...leaving(repo, to),
              `HEAD is now at ${short(to.hash)} ${subject(repo.commits[to.hash])}`,
              ...(to.knowingly && repo.branches[to.name]
                ? trackingLines({ ...after, detached: null, branch: to.name })
                : []),
            ]
          : DETACHED(
              to.name,
              `${short(to.hash)} ${subject(repo.commits[to.hash])}`,
            )),
      ],
      `ブランチを離れて、コミット${short(to.hash)}の中身を見ています。戻るときは、「git switch ${repo.branch}」です。${kept}`,
    );
  return done(
    next,
    [
      ...changes,
      ...leaving(repo, to),
      ...(to.track
        ? [`branch '${to.branch}' set up to track '${to.track}'.`]
        : []),
      staying || (isUnborn(repo) && to.branch === repo.branch)
        ? `Already on '${to.branch}'`
        : `Switched to ${to.created ? "a new " : ""}branch '${to.branch}'`,
      ...(to.created ? [] : trackingLines(after)),
    ],
    staying
      ? `もともと${to.branch}にいます。`
      : to.created
        ? `「${to.branch}」を作って移りました。ここからのコミットは、このブランチに積まれます。${kept}`
        : `「${to.branch}」に移りました。ファイルの中身も、このブランチの状態になっています。${kept}`,
  );
}

/** 同じ名前のブランチがリモートにだけあるとき、それを追いかけるブランチを作る */
function remoteTwin(repo: Repo, name: string): Destination | undefined {
  const found = Object.keys(repo.remotes)
    .map((remote) => `${remote}/${name}`)
    .filter((full) => repo.tracking[full]);
  if (found.length !== 1) return undefined;
  const [track] = found;
  return {
    branch: name,
    hash: repo.tracking[track],
    name,
    created: true,
    track,
  };
}

function create(ctx: Ctx, name: string, start?: string): Result {
  const { repo, world } = ctx;
  if (!isBranchName(name)) return badName(ctx, name);
  if (repo.branches[name]) return exists(ctx, name);
  if (isUnborn(repo) && !start)
    return done(
      save(ctx, { branch: name }),
      `Switched to a new branch '${name}'`,
      `最初のコミットは、「${name}」に積まれます。`,
    );
  const hash = resolve(repo, start ?? "HEAD");
  if (!hash)
    return failed(
      world,
      `fatal: invalid reference: ${start}`,
      `「${start}」という場所が見つかりません。`,
    );
  return go(ctx, {
    branch: name,
    hash,
    name,
    created: true,
    track: start && repo.tracking[start] ? start : undefined,
  });
}

/** 「git switch -」の戻り先 */
const previousOf = (repo: Repo): Destination | undefined => {
  const name = repo.previous;
  if (!name) return undefined;
  if (repo.branches[name])
    return { branch: name, hash: repo.branches[name], name };
  return repo.commits[name] ? { hash: name, name } : undefined;
};

const NO_PREVIOUS =
  "ひとつ前にいたブランチが、まだありません。git switchの後ろに名前を書いて移ります。";

const SWITCH = {
  "-c": "create",
  "--create": "create",
  "-d": "detach",
  "--detach": "detach",
};

const notABranch = (world: World, what: string) =>
  failed(
    world,
    [
      `fatal: a branch is expected, got ${what}`,
      "hint: If you want to detach HEAD at the commit, try again with the --detach option.",
    ],
    "git switchは、ブランチへ移るコマンドです。過去のコミットの中身を見るときは、--detachを付けます。",
  );

export const switchBranch: Command = (ctx, args) => {
  const { flags, rest, unknown } = parse(
    args.map((arg) => (arg === "-" ? "@{-1}" : arg)),
    SWITCH,
  );
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "switch", SWITCH, unknown);
  const [name, start] = rest;
  const busy = inProgress(ctx, "switch");
  if (flags.has("create")) {
    if (!name)
      return failed(
        world,
        "error: switch `c' requires a value",
        "作るブランチの名前を後ろに書きます。「git switch -c feature/update-content」の形です。",
      );
    if (!isBranchName(name)) return badName(ctx, name);
    return repo.branches[name]
      ? exists(ctx, name)
      : (busy ?? create(ctx, name, start));
  }
  if (!name && !flags.has("detach"))
    return failed(
      world,
      "fatal: missing branch or commit argument",
      "移る先のブランチの名前を後ろに書きます。",
    );
  // --detachだけなら、いまのコミットを見たままブランチを離れる
  const place = name ?? "HEAD";
  const hash = resolve(repo, place);
  if (busy && (hash || place === "@{-1}" || remoteTwin(repo, place)))
    return busy;
  if (place === "@{-1}") {
    const back = previousOf(repo);
    if (!back)
      return failed(world, "fatal: invalid reference: @{-1}", NO_PREVIOUS);
    if (back.branch || flags.has("detach"))
      return go(ctx, { ...back, knowingly: flags.has("detach") });
    return notABranch(world, `commit '${back.hash}'`);
  }
  if (repo.branches[place] && !flags.has("detach"))
    return go(ctx, { branch: place, hash: repo.branches[place], name: place });
  if (!name && !hash)
    return failed(
      world,
      "fatal: You are on a branch yet to be born",
      "まだコミットが無いので、離れて見る先がありません。先に1つコミットします。",
    );
  if (flags.has("detach") && hash)
    return go(ctx, { hash, name: place, knowingly: true, stays: !name });
  const twin = remoteTwin(repo, place);
  if (twin) return go(ctx, twin);
  if (hash)
    return notABranch(
      world,
      (place === "HEAD" || place === "@") && !repo.detached
        ? `'refs/heads/${repo.branch}'`
        : `${repo.tracking[place] ? "remote branch" : "commit"} '${place}'`,
    );
  return failed(
    world,
    `fatal: invalid reference: ${place}`,
    `「${place}」というブランチはありません。新しく作るなら、「git switch -c ${place}」です。`,
  );
};

const CHECKOUT = { "-b": "create" };

export const checkout: Command = (ctx, args) => {
  const { flags, rest, paths, unknown } = parse(
    args.map((arg) => (arg === "-" ? "@{-1}" : arg)),
    CHECKOUT,
  );
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "checkout", CHECKOUT, unknown);
  const [name, ...others] = rest;
  if (flags.has("create")) {
    if (!name)
      return failed(
        world,
        "error: switch `b' requires a value",
        "作るブランチの名前を後ろに書きます。「git checkout -b feature/update-content」の形です。",
      );
    if (repo.pending)
      return limited(
        world,
        "まだ途中のマージか取り消しがあります。本物のgitでは、ここでブランチを作ると、途中だったことが忘れられます。この端末では止めています。先にgit commitで仕上げるか、--abortでやめます。",
      );
    return create(ctx, name, others[0]);
  }
  if (paths || others.length) {
    const from = name ? resolve(repo, name) : undefined;
    if (paths && name && !from)
      return failed(
        world,
        `fatal: invalid reference: ${name}`,
        `「${name}」という場所が見つかりません。--の前には、コミットかブランチの名前を書きます。`,
      );
    const files = [...(from ? others : rest), ...(paths ?? [])];
    return restoreFiles(ctx, files, {
      source: from,
      staged: from !== undefined,
      work: true,
      counts: !paths,
    });
  }
  if (!name || (name === "HEAD" && !isUnborn(repo))) {
    const changes = localChanges(ctx, repo, workOf(ctx));
    return done(
      world,
      [...changes, ...trackingLines(repo)],
      "移る先を書いていないので、何も変わっていません。",
    );
  }
  const isFile = Object.keys(repo.index).some(under(repoPath(ctx, name)));
  if (isFile && !resolve(repo, name))
    return restoreFiles(ctx, [name], { work: true, counts: true });
  const busy = inProgress(ctx, "checkout");
  if (
    busy &&
    (name === "@{-1}" || resolve(repo, name) || remoteTwin(repo, name))
  )
    return busy;
  if (name === "@{-1}") {
    const back = previousOf(repo);
    return back
      ? go(ctx, back)
      : failed(
          world,
          "error: pathspec '-' did not match any file(s) known to git",
          NO_PREVIOUS,
        );
  }
  if (repo.branches[name])
    return go(ctx, { branch: name, hash: repo.branches[name], name });
  const hash = resolve(repo, name);
  if (hash) return go(ctx, { hash, name });
  const twin = remoteTwin(repo, name);
  if (twin) return go(ctx, twin);
  return failed(
    world,
    `error: pathspec '${name}' did not match any file(s) known to git`,
    `「${name}」というブランチもファイルもありません。新しいブランチを作るなら、「git checkout -b ${name}」です。`,
  );
};

/** マージのメッセージの終わり。mainとmasterへのマージでは省かれる */
export const into = (repo: Repo) => {
  const name = repo.detached ? "HEAD" : repo.branch;
  return name === "main" || name === "master" ? "" : ` into ${name}`;
};

const MERGE = {
  "--abort": "abort",
  "--no-ff": "no-ff",
  "--ff-only": "ff-only",
  "--no-edit": "no-edit",
  "-m": "message=",
};

export interface MergeRequest {
  theirs: string;
  /** 競合の印の後ろに付く名前 */
  label: string;
  message: string;
  reflog: string;
  noFastForward?: boolean;
  fastForwardOnly?: boolean;
}

/** 記録していない変更が消えてしまうときは、合わせる前に止まる */
/** 前のマージが終わっていないので、次のマージは始められない */
function notConcluded({ world, repo }: Ctx): Result | undefined {
  if (mustResolve(repo).length)
    return failed(
      world,
      [
        "error: Merging is not possible because you have unmerged files.",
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
        "fatal: You have not concluded your merge (MERGE_HEAD exists).",
        "Please, commit your changes before you merge.",
      ],
      "前のマージがまだ終わっていません。git commitで仕上げます。",
    );
  return undefined;
}

/** マージの本体。git pullも、取ってきたあとにこれを使う */
export function mergeInto(asked: Ctx, request: MergeRequest): Result {
  const { theirs, label } = request;
  const ours = headCommit(asked.repo)!;
  // 始める前の場所は、マージがうまくいかなくても控えておく
  const ready = mustResolve(asked.repo).length === 0 && !asked.repo.pending;
  const world = ready ? save(asked, { origHead: ours.hash }) : asked.world;
  const ctx: Ctx = { ...asked, world, repo: world.repos[asked.root] };
  const { repo } = ctx;
  const unfinished = notConcluded(ctx);
  if (unfinished) return unfinished;
  const other = repo.commits[theirs];
  if (isAncestor(repo.commits, theirs, ours.hash))
    return done(
      world,
      "Already up to date.",
      `${label}の変更は、もう全部${repo.branch}に入っています。`,
    );
  const base = mergeBase(repo.commits, ours.hash, theirs);
  if (!base)
    return failed(
      world,
      "fatal: refusing to merge unrelated histories",
      "別々に始めた2つの履歴なので、そのままでは合わせられません。GitHubにあるほうをgit cloneで写し、そこにファイルを足すのが分かりやすい進め方です。",
    );
  const work = workOf(ctx);

  if (isAncestor(repo.commits, ours.hash, theirs) && !request.noFastForward) {
    const lead = [`Updating ${short(ours.hash)}..${short(theirs)}`];
    const moved = carry(repo, work, other.tree);
    const stopped = blockedByMerge(ctx, moved);
    if (stopped)
      return { ...stopped, output: [...lead, stopped.output].join("\n") };
    const count =
      ancestors(repo.commits, [theirs]).size -
      ancestors(repo.commits, [ours.hash]).size;
    return done(
      save(
        ctx,
        {
          ...moveHead(repo, theirs, `${request.reflog}: Fast-forward`),
          index: moved.index,
        },
        moved.work,
      ),
      [
        ...lead,
        "Fast-forward",
        ...diffStat(ours.tree, other.tree, { withModes: true }),
      ],
      `${repo.branch}の先を、${label}と同じところまで${count}つ進めました（fast-forward）。枝分かれしていなかったので、新しいコミットは作られません。`,
    );
  }
  if (request.fastForwardOnly)
    return failed(
      world,
      [
        "hint: Diverging branches can't be fast-forwarded, you need to either:",
        "hint: ",
        "hint: \tgit merge --no-ff",
        "hint: ",
        "hint: or:",
        "hint: ",
        "hint: \tgit rebase",
        "hint: ",
        'hint: Disable this message with "git config advice.diverging false"',
        "fatal: Not possible to fast-forward, aborting.",
      ],
      "両方が別々に進んでいるので、進めるだけでは合わせられません。--ff-onlyを外してマージします。",
    );
  const person = identityOf(ctx);
  if (!person) return whoAreYou(ctx);

  const staged = compareTrees(ours.tree, repo.index).map(({ path }) => path);
  const merged = mergeTrees(repo.commits[base].tree, ours.tree, other.tree, {
    ours: "HEAD",
    theirs: label,
  });
  const stayed = save(
    ctx,
    moveHead(repo, ours.hash, `${request.reflog}: updating HEAD`),
  );
  if (staged.length)
    return failed(
      stayed,
      [
        "error: Your local changes to the following files would be overwritten by merge:",
        `  ${staged.join(" ")}`,
        "Merge with strategy ort failed.",
      ],
      "ステージに入れたまま、コミットしていない変更があります。先にコミットしてからマージします。",
    );
  const moved = carry(repo, work, merged.tree);
  const stopped = blockedByMerge(ctx, moved);
  if (stopped)
    return {
      ...stopped,
      world: stayed,
      output: `${stopped.output}\nMerge with strategy ort failed.`,
    };

  const conflicted = Object.keys(merged.conflicts);
  if (conflicted.length) {
    const index = { ...moved.index };
    for (const path of conflicted) delete index[path];
    return failed(
      save(
        ctx,
        {
          index,
          conflicts: merged.conflicts,
          pending: { kind: "merge", theirs, message: request.message },
        },
        moved.work,
      ),
      [
        ...merged.messages,
        "Automatic merge failed; fix conflicts and then commit the result.",
      ],
      `${conflicted.join("、")}の同じところを両方が変えたので、どちらを残すかを人が決めます。中身を直し、git add、git commitの順に進めます。やめるときは、「git merge --abort」です。`,
    );
  }
  const made = makeCommit({
    tree: merged.tree,
    parents: [ours.hash, theirs],
    author: person,
    authored: ctx.now,
    committer: person,
    committed: ctx.now,
    message: request.message,
  });
  return done(
    save(
      ctx,
      {
        ...moveHead(
          repo,
          made.hash,
          `${request.reflog}: Merge made by the 'ort' strategy.`,
        ),
        commits: { ...repo.commits, [made.hash]: made },
        index: moved.index,
      },
      moved.work,
    ),
    [
      ...merged.messages,
      "Merge made by the 'ort' strategy.",
      ...diffStat(ours.tree, merged.tree, { withModes: true }),
    ],
    `両方の変更を合わせた、親が2つあるコミット${short(made.hash)}を作りました。`,
  );
}

export const merge: Command = (ctx, args) => {
  const { flags, values, rest, unknown } = parse(args, MERGE);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "merge", MERGE, unknown);
  if (flags.has("abort")) {
    if (repo.pending?.kind !== "merge")
      return failed(
        world,
        "fatal: There is no merge to abort (MERGE_HEAD missing).",
        "やめるマージがありません。",
      );
    return abortPending(ctx, "マージをやめて、始める前の状態に戻しました。");
  }
  if (rest.length > 1)
    return limited(world, "この端末では、一度にマージできるのは1つです。");
  const unfinished = notConcluded(ctx);
  if (unfinished) return unfinished;
  // 名前を書かなければ、追いかけているリモートのブランチを取り込む
  const upstream = repo.detached ? undefined : upstreamOf(repo);
  const name = rest[0] ?? (upstream?.hash ? upstream.name : undefined);
  if (!name)
    return repo.detached || upstream
      ? limited(world, "取り込むブランチの名前を後ろに書きます。")
      : failed(
          world,
          "fatal: No remote for the current branch.",
          "取り込むブランチの名前を後ろに書きます。「git merge feature/update-content」の形です。",
        );
  if (isUnborn(repo) && flags.has("no-ff"))
    return failed(
      world,
      "fatal: Non-fast-forward commit does not make sense into an empty head",
      "まだコミットが無いので、合わせるものがありません。先に1つコミットします。",
    );
  const theirs = resolve(repo, name);
  if (!theirs) {
    const twins = Object.keys(repo.tracking)
      .filter((full) => full.slice(full.lastIndexOf("/") + 1) === name)
      .sort();
    return failed(
      world,
      [
        `merge: ${name} - not something we can merge`,
        ...(twins.length
          ? [
              "",
              `Did you mean ${twins.length === 1 ? "this" : "one of these"}?`,
              ...twins.map((twin) => `\t${twin}`),
            ]
          : []),
      ],
      twins.length
        ? `「${name}」は、GitHubにだけあるブランチです。「git merge ${twins[0]}」と書くと取り込めます。`
        : `「${name}」というブランチがありません。git branchで名前を確かめます。`,
    );
  }
  if (isUnborn(repo))
    return limited(
      world,
      "この端末では、コミットが1つも無いブランチへのマージは使えません。",
    );
  const what = repo.branches[name]
    ? `branch '${name}'`
    : repo.tracking[name]
      ? `remote-tracking branch '${name}'`
      : `commit '${name}'`;
  return mergeInto(ctx, {
    theirs,
    label: name,
    message: values.message ?? `Merge ${what}${into(repo)}`,
    reflog: `merge ${name}`,
    noFastForward: flags.has("no-ff"),
    fastForwardOnly: flags.has("ff-only"),
  });
};
