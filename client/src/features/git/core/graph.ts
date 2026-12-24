// コミットの履歴を、枝分かれの図の行に直す。
import { short, subject } from "../engine/objects";
import { ancestors, headHash } from "../engine/repo";
import type { Commit, Repo } from "../engine/types";

/** 図の1本の線。上の端か下の端の、どの列を通るか */
export interface GraphRow {
  hash: string;
  short: string;
  subject: string;
  /** このコミットの丸がある列 */
  lane: number;
  /** 上から丸へ入ってくる線の列 */
  from: number[];
  /** 丸から下へ出ていく線の列 */
  to: number[];
  /** 丸に触れずに、上から下へ通り過ぎる線の列 */
  passing: number[];
  /** いま見ているコミット */
  isHead: boolean;
  refs: Ref[];
}

export interface Ref {
  name: string;
  kind: "current" | "branch" | "remote" | "detached";
}

export interface Graph {
  rows: GraphRow[];
  lanes: number;
}

/** 子を必ず親より上に置いた、新しい順の並び */
function childrenFirst(commits: readonly Commit[]): Commit[] {
  const waiting = new Map(commits.map((commit) => [commit.hash, 0]));
  for (const { parents } of commits)
    for (const parent of parents)
      waiting.set(parent, (waiting.get(parent) ?? 0) + 1);
  const rest = [...commits];
  const listed: Commit[] = [];
  while (rest.length > 0) {
    let best = -1;
    rest.forEach((commit, i) => {
      if (waiting.get(commit.hash) !== 0) return;
      if (best < 0 || commit.committed.seconds > rest[best].committed.seconds)
        best = i;
    });
    const [commit] = rest.splice(best, 1);
    listed.push(commit);
    for (const parent of commit.parents)
      waiting.set(parent, waiting.get(parent)! - 1);
  }
  return listed;
}

function refsAt(repo: Repo, hash: string): Ref[] {
  const refs: Ref[] = [];
  if (repo.detached === hash) refs.push({ name: "HEAD", kind: "detached" });
  for (const [name, tip] of Object.entries(repo.branches)) {
    if (tip !== hash) continue;
    if (!repo.detached && name === repo.branch)
      refs.unshift({ name, kind: "current" });
    else refs.push({ name, kind: "branch" });
  }
  for (const [name, tip] of Object.entries(repo.tracking))
    if (tip === hash) refs.push({ name, kind: "remote" });
  return refs;
}

export function graphOf(repo: Repo): Graph {
  const head = headHash(repo);
  const tips = [
    ...Object.values(repo.branches),
    ...Object.values(repo.tracking),
    ...(repo.detached ? [repo.detached] : []),
  ];
  const commits = childrenFirst(
    [...ancestors(repo.commits, tips)].map((hash) => repo.commits[hash]),
  );
  // 列ごとに、次に来るのを待っているコミット。mainをいつも左端に置く
  const trunk = repo.branches.main ?? repo.branches[repo.branch];
  const lanes: (string | null)[] = trunk ? [trunk] : [];
  /** 上の行から線が届いている列 */
  let drawn = new Set<number>();
  let widest = 1;

  const rows = commits.map((commit): GraphRow => {
    const { hash, parents } = commit;
    let lane = lanes.indexOf(hash);
    if (lane < 0) {
      const free = lanes.indexOf(null);
      lane = free < 0 ? lanes.length : free;
    }
    const from = lanes.flatMap((expected, i) =>
      expected === hash && drawn.has(i) ? [i] : [],
    );
    const passing = lanes.flatMap((expected, i) =>
      expected !== null && expected !== hash && drawn.has(i) ? [i] : [],
    );
    lanes.forEach((expected, i) => {
      if (expected === hash) lanes[i] = null;
    });
    if (lane === lanes.length) lanes.push(null);
    const to = parents.map((parent, i) => {
      if (i === 0) {
        lanes[lane] = parent;
        return lane;
      }
      const known = lanes.indexOf(parent);
      if (known >= 0) return known;
      const free = lanes.indexOf(null);
      const next = free < 0 ? lanes.length : free;
      lanes[next] = parent;
      return next;
    });
    drawn = new Set([...passing, ...to]);
    while (lanes.length > 0 && lanes.at(-1) === null) lanes.pop();
    widest = Math.max(widest, lane + 1, ...[...drawn].map((i) => i + 1));
    return {
      hash,
      short: short(hash),
      subject: subject(commit),
      lane,
      from,
      to,
      passing,
      isHead: hash === head,
      refs: refsAt(repo, hash),
    };
  });
  return { rows, lanes: widest };
}
