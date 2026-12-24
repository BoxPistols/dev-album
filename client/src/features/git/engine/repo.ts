import { ignored } from "./ignore";
export { ignored };
import type { Commit, Commits, Repo, Tree, World } from "./types";

export const EMPTY_REPO: Repo = {
  commits: {},
  branch: "main",
  detached: null,
  branches: {},
  tracking: {},
  remoteHead: null,
  remotes: {},
  upstream: {},
  index: {},
  conflicts: {},
  pending: null,
  origHead: null,
  stashes: [],
  reflog: [],
  config: {},
  previous: null,
};

export const EMPTY_TREE: Tree = {};

/** いま見ているコミットの番号。まだコミットが無ければundefined */
export const headHash = (repo: Repo): string | undefined =>
  repo.detached ?? repo.branches[repo.branch];

export function headCommit(repo: Repo): Commit | undefined {
  const hash = headHash(repo);
  return hash === undefined ? undefined : repo.commits[hash];
}

export const headTree = (repo: Repo): Tree =>
  headCommit(repo)?.tree ?? EMPTY_TREE;

/** そのコミットから親をたどって届く、すべてのコミット */
export function ancestors(commits: Commits, from: readonly string[]) {
  const seen = new Set<string>();
  const queue = [...from];
  while (queue.length > 0) {
    const hash = queue.pop()!;
    if (seen.has(hash)) continue;
    seen.add(hash);
    queue.push(...commits[hash].parents);
  }
  return seen;
}

export const isAncestor = (commits: Commits, old: string, tip: string) =>
  ancestors(commits, [tip]).has(old);

/** 2つのコミットの、いちばん近い共通の祖先 */
export function mergeBase(
  commits: Commits,
  a: string,
  b: string,
): string | undefined {
  const mine = ancestors(commits, [a]);
  const shared = [...ancestors(commits, [b])].filter((hash) => mine.has(hash));
  return shared.find(
    (hash) =>
      !shared.some(
        (other) => other !== hash && isAncestor(commits, hash, other),
      ),
  );
}

/**
 * 新しい順に並べたコミット。git logの既定の順番。
 * wantedを渡すと、そのファイルを変えたコミットだけにする
 */
export function history(
  commits: Commits,
  tips: readonly string[],
  exclude: readonly string[] = [],
  wanted?: (path: string) => boolean,
): Commit[] {
  const hidden = ancestors(commits, exclude);
  const seen = new Set<string>();
  const queue: Commit[] = [];
  const push = (hash: string) => {
    if (seen.has(hash) || hidden.has(hash)) return;
    seen.add(hash);
    const commit = commits[hash];
    const at = queue.findIndex(
      (other) => other.committed.seconds < commit.committed.seconds,
    );
    queue.splice(at < 0 ? queue.length : at, 0, commit);
  };
  tips.forEach(push);
  const listed: Commit[] = [];
  while (queue.length > 0) {
    const commit = queue.shift()!;
    if (wanted) {
      const isSame = (before: Tree) =>
        !compareTrees(before, commit.tree).some(({ path }) => wanted(path));
      // 同じ中身の親があるときは、変えたのはその先にいる誰か。ほかの親はたどらない
      const twin = commit.parents.find((hash) => isSame(commits[hash].tree));
      if (twin !== undefined) {
        push(twin);
        continue;
      }
      if (commit.parents.length === 0 && isSame(EMPTY_TREE)) continue;
    }
    listed.push(commit);
    commit.parents.forEach(push);
  }
  return listed;
}

export interface Distance {
  ahead: number;
  behind: number;
}

export function distance(
  commits: Commits,
  mine: string,
  other: string,
): Distance {
  const a = ancestors(commits, [mine]);
  const b = ancestors(commits, [other]);
  return {
    ahead: [...a].filter((hash) => !b.has(hash)).length,
    behind: [...b].filter((hash) => !a.has(hash)).length,
  };
}

/** ブランチが追いかけている、手元に控えたリモートの位置（origin/mainなど） */
export function upstreamOf(repo: Repo, branch = repo.branch) {
  const upstream = repo.upstream[branch];
  if (!upstream) return undefined;
  const name = `${upstream.remote}/${upstream.branch}`;
  return { ...upstream, name, hash: repo.tracking[name] };
}

/** リポジトリの根より下にあるファイル */
export function workTree(world: World, root: string): Tree {
  const prefix = `${root}/`;
  return Object.fromEntries(
    Object.entries(world.files)
      .filter(([path]) => path.startsWith(prefix))
      .map(([path, content]) => [path.slice(prefix.length), content]),
  );
}

/** リポジトリの根より下のファイルを、treeの中身に置き換える */
export function withWorkTree(world: World, root: string, tree: Tree): World {
  const prefix = `${root}/`;
  const files = Object.fromEntries(
    Object.entries(world.files).filter(([path]) => !path.startsWith(prefix)),
  );
  for (const [path, content] of Object.entries(tree))
    files[prefix + path] = content;
  return { ...world, files };
}

/** いまいるフォルダから上へたどって見つかる、リポジトリの根 */
export function findRoot(world: World, from = world.cwd): string | undefined {
  for (let dir = from; dir; dir = dir.slice(0, dir.lastIndexOf("/")))
    if (world.repos[dir]) return dir;
  return undefined;
}

/** ブランチを離れているときの呼び方（「at 1a2b3c4」や「from origin/main」） */
export function detachedPlace(repo: Repo): string {
  const left = repo.reflog.find(({ text }) => text.startsWith("checkout: "));
  if (!left) return `at ${repo.detached?.slice(0, 7)}`;
  const name = left.text.slice(left.text.lastIndexOf(" ") + 1);
  const ref =
    repo.tracking[name] === left.hash ||
    (name === "ORIG_HEAD" && repo.origHead === left.hash)
      ? name
      : repo.branches[name] === left.hash
        ? `refs/heads/${name}`
        : left.hash.slice(0, 7);
  return `${repo.detached === left.hash ? "at" : "from"} ${ref}`;
}

export type ChangeKind = "new" | "modified" | "deleted";

export interface FileChange {
  path: string;
  kind: ChangeKind;
}

/** 2つの中身の違いを、ファイルごとに並べる */
export function compareTrees(before: Tree, after: Tree): FileChange[] {
  const paths = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...paths].sort().flatMap((path): FileChange[] => {
    if (before[path] === after[path]) return [];
    const kind =
      before[path] === undefined
        ? "new"
        : after[path] === undefined
          ? "deleted"
          : "modified";
    return [{ path, kind }];
  });
}

export interface Status {
  staged: FileChange[];
  unstaged: FileChange[];
  conflicted: string[];
  /** まだgitが追いかけていないファイル */
  untracked: string[];
}

export function statusOf(repo: Repo, work: Tree): Status {
  const conflicted = Object.keys(repo.conflicts).sort();
  const free = ({ path }: FileChange) => !repo.conflicts[path];
  const known = (path: string) =>
    repo.index[path] !== undefined || repo.conflicts[path] !== undefined;
  const isIgnored = ignored(work[".gitignore"]);
  return {
    staged: compareTrees(headTree(repo), repo.index).filter(free),
    unstaged: compareTrees(repo.index, work).filter(
      (change) => change.kind !== "new" && free(change),
    ),
    conflicted,
    untracked: Object.keys(work)
      .filter((path) => !known(path) && !isIgnored(path))
      .sort(),
  };
}

/** HEAD~1やブランチの名前、番号の先頭などが指すコミット */
export function resolve(repo: Repo, text: string): string | undefined {
  const match = /^(.*?)((?:[~^]\d*)*)$/.exec(text);
  if (!match) return undefined;
  let hash = resolveName(repo, match[1]);
  for (const [, kind, digits] of match[2].matchAll(/([~^])(\d*)/g)) {
    const count = digits === "" ? 1 : Number(digits);
    if (kind === "~")
      for (let i = 0; i < count && hash; i++)
        hash = repo.commits[hash].parents[0];
    else if (hash && count > 0) hash = repo.commits[hash].parents[count - 1];
  }
  return hash;
}

function resolveName(repo: Repo, name: string): string | undefined {
  if (name === "HEAD" || name === "@") return headHash(repo);
  if (name === "ORIG_HEAD") return repo.origHead ?? undefined;
  if (name === "MERGE_HEAD" && repo.pending?.kind === "merge")
    return repo.pending.theirs;
  const step = /^(?:HEAD|@)@\{(\d+)\}$/.exec(name);
  if (step) return repo.reflog[Number(step[1])]?.hash;
  const ref =
    repo.branches[name.replace(/^(refs\/)?heads\//, "")] ??
    repo.tracking[name.replace(/^(refs\/)?remotes\//, "")];
  if (ref) return ref;
  if (repo.remotes[name] && repo.remoteHead)
    return repo.tracking[repo.remoteHead];
  if (!/^[0-9a-f]{4,40}$/.test(name)) return undefined;
  const found = Object.keys(repo.commits).filter((hash) =>
    hash.startsWith(name),
  );
  return found.length === 1 ? found[0] : undefined;
}

/** コミットの後ろに付く (HEAD -> main, origin/main) */
export function decorations(repo: Repo, hash: string): string[] {
  const head = headHash(repo) === hash;
  const at = (refs: Readonly<Record<string, string>>) =>
    Object.keys(refs)
      .filter((name) => refs[name] === hash)
      .sort()
      .reverse();
  const remote = at(repo.tracking);
  if (repo.remoteHead && repo.tracking[repo.remoteHead] === hash) {
    const name = `${repo.remoteHead.split("/")[0]}/HEAD`;
    remote.push(name);
    remote.sort().reverse();
  }
  const local = at(repo.branches).filter(
    (name) => !(head && !repo.detached && name === repo.branch),
  );
  const first = !head
    ? []
    : [repo.detached ? "HEAD" : `HEAD -> ${repo.branch}`];
  return [...first, ...remote, ...local];
}
