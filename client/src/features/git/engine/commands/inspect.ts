// 見るだけのコマンド: log / show / diff / reflog
import { combinedPatch } from "../combined";
import { diffStat, fullEntry, hashWithRefs, oneline, patch } from "../format";
import { short } from "../objects";
import {
  EMPTY_TREE,
  headCommit,
  headHash,
  headTree,
  history,
  resolve,
} from "../repo";
import type { Commit, Repo, Tree } from "../types";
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
  if (paths)
    return limited(
      world,
      "この端末では、ファイルを指定したgit logは使えません。ファイルごとの変更は、「git log -p」で見られます。",
    );
  if (isUnborn(repo) && rest.length === 0 && !flags.has("all"))
    return failed(
      world,
      NO_COMMITS(repo),
      "このブランチには、まだコミットがありません。1つコミットすると、ここに出ます。",
    );
  const tips: string[] = [];
  const hidden: string[] = [];
  for (const name of rest) {
    const range = readRange(repo, name);
    if (!range) return badRevision(world, name);
    tips.push(...range.tips);
    hidden.push(...range.hidden);
  }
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
  const commits = history(repo.commits, tips, hidden).slice(0, limit);
  const short = flags.has("oneline");
  const entries = commits.map((commit) => {
    const head = short ? [oneline(repo, commit)] : fullEntry(repo, commit);
    if (commit.parents.length > 1) return head;
    const before = parentTree(repo, commit);
    const body = flags.has("patch")
      ? patch(before, commit.tree)
      : flags.has("stat")
        ? diffStat(before, commit.tree, { withModes: false })
        : [];
    return body.length ? [...head, ...(short ? [] : [""]), ...body] : head;
  });
  return done(
    world,
    entries.map((lines) => lines.join("\n")).join(short ? "\n" : "\n\n"),
    commits.length
      ? `新しい順に${commits.length}件。いちばん上が、いちばん新しいコミットです。`
      : "この範囲に、コミットはありません。",
  );
};

export const show: Command = (ctx, args) => {
  const SHOW = { "--stat": "stat", "--oneline": "oneline" };
  const { flags, rest, unknown } = parse(args, SHOW);
  const { repo, world } = ctx;
  if (unknown) return unsupportedOption(world, "show", SHOW, unknown);
  if (rest.length === 0 && isUnborn(repo))
    return failed(
      world,
      NO_COMMITS(repo),
      "このブランチには、まだコミットがありません。",
    );
  const name = rest[0] ?? "HEAD";
  const hash = resolve(repo, name);
  if (!hash) return badRevision(world, name);
  const commit = repo.commits[hash];
  const before = parentTree(repo, commit);
  const head = flags.has("oneline")
    ? [oneline(repo, commit)]
    : [...fullEntry(repo, commit), ""];
  const body =
    commit.parents.length > 1 && !flags.has("stat")
      ? []
      : flags.has("stat")
        ? diffStat(before, commit.tree, { withModes: false })
        : patch(before, commit.tree);
  return done(
    world,
    [...head, ...body],
    commit.parents.length > 1
      ? "マージのコミットです。それぞれの変更は、もとのコミットに記録されています。"
      : `コミット${short(hash)}で変わったところです。+が増えた行、-が消えた行です。`,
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
    const range = names[0].split("..");
    const hashes = range.map((name) => resolve(repo, name || "HEAD"));
    if (!hashes.every((hash) => hash !== undefined)) break;
    revisions.push(...hashes);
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
  if (flags.has("stat"))
    return done(
      world,
      diffStat(pick(sides.before), pick(sides.after), { withModes: false }),
      sides.text,
    );
  const lines = [
    ...(plain
      ? conflicted.flatMap((path) =>
          staged
            ? [`* Unmerged path ${path}`]
            : combinedPatch(path, repo.conflicts[path], work[path] ?? ""),
        )
      : []),
    ...patch(sides.before, sides.after, plain ? free : wanted),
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
