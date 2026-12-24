// 変更を選んで記録するコマンド: status / add / commit / rm
import { commitLine, commitSummary, statusShort, statusText } from "../format";
import { formatDate, makeCommit, short } from "../objects";
import {
  distance,
  headCommit,
  headHash,
  headTree,
  ignored,
  statusOf,
  upstreamOf,
  type Status,
} from "../repo";
import type { Commit, Repo, Tree } from "../types";
import {
  done,
  failed,
  identityOf,
  limited,
  moveHead,
  mustResolve,
  noteOf,
  parse,
  repoPath,
  save,
  shownPath,
  statusIn,
  under,
  unsupportedOption,
  whoAreYou,
  workOf,
  type Command,
  type Ctx,
} from "./base";

const STATUS = {
  "-s": "short",
  "--short": "short",
  "-b": "branch",
  "--branch": "branch",
};

/** 追いかけているGitHubのブランチとの差。揃っていれば空 */
function apart(repo: Repo): string {
  const upstream = repo.detached ? undefined : upstreamOf(repo);
  const mine = headHash(repo);
  if (!upstream?.hash || !mine) return "";
  const { ahead, behind } = distance(repo.commits, mine, upstream.hash);
  if (ahead && behind)
    return "手元とGitHubの両方に、別々の新しいコミットがあります。";
  if (ahead) return `GitHubに送っていないコミットが${ahead}件あります。`;
  if (behind)
    return `GitHubから取り込んでいないコミットが${behind}件あります。`;
  return "";
}

/** git statusに出ているものから、次にすることを1文で書く */
function nextStep(repo: Repo, status: Status): string {
  if (status.conflicted.length)
    return `${status.conflicted.join("、")}が競合しています。中身を直したら、git addで「直した」と伝えます。`;
  if (repo.pending) return "競合は解けています。git commitで仕上げます。";
  if (status.staged.length && status.unstaged.length)
    return "Changes to be committedは、次のコミットに入る変更。Changes not stagedは、まだ選んでいない変更です。";
  if (status.staged.length)
    return "変更はステージにあります。git commitで記録できます。";
  if (status.unstaged.length)
    return "変えたファイルがあります。記録するなら、git addでステージに入れます。";
  if (status.untracked.length)
    return "Gitがまだ追いかけていないファイルがあります。git addで選びます。";
  return `記録していない変更はありません。${apart(repo)}`;
}

export const status: Command = (ctx, args) => {
  const { flags, unknown } = parse(args, STATUS);
  if (unknown) return unsupportedOption(ctx.world, "status", STATUS, unknown);
  const now = statusIn(ctx);
  const show = (path: string) => shownPath(ctx, path);
  return done(
    ctx.world,
    flags.has("short") || flags.has("branch")
      ? statusShort(ctx.repo, now, show, flags.has("branch"))
      : statusText(ctx.repo, now, show),
    nextStep(ctx.repo, now),
  );
};

/** 競合の印が、どれかのファイルに残っている */
const hasMarks = (tree: Tree) =>
  Object.values(tree).some((content) => /^(<<<<<<<|>>>>>>>) /m.test(content));

const ADD = {
  "-A": "all",
  "--all": "all",
  "-u": "update",
  "--update": "update",
};

export const add: Command = (ctx, args) => {
  const { flags, rest, paths = [], unknown } = parse(args, ADD);
  if (unknown) return unsupportedOption(ctx.world, "add", ADD, unknown);
  const named = [...rest, ...paths];
  const everything = flags.has("all") || flags.has("update");
  if (named.length === 0 && !everything)
    return {
      ...failed(
        ctx.world,
        [
          "Nothing specified, nothing added.",
          "hint: Maybe you wanted to say 'git add .'?",
          "hint: Turn this message off by running",
          'hint: "git config advice.addEmptyPathspec false"',
        ],
        "どのファイルを選ぶかを後ろに書きます。「git add README.md」のように名前を書くか、「git add .」で全部を選びます。",
      ),
      // 本物のgitでも、これは失敗として扱われない
      ok: true,
    };
  const { repo } = ctx;
  const work = workOf(ctx);
  const isIgnored = ignored(work[".gitignore"]);
  const known = (path: string) =>
    repo.index[path] !== undefined || repo.conflicts[path] !== undefined;
  const candidates = [
    ...new Set([
      ...Object.keys(work),
      ...Object.keys(repo.index),
      ...Object.keys(repo.conflicts),
    ]),
  ].filter((path) => known(path) || (!flags.has("update") && !isIgnored(path)));

  const targets = named.length
    ? named.map((name) => repoPath(ctx, name))
    : [""];
  const nested = Object.keys(ctx.world.repos)
    .filter((root) => root.startsWith(`${ctx.root}/`))
    .map((root) => root.slice(ctx.root.length + 1))
    .find((root) => targets.some((target) => under(target)(root)));
  if (nested !== undefined && !flags.has("update"))
    return limited(
      ctx.world,
      `「${nested}」は、別のGitのリポジトリです。リポジトリの中にリポジトリがあるときのgit addは、この端末では使えません。まちがえて作ったときは、「rm -rf ${nested}」で消します。`,
    );
  for (const [i, target] of targets.entries()) {
    if (target === "" || candidates.some(under(target))) continue;
    if (Object.keys(work).some(under(target)))
      return failed(
        ctx.world,
        [
          "The following paths are ignored by one of your .gitignore files:",
          target,
          "hint: Use -f if you really want to add them.",
          "hint: Turn this message off by running",
          'hint: "git config advice.addIgnoredFile false"',
        ],
        ".gitignoreに書いてあるので、記録の対象から外れています。",
      );
    const has = (folder: string) =>
      Object.keys(work).some((path) => path.startsWith(folder));
    const folder = target.slice(0, target.lastIndexOf("/") + 1);
    const parent = folder.slice(
      0,
      folder.lastIndexOf("/", folder.length - 2) + 1,
    );
    return failed(
      ctx.world,
      [
        ...(parent && has(parent) && !has(folder)
          ? [
              `warning: could not open directory '${folder}': No such file or directory`,
            ]
          : []),
        `fatal: pathspec '${named[i]}' did not match any files`,
      ],
      `「${named[i]}」というファイルが見つかりません。大文字と小文字、拡張子を、lsの結果と見比べます。`,
    );
  }

  const picked = candidates.filter((path) =>
    targets.some((target) => under(target)(path)),
  );
  const index: Record<string, string> = { ...repo.index };
  const conflicts = { ...repo.conflicts };
  for (const path of picked) {
    if (work[path] === undefined) delete index[path];
    else index[path] = work[path];
    delete conflicts[path];
  }
  const changed = picked.filter(
    (path) => index[path] !== repo.index[path] || repo.conflicts[path],
  );
  const solved = picked.filter((path) => repo.conflicts[path]);
  const marked = repo.pending
    ? picked.filter((path) => hasMarks({ [path]: index[path] ?? "" }))
    : [];
  const world = save(ctx, { index, conflicts });
  return done(
    world,
    "",
    marked.length
      ? `${marked.join("、")}に、競合の印（<<<<<<<など）が残っています。Gitは中身を確かめずに受け取るので、印を消してから、もう一度git addします。`
      : solved.length
        ? `${solved.join("、")}の競合を「直した」と伝えました。${Object.keys(conflicts).length ? "" : "git commitで仕上げます。"}`
        : changed.length
          ? `${changed.join("、")}をステージに入れました。成功したときは何も表示されません。`
          : "ステージに入れる変更はありませんでした。成功したときは何も表示されません。",
  );
};

const COMMIT = {
  "-m": "message=",
  "--message": "message=",
  "-a": "all",
  "--all": "all",
  "--amend": "amend",
  "--no-edit": "no-edit",
  "--allow-empty": "empty",
};

/** 追いかけているファイルの変更を、全部ステージに入れる（commit -a） */
const stageTracked = (
  index: Readonly<Record<string, unknown>>,
  work: Tree,
): Tree =>
  Object.fromEntries(
    Object.keys(index)
      .filter((path) => work[path] !== undefined)
      .map((path) => [path, work[path]]),
  );

export const commit: Command = (ctx, args) => {
  const { flags, values, rest, paths, unknown, missing } = parse(args, COMMIT);
  if (unknown) return unsupportedOption(ctx.world, "commit", COMMIT, unknown);
  if (missing)
    return failed(
      ctx.world,
      missing === "-m"
        ? "error: switch `m' requires a value"
        : "error: option `message' requires a value",
      'メッセージが抜けています。git commit -m "何をしたか" の形で書きます。',
    );
  const { repo, world } = ctx;
  const head = headCommit(repo);
  const amend = flags.has("amend");
  if (amend && !head)
    return failed(
      world,
      "fatal: You have nothing to amend.",
      "直すコミットがまだありません。--amendを外してコミットします。",
    );
  if (amend && repo.pending?.kind === "merge")
    return failed(
      world,
      "fatal: You are in the middle of a merge -- cannot amend.",
      "マージの途中です。先にgit commitでマージを仕上げます。",
    );
  const conflicted = flags.has("all") ? [] : mustResolve(repo);
  if (conflicted.length)
    return failed(
      world,
      [
        ...conflicted.map((path) => `U\t${path}`),
        "error: Committing is not possible because you have unmerged files.",
        "hint: Fix them up in the work tree, and then use 'git add/rm <file>'",
        "hint: as appropriate to mark resolution and make a commit.",
        "fatal: Exiting because of an unresolved conflict.",
      ],
      `${conflicted.join("、")}の競合が残っています。<<<<<<<から>>>>>>>までを直し、git addしてからコミットします。`,
    );
  const extra = [...rest, ...(paths ?? [])];
  const known = [...Object.keys(repo.index), ...Object.keys(headTree(repo))];
  const strange = extra.filter(
    (path) => !known.some(under(repoPath(ctx, path))),
  );
  if (extra.length && !strange.length)
    return limited(
      world,
      `この端末では、ファイルの名前を付けたgit commitは使えません。「git add ${extra.join(" ")}」で選んでから、名前を付けずにコミットします。`,
    );
  if (strange.length)
    return failed(
      world,
      strange.map(
        (path) =>
          `error: pathspec '${path}' did not match any file(s) known to git`,
      ),
      'メッセージに空白を入れるときは、引用符で囲みます。git commit -m "Add hello.txt" の形です。',
    );
  // -aは、競合しているファイルも、いまの中身のまま受け取る
  const index = flags.has("all")
    ? stageTracked({ ...repo.index, ...repo.conflicts }, workOf(ctx))
    : repo.index;
  const person = identityOf(ctx);
  if (!person) return whoAreYou(ctx);
  const before = amend
    ? (repo.commits[head!.parents[0]]?.tree ?? {})
    : headTree(repo);
  const same = compareKeys(before, index);
  if (same && amend && !flags.has("empty") && head!.parents.length < 2)
    return limited(
      world,
      "作り直すと、変更が1つも無いコミットになるので、止めました。コミットごと取り消すなら、「git reset HEAD~1」です。",
    );
  // マージだけは、中身が変わらなくても、2つの親をつなぐために記録する
  const isReverting = repo.pending?.kind === "revert";
  if (same && (!repo.pending || isReverting) && !amend && !flags.has("empty")) {
    const staged = { ...repo, index, conflicts: {} };
    return failed(
      world,
      statusText(
        staged,
        statusOf(staged, workOf(ctx)),
        (path) => shownPath(ctx, path),
        true,
      ),
      isReverting
        ? "直した結果が、取り消す前と同じ中身です。取り消しをやめるときは、「git revert --abort」です。"
        : "ステージが空なので、コミットするものがありません。変えたファイルをgit addで選んでから、もう一度コミットします。",
    );
  }
  const message = (
    values.message ??
    (amend ? head!.message : repo.pending?.message) ??
    ""
  ).trim();
  if (!message)
    return failed(
      world,
      "Aborting commit due to empty commit message.",
      'メッセージが空なので、コミットを取りやめました。本物のgitでは、-mを付けないとメッセージを書くエディタが開きます。ここでは「git commit -m "何をしたか"」の形で書きます。',
    );

  const made = makeCommit({
    tree: index,
    parents: amend
      ? head!.parents
      : [
          ...(head ? [head.hash] : []),
          ...(repo.pending?.kind === "merge" ? [repo.pending.theirs] : []),
        ],
    author: amend ? head!.author : person,
    authored: amend ? head!.authored : ctx.now,
    committer: person,
    committed: ctx.now,
    message,
  });
  const kind = amend
    ? "commit (amend)"
    : !head
      ? "commit (initial)"
      : made.parents.length > 1
        ? "commit (merge)"
        : "commit";
  return finish(ctx, made, index, before, {
    reflog: `${kind}: ${message.split("\n")[0]}`,
    dated: amend,
    text: amend
      ? "直前のコミットを作り直しました。中身やメッセージが変わると、番号も変わります。"
      : repo.pending
        ? hasMarks(made.tree)
          ? `${isReverting ? "取り消し" : "マージ"}を仕上げましたが、競合の印（<<<<<<<など）が残ったまま記録されています。印を消して、もう一度コミットします。`
          : `競合を解いた結果を記録し、${isReverting ? "取り消し" : "マージ"}を仕上げました。`
        : `ステージの中身を、${short(made.hash)}という番号のコミットに記録しました。`,
  });
};

const compareKeys = (a: Tree, b: Tree) => {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => a[key] === b[key])
  );
};

/** 作ったコミットへ進み、まとめを出す。revertでも使う */
export function finish(
  ctx: Ctx,
  made: Commit,
  index: Tree,
  before: Tree,
  { reflog, dated, text }: { reflog: string; dated: boolean; text: string },
) {
  const { repo } = ctx;
  const patch: Partial<Repo> = {
    ...moveHead(repo, made.hash, reflog),
    commits: { ...repo.commits, [made.hash]: made },
    index,
    conflicts: {},
    pending: null,
  };
  const world = save(ctx, patch);
  const merged = made.parents.length > 1;
  return done(
    world,
    [
      commitLine(world.repos[ctx.root], headCommit(repo) === undefined),
      ...(made.author.email !== made.committer.email ||
      made.author.name !== made.committer.name
        ? [` Author: ${made.author.name} <${made.author.email}>`]
        : []),
      ...(dated ? [` Date: ${formatDate(made.authored)}`] : []),
      ...(merged ? [] : commitSummary(before, made.tree)),
    ],
    text,
  );
}

const RM = { "--cached": "cached", "-r": "recursive", "-f": "force" };

export const rm: Command = (ctx, args) => {
  const { flags, rest, paths = [], unknown } = parse(args, RM);
  if (unknown) return unsupportedOption(ctx.world, "rm", RM, unknown);
  const named = [...rest, ...paths];
  const { repo, world } = ctx;
  if (named.length === 0)
    return failed(
      world,
      "fatal: No pathspec was given. Which files should I remove?",
      "消すファイルの名前を後ろに書きます。",
    );
  const index: Record<string, string> = { ...repo.index };
  const work: Record<string, string> = { ...workOf(ctx) };
  const conflicts = { ...repo.conflicts };
  const tracked = [...Object.keys(index), ...Object.keys(conflicts)];
  const removed: string[] = [];
  for (const name of named) {
    const target = repoPath(ctx, name);
    const hits = tracked.filter(under(target)).sort();
    if (hits.length === 0)
      return failed(
        world,
        `fatal: pathspec '${name}' did not match any files`,
        `Gitが追いかけているファイルに「${name}」はありません。まだaddしていないファイルは、rmで消します。`,
      );
    if (!hits.includes(target) && !flags.has("recursive"))
      return failed(
        world,
        `fatal: not removing '${name}' recursively without -r`,
        "フォルダごと消すときは、-rを付けます。",
      );
    removed.push(...hits);
  }
  const head = headTree(repo);
  const edited = removed.filter(
    (path) =>
      !conflicts[path] &&
      work[path] !== undefined &&
      work[path] !== index[path],
  );
  const staged = removed.filter(
    (path) => index[path] !== undefined && index[path] !== head[path],
  );
  const lost = staged.filter((path) => edited.includes(path));
  const list = (files: string[], what: string, way: string) =>
    files.length
      ? [
          `error: the following ${files.length === 1 ? "file has" : "files have"} ${what}:`,
          ...files.map((path) => `    ${path}`),
          way,
        ]
      : [];
  const only = (files: string[]) =>
    flags.has("cached") ? [] : files.filter((path) => !lost.includes(path));
  const KEEP = "(use --cached to keep the file, or -f to force removal)";
  const blocked = [
    ...list(
      lost,
      "staged content different from both the\nfile and the HEAD",
      "(use -f to force removal)",
    ),
    ...list(only(staged), "changes staged in the index", KEEP),
    ...list(only(edited), "local modifications", KEEP),
  ];
  if (blocked.length && !flags.has("force"))
    return failed(
      world,
      blocked,
      "まだコミットしていない変更があるので、止まりました。消えると戻せないためです。",
    );
  for (const path of removed) {
    delete index[path];
    delete conflicts[path];
    if (!flags.has("cached")) delete work[path];
  }
  return {
    ...done(
      save(ctx, { index, conflicts }, work),
      removed.map((path) => `rm '${path}'`),
    ),
    note: noteOf(
      "done",
      flags.has("cached")
        ? "ファイルは残したまま、Gitの管理から外しました。次のコミットで記録されます。"
        : "ファイルを消し、消したことをステージに入れました。次のコミットで記録されます。",
    ),
  };
};
