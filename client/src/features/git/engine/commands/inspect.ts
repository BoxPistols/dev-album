// 見るだけのコマンド: log / show / diff / reflog
import { combinedPatch } from "../combined";
import { diffStat, fullEntry, hashWithRefs, oneline, patch } from "../format";
import { short } from "../objects";
import {
  compareTrees,
  EMPTY_TREE,
  headCommit,
  headHash,
  headTree,
  history,
  mergeBase,
  resolve,
} from "../repo";
import type { Commit, Repo, Result, Tree } from "../types";
import {
  badRevision,
  done,
  failed,
  isUnborn,
  limited,
  parse,
  repoPath,
  under,
  unsupportedOption,
  workOf,
  type Command,
  type Ctx,
} from "./base";

const LOG = {
  "--oneline": "oneline",
  "-n": "count=",
  "--max-count": "count=",
  "--all": "all",
  "-p": "patch",
  "--patch": "patch",
  "--stat": "stat",
};

const NO_COMMITS = (repo: Repo) =>
  `fatal: your current branch '${repo.branch}' does not have any commits yet`;

const parentTree = (repo: Repo, commit: Commit): Tree =>
  repo.commits[commit.parents[0]]?.tree ?? EMPTY_TREE;

/** a..bの形も含めて、どこからどこまでを見るか */
function readRange(repo: Repo, text: string) {
  const [from, to] = text.split("..");
  if (to === undefined) {
    const tip = resolve(repo, text);
    return tip && { tips: [tip], hidden: [] as string[] };
  }
  const start = resolve(repo, from || "HEAD");
  const end = resolve(repo, to || "HEAD");
  return start && end && { tips: [end], hidden: [start] };
}

const wantedBy = (targets: readonly string[]) => (path: string) =>
  targets.length === 0 || targets.some((target) => under(target)(path));

const only = (tree: Tree, wanted: (path: string) => boolean): Tree =>
  Object.fromEntries(Object.entries(tree).filter(([path]) => wanted(path)));

/** いま、その名前のファイルかフォルダがある */
const isKnownFile = (ctx: Ctx, name: string): boolean =>
  Object.keys(workOf(ctx)).some(under(repoPath(ctx, name)));

export const log: Command = (ctx, args) => {
  // -3は、-n 3と同じ
  const spread = args.flatMap((arg) =>
    /^-\d+$/.test(arg) ? ["-n", arg.slice(1)] : [arg],
  );
  const { flags, values, rest, paths, unknown } = parse(spread, LOG);
  const { repo, world } = ctx;
  if (unknown === "--graph")
    return limited(
      world,
      "この端末では、git logの--graphは使えません。枝分かれの形は、端末の横の「コミットの履歴」の図で見られます。",
    );
  if (unknown) return unsupportedOption(world, "log", LOG, unknown);
  const tips: string[] = [];
  const hidden: string[] = [];
  const names = [...rest];
  while (names.length > 0) {
    if (names[0].includes("..."))
      return limited(
        world,
        "この端末では、「...」を使ったgit logは使えません。片方にだけあるコミットは、「git log main..HEAD」の形で見られます。",
      );
    const range = readRange(repo, names[0]);
    if (!range) break;
    tips.push(...range.tips);
    hidden.push(...range.hidden);
    names.shift();
  }
  // 場所の後ろは、ファイルの名前
  const strange = names.find((name) => !isKnownFile(ctx, name));
  if (strange !== undefined) return badRevision(world, strange);
  if (isUnborn(repo) && tips.length === 0 && !flags.has("all"))
    return failed(
      world,
      NO_COMMITS(repo),
      "このブランチには、まだコミットがありません。1つコミットすると、ここに出ます。",
    );
  const targets = [...names, ...(paths ?? [])].map((name) =>
    repoPath(ctx, name),
  );
  const wanted = wantedBy(targets);
  if (flags.has("all"))
    tips.push(
      ...Object.values(repo.branches),
      ...Object.values(repo.tracking),
      ...(repo.detached ? [repo.detached] : []),
    );
  if (flags.has("all") && tips.length === 0)
    return done(world, "", "どのブランチにも、まだコミットがありません。");
  if (tips.length === 0) tips.push(headHash(repo)!);
  const limit = values.count === undefined ? Infinity : Number(values.count);
  if (Number.isNaN(limit))
    return failed(
      world,
      `fatal: '${values.count}': not an integer`,
      "件数は数字で書きます。「git log -n 3」の形です。",
    );
  const commits = history(
    repo.commits,
    tips,
    hidden,
    targets.length ? wanted : undefined,
  ).slice(0, limit);
  const short = flags.has("oneline");
  const entries = commits.map((commit) => {
    const head = short ? [oneline(repo, commit)] : fullEntry(repo, commit);
    if (commit.parents.length > 1) return head;
    const before = parentTree(repo, commit);
    const body = flags.has("patch")
      ? patch(before, commit.tree, wanted)
      : flags.has("stat")
        ? diffStat(only(before, wanted), only(commit.tree, wanted), {
            withModes: false,
          })
        : [];
    return body.length ? [...head, ...(short ? [] : [""]), ...body] : head;
  });
  return done(
    world,
    entries.map((lines) => lines.join("\n")).join(short ? "\n" : "\n\n"),
    !commits.length
      ? "この範囲に、コミットはありません。"
      : targets.length
        ? `${[...names, ...(paths ?? [])].join("、")}を変えたコミットが、新しい順に${commits.length}件あります。`
        : `新しい順に${commits.length}件。いちばん上が、いちばん新しいコミットです。`,
  );
};

/** マージのコミットで、どちらの親とも違う中身になったファイルの差分 */
const mergePatch = (
  repo: Repo,
  { parents, tree }: Commit,
  wanted: (path: string) => boolean,
): string[] => {
  const [ours, theirs] = parents.map((hash) => repo.commits[hash].tree);
  return Object.keys(tree)
    .filter(
      (path) =>
        wanted(path) &&
        tree[path] !== ours[path] &&
        tree[path] !== theirs[path],
    )
    .sort()
    .flatMap((path) =>
      combinedPatch(
        path,
        { ours: ours[path], theirs: theirs[path] },
        tree[path],
        true,
      ),
    );
};

/** HEAD~1:README.mdの形で、そのコミットの時点のファイルの中身を出す */
function showFile(ctx: Ctx, name: string): Result {
  const { repo, world } = ctx;
  const at = name.indexOf(":");
  const [place, path] = [name.slice(0, at), name.slice(at + 1)];
  if (!place || !path)
    return limited(
      world,
      "この端末では、「git show HEAD:README.md」のように、コミットとファイルの名前の両方を書きます。",
    );
  const hash = resolve(repo, place);
  if (!hash)
    return failed(
      world,
      `fatal: invalid object name '${place}'.`,
      `「${place}」というコミットもブランチも見つかりません。git log --onelineで番号を確かめます。`,
    );
  const { tree } = repo.commits[hash];
  const content = tree[path];
  if (content !== undefined)
    return done(
      world,
      content.replace(/\n$/, ""),
      `コミット${short(hash)}の時点の、${path}の中身です。`,
    );
  if (Object.keys(tree).some(under(path.replace(/\/$/, ""))))
    return limited(
      world,
      "この端末では、git showにフォルダは指定できません。ファイルの名前まで書きます。",
    );
  return failed(
    world,
    workOf(ctx)[path] === undefined
      ? `fatal: path '${path}' does not exist in '${place}'`
      : `fatal: path '${path}' exists on disk, but not in '${place}'`,
    `そのコミットの時点に、「${path}」はありません。`,
  );
}

export const show: Command = (ctx, args) => {
  const SHOW = { "--stat": "stat", "--oneline": "oneline" };
  const { flags, rest, paths = [], unknown } = parse(args, SHOW);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "show", SHOW, unknown);
  if (rest[0]?.includes(":")) return showFile(ctx, rest[0]);
  // 場所を書かなければ、いま見ているコミット
  const given = rest[0] === undefined ? undefined : resolve(repo, rest[0]);
  const hash = given ?? headHash(repo);
  const names = given ? rest.slice(1) : rest;
  const strange = names.find((name) => !isKnownFile(ctx, name));
  if (strange !== undefined) return badRevision(world, strange);
  if (!hash)
    return failed(
      world,
      NO_COMMITS(repo),
      "このブランチには、まだコミットがありません。",
    );
  const wanted = wantedBy(
    [...names, ...paths].map((name) => repoPath(ctx, name)),
  );
  const commit = repo.commits[hash];
  const before = parentTree(repo, commit);
  const head = flags.has("oneline")
    ? [oneline(repo, commit)]
    : [...fullEntry(repo, commit), ""];
  const isMerge = commit.parents.length > 1;
  const body = flags.has("stat")
    ? diffStat(only(before, wanted), only(commit.tree, wanted), {
        withModes: false,
      })
    : isMerge
      ? mergePatch(repo, commit, wanted)
      : patch(before, commit.tree, wanted);
  if (body.length === 0 && names.length + paths.length > 0)
    return done(
      world,
      "",
      `コミット${short(hash)}は、${[...names, ...paths].join("、")}を変えていません。`,
    );
  return done(
    world,
    [...head, ...body],
    !isMerge
      ? `コミット${short(hash)}で変わったところです。+が増えた行、-が消えた行です。`
      : body.length
        ? "マージのコミットです。出ているのは、合わせるときに、どちらのブランチとも違う形に直したところです。"
        : "マージのコミットです。それぞれの変更は、もとのコミットに記録されています。",
  );
};

const DIFF = {
  "--staged": "staged",
  "--cached": "staged",
  "--stat": "stat",
};

interface Sides {
  before: Tree;
  after: Tree;
  text: string;
}

function sidesOf(ctx: Ctx, revisions: string[], staged: boolean): Sides {
  const { repo } = ctx;
  const treeOf = (hash: string) => repo.commits[hash].tree;
  // Gitが追いかけていないファイルは、git diffには出ない
  const work = Object.fromEntries(
    Object.entries(workOf(ctx)).filter(
      ([path]) => repo.index[path] !== undefined || repo.conflicts[path],
    ),
  );
  if (revisions.length === 2)
    return {
      before: treeOf(revisions[0]),
      after: treeOf(revisions[1]),
      text: "2つのコミットの違いです。",
    };
  if (staged)
    return {
      before: revisions[0] ? treeOf(revisions[0]) : headTree(repo),
      after: repo.index,
      text: "ステージの中身と、直前のコミットの違いです。次のコミットに入るのは、この変更です。",
    };
  if (revisions.length === 1)
    return {
      before: treeOf(revisions[0]),
      after: work,
      text: "そのコミットと、いまのファイルの違いです。",
    };
  return {
    before: repo.index,
    after: work,
    text: "いまのファイルと、ステージの違いです。+が増えた行、-が消えた行です。",
  };
}

export const diff: Command = (ctx, args) => {
  const { flags, rest, paths = [], unknown } = parse(args, DIFF);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "diff", DIFF, unknown);
  const work = workOf(ctx);
  const names = [...rest];
  const revisions: string[] = [];
  while (names.length > 0) {
    const isForked = names[0].includes("...");
    const range = names[0].split(isForked ? "..." : "..");
    const hashes = range.map((name) => resolve(repo, name || "HEAD"));
    if (!hashes.every((hash) => hash !== undefined)) break;
    // a...bは、枝分かれしたところからbまでの違い
    if (isForked)
      revisions.push(
        mergeBase(repo.commits, hashes[0], hashes[1]) ?? hashes[0],
        hashes[1],
      );
    else revisions.push(...hashes);
    names.shift();
  }
  const known = [
    ...Object.keys(work),
    ...Object.keys(repo.index),
    ...Object.keys(repo.conflicts),
  ];
  const missing = names.find((name) => {
    const target = repoPath(ctx, name);
    return target !== "" && !known.some(under(target));
  });
  if (missing !== undefined) return badRevision(world, missing);
  const targets = [...names, ...paths].map((name) => repoPath(ctx, name));
  const wanted = (path: string) =>
    targets.length === 0 || targets.some((target) => under(target)(path));

  const staged = flags.has("staged");
  const sides = sidesOf(ctx, revisions, staged);
  const conflicted = Object.keys(repo.conflicts).filter(wanted).sort();
  const free = (path: string) => wanted(path) && !repo.conflicts[path];
  const pick = (tree: Tree) =>
    Object.fromEntries(Object.entries(tree).filter(([path]) => free(path)));
  const plain = revisions.length === 0;
  if (flags.has("stat")) {
    if (plain && conflicted.length)
      return limited(
        world,
        "この端末では、競合しているあいだのgit diff --statは使えません。--statを外すと、競合した行が見られます。",
      );
    return done(
      world,
      diffStat(pick(sides.before), pick(sides.after), { withModes: false }),
      sides.text,
    );
  }
  /** 片方で消されたファイルは、並べて比べられない。残っている側との差だけを出す */
  const lone = (path: string) =>
    repo.conflicts[path].ours === undefined ||
    repo.conflicts[path].theirs === undefined;
  const unmerged = (path: string) => {
    const { ours } = repo.conflicts[path];
    return [
      `* Unmerged path ${path}`,
      ...(ours === undefined || staged
        ? []
        : patch(
            { [path]: ours },
            only(work, (other) => other === path),
          )),
    ];
  };
  const apart = plain ? conflicted.filter((path) => staged || lone(path)) : [];
  const together = plain && !staged ? conflicted.filter((p) => !lone(p)) : [];
  const lines = [
    ...together.flatMap((path) =>
      combinedPatch(path, repo.conflicts[path], work[path] ?? ""),
    ),
    ...compareTrees(sides.before, sides.after)
      .map(({ path }) => path)
      .filter(plain ? free : wanted)
      .concat(apart)
      .sort()
      .flatMap((path) =>
        apart.includes(path)
          ? unmerged(path)
          : patch(sides.before, sides.after, (other) => other === path),
      ),
  ];
  if (lines.length === 0)
    return done(
      world,
      "",
      staged
        ? "ステージに、記録を待っている変更はありません。"
        : headCommit(repo) && Object.keys(repo.index).length
          ? "違いはありません。ステージに入れた変更は、「git diff --staged」で見られます。"
          : "比べるものがありません。Gitがまだ追いかけていないファイルは、git diffには出ません。",
    );
  return done(
    world,
    lines,
    conflicted.length && plain
      ? "競合しているファイルの違いです。左の1列目が自分の側、2列目が相手の側と比べた印です。"
      : sides.text,
  );
};

export const reflog: Command = (ctx, args) => {
  const { repo, world } = ctx;
  if (args.length > 0 && args[0] !== "show")
    return limited(world, "この端末では、git reflogだけが使えます。");
  if (isUnborn(repo) && repo.reflog.length === 0)
    return failed(
      world,
      NO_COMMITS(repo),
      "このブランチには、まだコミットがありません。",
    );
  return done(
    world,
    repo.reflog.flatMap(({ hash, text }, i) =>
      text ? [`${hashWithRefs(repo, hash)} HEAD@{${i}}: ${text}`] : [],
    ),
    "手元で見ていた場所の記録です。取り消したコミットの番号も、ここから見つかります。",
  );
};
