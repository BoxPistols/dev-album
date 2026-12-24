// 取り消すコマンド: restore / reset / revert / stash
import { statusText } from "../format";
import { mergeTrees } from "../merge";
import { makeCommit, short, subject } from "../objects";
import {
  compareTrees,
  EMPTY_TREE,
  headCommit,
  headHash,
  headTree,
  resolve,
  statusOf,
} from "../repo";
import type { Repo, Result, Tree } from "../types";
import {
  badRevision,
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
import { abortPending, blockedByMerge, carry } from "./carry";
import { finish } from "./record";

interface RestoreRequest {
  /** 中身を取り出すコミット。無ければ、ステージ（--stagedのときは直前のコミット） */
  source?: string;
  staged?: boolean;
  work: boolean;
  /** 戻した数を出す。git checkoutで、--を書かなかったときだけ */
  counts?: boolean;
  /** 取り出す先に無いファイルも、消して合わせる。git restoreの動き */
  exact?: boolean;
}

/** ファイルの中身を、記録してあるものに戻す */
export function restoreFiles(
  ctx: Ctx,
  names: string[],
  {
    source,
    staged = false,
    work,
    counts = false,
    exact = false,
  }: RestoreRequest,
): Result {
  const { repo, world } = ctx;
  const from: Tree = source
    ? repo.commits[source].tree
    : staged
      ? headTree(repo)
      : repo.index;
  const index: Record<string, string> = { ...repo.index };
  const files: Record<string, string> = { ...workOf(ctx) };
  const conflicts = { ...repo.conflicts };
  const known = new Set([
    ...(source && !exact
      ? []
      : [...Object.keys(repo.index), ...Object.keys(repo.conflicts)]),
    ...(source || staged ? Object.keys(from) : []),
  ]);
  const picked = new Set<string>();
  for (const name of names) {
    const target = repoPath(ctx, name);
    const hits = [...known].filter(under(target));
    if (hits.length === 0) {
      const untracked = Object.keys(files).some(under(target));
      return failed(
        world,
        `error: pathspec '${name}' did not match any file(s) known to git`,
        untracked
          ? `「${name}」は、Gitがまだ追いかけていないファイルです。記録が無いので、戻せません。`
          : `「${name}」というファイルが見つかりません。git statusで名前を確かめます。`,
      );
    }
    hits.forEach((path) => picked.add(path));
  }
  const unmerged = [...picked].filter((path) => conflicts[path]);
  if (unmerged.length && !staged && !source)
    return failed(
      world,
      unmerged.map((path) => `error: path '${path}' is unmerged`),
      "競合しているファイルは、このコマンドでは戻りません。中身を直してgit addするか、git merge --abortでやめます。",
    );
  const changed: string[] = [];
  for (const path of [...picked].sort()) {
    const content = from[path];
    if (work && files[path] !== content) changed.push(path);
    if (staged) {
      if (index[path] !== content && !work) changed.push(path);
      if (content === undefined) delete index[path];
      else index[path] = content;
      delete conflicts[path];
    }
    if (work) {
      if (content === undefined) delete files[path];
      else files[path] = content;
    }
  }
  const next = save(ctx, { index, conflicts }, files);
  const list = changed.join("、");
  return done(
    next,
    counts
      ? `Updated ${changed.length} path${changed.length === 1 ? "" : "s"} from ${source ? short(source) : "the index"}`
      : "",
    changed.length === 0
      ? "戻す変更はありませんでした。"
      : work
        ? `${list}を、記録してある中身に戻しました。消えた変更は、Gitでは元に戻せません。`
        : `${list}をステージから外しました。ファイルの中身は変わっていません。`,
  );
}

const RESTORE = {
  "-S": "staged",
  "--staged": "staged",
  "-W": "worktree",
  "--worktree": "worktree",
  "-s": "source=",
  "--source": "source=",
};

export const restore: Command = (ctx, args) => {
  const { flags, values, rest, paths = [], unknown } = parse(args, RESTORE);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "restore", RESTORE, unknown);
  const names = [...rest, ...paths];
  if (names.length === 0)
    return failed(
      world,
      "fatal: you must specify path(s) to restore",
      "戻すファイルの名前を後ろに書きます。全部なら「git restore .」です。",
    );
  const source =
    values.source === undefined ? undefined : resolve(repo, values.source);
  if (values.source !== undefined && !source)
    return failed(
      world,
      `fatal: could not resolve ${values.source}`,
      `「${values.source}」というコミットが見つかりません。git log --onelineで番号を確かめます。`,
    );
  const staged = flags.has("staged");
  if (staged && !source && isUnborn(repo))
    return failed(
      world,
      "fatal: could not resolve HEAD",
      "まだコミットが無いので、戻す先がありません。ステージから外すには、「git rm --cached」を使います。",
    );
  return restoreFiles(ctx, names, {
    source,
    staged,
    work: !staged || flags.has("worktree"),
    exact: true,
  });
};

const RESET = {
  "--soft": "soft",
  "--mixed": "mixed",
  "--hard": "hard",
};

/** Gitが追いかけているファイルのうち、ステージと違うもの */
const unstagedLines = (
  ctx: Ctx,
  index: Tree,
  work: Tree,
  /** まだ直していない競合 */
  conflicts: Repo["conflicts"] = {},
) => {
  const lines = [
    ...compareTrees(index, work)
      .filter(({ path, kind }) => kind !== "new" && !conflicts[path])
      .map(({ path, kind }) => ({
        path,
        mark: kind === "deleted" ? "D" : "M",
      })),
    ...Object.keys(conflicts).map((path) => ({ path, mark: "U" })),
  ]
    .sort((a, b) => (a.path < b.path ? -1 : 1))
    .map(({ path, mark }) => `${mark}\t${shownPath(ctx, path)}`);
  return lines.length ? ["Unstaged changes after reset:", ...lines] : [];
};

export const reset: Command = (ctx, args) => {
  const { flags, rest, paths, unknown } = parse(args, RESET);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "reset", RESET, unknown);
  const first = rest[0];
  const named = first !== undefined ? resolve(repo, first) : undefined;
  const names = [...(named ? rest.slice(1) : rest), ...(paths ?? [])];
  const work = workOf(ctx);
  const mode = flags.has("hard")
    ? "hard"
    : flags.has("soft")
      ? "soft"
      : "mixed";

  if (names.length) {
    const target = named ? repo.commits[named].tree : headTree(repo);
    const known = [
      ...Object.keys(repo.index),
      ...Object.keys(repo.conflicts),
      ...Object.keys(target),
      ...Object.keys(work),
    ];
    const missing = names.find(
      (name) => !known.some(under(repoPath(ctx, name))),
    );
    if (missing !== undefined && !paths && !named)
      return badRevision(world, missing);
    if (mode !== "mixed")
      return failed(
        world,
        `fatal: Cannot do ${mode} reset with paths.`,
        "--hardと--softは、ファイルを指定しては使えません。ファイルの変更を捨てるなら、「git restore」です。",
      );
    const index: Record<string, string> = { ...repo.index };
    const conflicts = { ...repo.conflicts };
    for (const path of new Set(known))
      if (names.some((name) => under(repoPath(ctx, name))(path))) {
        if (target[path] === undefined) delete index[path];
        else index[path] = target[path];
        delete conflicts[path];
      }
    return done(
      save(ctx, { index, conflicts }),
      unstagedLines(ctx, index, work, conflicts),
      `${names.join("、")}をステージから外しました。ファイルの中身は変わっていません。`,
    );
  }

  const old = headHash(repo);
  if (!old) {
    if (first !== undefined) return badRevision(world, first);
    if (mode === "soft")
      return done(world, "", "戻す先のコミットがまだありません。");
    const kept = Object.fromEntries(
      Object.entries(work).filter(([path]) => repo.index[path] === undefined),
    );
    return mode === "hard"
      ? done(
          save(ctx, { index: {}, conflicts: {} }, kept),
          "",
          "ステージと、ステージに入れていたファイルを消しました。",
        )
      : done(
          save(ctx, { index: {}, conflicts: {} }),
          "",
          "ステージを空にしました。ファイルは残っています。",
        );
  }
  const hash = named ?? old;
  const target = repo.commits[hash].tree;
  if (mode === "soft" && (repo.pending || mustResolve(repo).length))
    return failed(
      world,
      "fatal: Cannot do a soft reset in the middle of a merge.",
      "マージの途中です。先に仕上げるか、git merge --abortでやめます。",
    );
  const patch: Partial<Repo> = {
    ...moveHead(repo, hash, `reset: moving to ${first ?? "HEAD"}`),
    origHead: old,
    ...(mode === "soft" ? {} : { index: target, conflicts: {}, pending: null }),
  };
  const where = `${short(hash)}（${subject(repo.commits[hash])}）`;
  if (mode === "hard") {
    const kept = Object.fromEntries(
      Object.entries(work).filter(
        ([path]) => repo.index[path] === undefined && !repo.conflicts[path],
      ),
    );
    return done(
      save(ctx, patch, { ...kept, ...target }),
      `HEAD is now at ${short(hash)} ${subject(repo.commits[hash])}`,
      `ブランチ、ステージ、ファイルの全部を、${where}に合わせました。記録していなかった変更は消えています。`,
    );
  }
  const next = save(ctx, patch);
  return done(
    next,
    mode === "soft" ? "" : unstagedLines(ctx, target, work),
    hash === old
      ? "ステージを、直前のコミットと同じに戻しました。ファイルの中身は変わっていません。"
      : mode === "soft"
        ? `ブランチの先だけを、${where}に戻しました。取り消したコミットの変更は、ステージに残っています。`
        : `ブランチの先とステージを、${where}に戻しました。取り消したコミットの変更は、ファイルに残っています。`,
  );
};

const REVERT = {
  "--no-edit": "no-edit",
  "--abort": "abort",
  "--continue": "continue",
};

export const revert: Command = (ctx, args) => {
  const { flags, rest, unknown } = parse(args, REVERT);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "revert", REVERT, unknown);
  if (flags.has("abort") || flags.has("continue")) {
    if (repo.pending?.kind !== "revert")
      return failed(
        world,
        [`error: no cherry-pick or revert in progress`, "fatal: revert failed"],
        "途中の取り消しはありません。",
      );
    if (flags.has("abort"))
      return abortPending(
        ctx,
        "取り消しをやめて、始める前の状態に戻しました。",
      );
  }
  const conflicted = mustResolve(repo);
  if (conflicted.length)
    return failed(
      world,
      [
        "error: Reverting is not possible because you have unmerged files.",
        "hint: Fix them up in the work tree, and then use 'git add/rm <file>'",
        "hint: as appropriate to mark resolution and make a commit.",
        "fatal: revert failed",
      ],
      `${conflicted.join("、")}の競合が残っています。直してgit addしてから、「git revert --continue」です。`,
    );
  const head = headCommit(repo);
  if (!flags.has("continue") && rest.length === 1) {
    const [name] = rest;
    if (!head || !resolve(repo, name))
      return failed(
        world,
        `fatal: bad revision '${name}'`,
        `「${name}」というコミットが見つかりません。git log --onelineで番号を確かめます。`,
      );
  }
  const person = identityOf(ctx);
  if (!person) return whoAreYou(ctx);
  const by = {
    author: person,
    authored: ctx.now,
    committer: person,
    committed: ctx.now,
  };
  if (flags.has("continue") && head) {
    const made = makeCommit({
      ...by,
      tree: repo.index,
      parents: [head.hash],
      message: repo.pending!.message,
    });
    return finish(ctx, made, repo.index, head.tree, {
      reflog: `revert: ${subject(made)}`,
      dated: true,
      text: "取り消しを、新しいコミットとして記録しました。",
    });
  }
  if (rest.length !== 1)
    return limited(
      world,
      "取り消すコミットの番号を、1つ書きます。「git revert HEAD」なら、いちばん新しいコミットを取り消します。",
    );
  const [name] = rest;
  const hash = resolve(repo, name);
  if (!hash || !head) return badRevision(world, name);
  const target = repo.commits[hash];
  if (target.parents.length > 1)
    return failed(
      world,
      [
        `error: commit ${hash} is a merge but no -m option was given.`,
        "fatal: revert failed",
      ],
      "マージのコミットは、どちらの親に戻すかを決めないと取り消せません。この端末では、マージの前のコミットを1つずつ取り消します。",
    );
  if (compareTrees(head.tree, repo.index).length)
    return failed(
      world,
      [
        "error: your local changes would be overwritten by revert.",
        "hint: commit your changes or stash them to proceed.",
        "fatal: revert failed",
      ],
      "ステージに、まだコミットしていない変更があります。先にコミットするか、git stashで脇に置きます。",
    );
  const title = subject(target);
  const again = /^Revert "(.*)"$/.exec(title);
  const message = `${
    again && !again[1].startsWith('Revert "')
      ? `Reapply "${again[1]}"`
      : `Revert "${title}"`
  }\n\nThis reverts commit ${hash}.`;
  const merged = mergeTrees(
    target.tree,
    head.tree,
    repo.commits[target.parents[0]]?.tree ?? EMPTY_TREE,
    {
      ours: "HEAD",
      theirs: target.parents.length
        ? `parent of ${short(hash)} (${title})`
        : "(empty tree)",
    },
  );
  const moved = carry(repo, workOf(ctx), merged.tree);
  const stopped = blockedByMerge(ctx, moved);
  if (stopped)
    return { ...stopped, output: `${stopped.output}\nfatal: revert failed` };
  const clashed = Object.keys(merged.conflicts);
  if (clashed.length) {
    const index = { ...moved.index };
    for (const path of clashed) delete index[path];
    return failed(
      save(
        ctx,
        {
          index,
          conflicts: merged.conflicts,
          pending: { kind: "revert", theirs: hash, message },
        },
        moved.work,
      ),
      [
        ...merged.messages,
        `error: could not revert ${short(hash)}... ${title}`,
        "hint: After resolving the conflicts, mark them with",
        'hint: "git add/rm <pathspec>", then run',
        'hint: "git revert --continue".',
        'hint: You can instead skip this commit with "git revert --skip".',
        'hint: To abort and get back to the state before "git revert",',
        'hint: run "git revert --abort".',
      ],
      `あとのコミットが同じところを変えているので、${clashed.join("、")}で競合しました。直してgit addし、「git revert --continue」で進めます。`,
    );
  }
  if (!compareTrees(head.tree, merged.tree).length)
    return limited(
      world,
      "取り消しても中身が変わらないコミットなので、新しいコミットは作られません。",
    );
  const made = makeCommit({
    ...by,
    tree: merged.tree,
    parents: [head.hash],
    message,
  });
  const result = finish(
    { ...ctx, world: save(ctx, {}, moved.work) },
    made,
    moved.index,
    head.tree,
    {
      reflog: `revert: ${subject(made)}`,
      // エディタを開かないときだけ、日時も出る
      dated: flags.has("no-edit"),
      text: `${short(hash)}の変更を打ち消す、新しいコミットを作りました。もとのコミットも履歴に残ります。`,
    },
  );
  return {
    ...result,
    output: [...merged.messages, result.output].join("\n"),
  };
};

/** 追いかけているファイルだけの、作業ツリーの中身 */
const trackedWork = (repo: Repo, work: Tree): Tree =>
  Object.fromEntries(
    Object.entries(work).filter(([path]) => repo.index[path] !== undefined),
  );

export const stash: Command = (ctx, args) => {
  const { repo, world } = ctx;
  const [verb = "push", ...more] = args;
  if (verb === "list")
    return done(
      world,
      repo.stashes.map(({ label }, i) => `stash@{${i}}: ${label}`),
      repo.stashes.length
        ? "脇に置いてある変更の一覧です。「git stash pop」で、いちばん上を戻します。"
        : "脇に置いてある変更はありません。",
    );
  if (!["push", "pop", "apply", "drop"].includes(verb) || more.length)
    return limited(
      world,
      "この端末で使えるのは、git stashと、その後ろにlist・pop・apply・dropを付けた形です。",
    );
  const head = headCommit(repo);
  if (verb === "push") {
    if (!head)
      return failed(
        world,
        "You do not have the initial commit yet",
        "まだコミットがありません。先に1つコミットします。",
      );
    const work = workOf(ctx);
    const tracked = trackedWork(repo, work);
    if (mustResolve(repo).length)
      return failed(
        world,
        mustResolve(repo).map((path) => `${path}: needs merge`),
        "競合しているファイルがあるので、脇に置けません。",
      );
    if (
      !compareTrees(head.tree, tracked).length &&
      !compareTrees(head.tree, repo.index).length
    )
      return done(
        world,
        "No local changes to save",
        "脇に置く変更はありません。まだaddしていない新しいファイルは、対象になりません。",
      );
    const person = identityOf(ctx);
    if (!person) return whoAreYou(ctx);
    const by = {
      author: person,
      authored: ctx.now,
      committer: person,
      committed: ctx.now,
    };
    const place = repo.detached ? "(no branch)" : repo.branch;
    const from = `on ${place}: ${short(head.hash)} ${subject(head)}`;
    const staged = makeCommit({
      ...by,
      tree: repo.index,
      parents: [head.hash],
      message: `index ${from}`,
    });
    const made = makeCommit(
      {
        ...by,
        tree: tracked,
        parents: [head.hash, staged.hash],
        message: `WIP ${from}`,
      },
      "",
    );
    const untouched = Object.fromEntries(
      Object.entries(work).filter(([path]) => repo.index[path] === undefined),
    );
    return done(
      save(
        ctx,
        {
          ...moveHead(repo, head.hash, "reset: moving to HEAD"),
          origHead: head.hash,
          index: head.tree,
          pending: null,
          stashes: [
            {
              hash: made.hash,
              label: `WIP ${from}`,
              base: head.hash,
              index: repo.index,
              work: tracked,
            },
            ...repo.stashes,
          ],
        },
        { ...untouched, ...head.tree },
      ),
      `Saved working directory and index state WIP ${from}`,
      "記録していない変更を脇に置き、直前のコミットの状態に戻しました。「git stash pop」で戻せます。",
    );
  }
  const [top, ...others] = repo.stashes;
  if (!top || !head)
    return failed(
      world,
      "No stash entries found.",
      "脇に置いた変更がありません。git stashで置いてから使います。",
    );
  const dropped = `Dropped refs/stash@{0} (${top.hash})`;
  if (verb === "drop")
    return done(
      save(ctx, { stashes: others }),
      dropped,
      "いちばん上の、脇に置いた変更を捨てました。",
    );
  const merged = mergeTrees(
    repo.commits[top.base].tree,
    headTree(repo),
    top.work,
    { ours: "Updated upstream", theirs: "Stashed changes" },
  );
  const work = workOf(ctx);
  const moved = carry(repo, work, merged.tree);
  if (moved.blocked.length)
    return failed(
      world,
      [
        "error: Your local changes to the following files would be overwritten by merge:",
        ...moved.blocked.map((path) => `\t${path}`),
        "Please commit your changes or stash them before you merge.",
        "Aborting",
        ...statusText(repo, statusOf(repo, work), (path) =>
          shownPath(ctx, path),
        ),
        ...(verb === "pop"
          ? ["The stash entry is kept in case you need it again."]
          : []),
      ],
      "同じファイルに、記録していない変更があります。先にコミットしてから戻します。",
    );
  const clashed = Object.keys(merged.conflicts);
  // 戻した変更は、ステージではなくファイルに入る。新しいファイルだけはステージに残る
  const index: Record<string, string> = { ...repo.index };
  for (const { path, kind } of compareTrees(
    repo.commits[top.base].tree,
    top.work,
  ))
    if (kind === "new" && !merged.conflicts[path]) index[path] = top.work[path];
  for (const path of clashed) delete index[path];
  const patch: Partial<Repo> = {
    index,
    conflicts: merged.conflicts,
    stashes: verb === "pop" && !clashed.length ? others : repo.stashes,
  };
  const next = save(ctx, patch, moved.work);
  const after = next.repos[ctx.root];
  const lines = [
    ...merged.messages,
    ...statusText(after, statusOf(after, moved.work), (path) =>
      shownPath(ctx, path),
    ),
  ];
  return clashed.length
    ? failed(
        next,
        [
          ...lines,
          ...(verb === "pop"
            ? ["The stash entry is kept in case you need it again."]
            : []),
        ],
        "脇に置いた変更と、いまの中身がぶつかりました。直してgit addします。",
      )
    : done(
        next,
        [...lines, ...(verb === "pop" ? [dropped] : [])],
        "脇に置いた変更を、ファイルに戻しました。",
      );
};
