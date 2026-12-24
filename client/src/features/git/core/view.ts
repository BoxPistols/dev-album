// 端末の中の世界を、横に出す図の中身に直す。
import { serverAt, slugOf } from "../engine/github";
import { ignored } from "../engine/ignore";
import { short, subject } from "../engine/objects";
import {
  findRoot,
  headHash,
  history,
  statusOf,
  workTree,
  type ChangeKind,
} from "../engine/repo";
import type { Server, World } from "../engine/types";
import { graphOf, type Graph } from "./graph";

export type FileState =
  | "outside"
  | "untracked"
  | "ignored"
  | "modified"
  | "deleted"
  | "conflict"
  | "staged"
  | "recorded";

export interface FileRow {
  path: string;
  state: FileState;
}

export interface RemoteCommit {
  hash: string;
  short: string;
  subject: string;
  /** 手元にもあるコミットか */
  isLocal: boolean;
}

export interface RemoteView {
  slug: string;
  /** 手元のリポジトリの、つなぎ先になっているか */
  isLinked: boolean;
  branches: { name: string; commits: RemoteCommit[]; more: number }[];
}

export interface View {
  /** 図に出しているフォルダ（絶対パス） */
  root: string;
  isRepo: boolean;
  /** いまいるブランチ。離れているときはnull */
  branch: string | null;
  isMerging: boolean;
  files: FileRow[];
  staged: { path: string; kind: ChangeKind }[];
  graph: Graph;
  remote: RemoteView | null;
}

const SHOWN_COMMITS = 3;

/** 変わったファイルを上に、記録の対象外を最後に並べる。狭い枠でも、書き換えた結果が見える */
const orderOf = (state: FileState): number =>
  state === "ignored" ? 2 : state === "recorded" ? 1 : 0;

function remoteOf(
  slug: string,
  server: Server,
  isLinked: boolean,
  isLocal: (hash: string) => boolean,
): RemoteView {
  return {
    slug,
    isLinked,
    branches: Object.keys(server.branches)
      .sort(
        (a, b) =>
          Number(b === "main") - Number(a === "main") || (a < b ? -1 : 1),
      )
      .map((name) => {
        const commits = history(server.commits, [server.branches[name]]);
        return {
          name,
          commits: commits.slice(0, SHOWN_COMMITS).map((commit) => ({
            hash: commit.hash,
            short: short(commit.hash),
            subject: subject(commit),
            isLocal: isLocal(commit.hash),
          })),
          more: Math.max(0, commits.length - SHOWN_COMMITS),
        };
      }),
  };
}

export function viewOf(world: World): View {
  const root = findRoot(world);
  const repo = root === undefined ? undefined : world.repos[root];
  const url = repo?.remotes.origin;
  const linked = url === undefined ? undefined : serverAt(world, url);
  const slug = linked && url ? slugOf(url)! : Object.keys(world.servers)[0];
  const remote =
    slug === undefined
      ? null
      : remoteOf(
          slug,
          world.servers[slug],
          linked !== undefined,
          (hash) => repo?.commits[hash] !== undefined,
        );
  const place = root ?? world.cwd;
  const work = workTree(world, place);
  if (!repo)
    return {
      root: place,
      isRepo: false,
      branch: null,
      isMerging: false,
      files: Object.keys(work)
        .sort()
        .map((path) => ({ path, state: "outside" })),
      staged: [],
      graph: { rows: [], lanes: 1 },
      remote,
    };

  const status = statusOf(repo, work);
  const isIgnored = ignored(work[".gitignore"]);
  const changed = new Map(
    status.unstaged.map(({ path, kind }) => [path, kind]),
  );
  const staged = new Set(status.staged.map(({ path }) => path));
  const untracked = new Set(status.untracked);
  const stateOf = (path: string): FileState => {
    if (repo.conflicts[path]) return "conflict";
    const kind = changed.get(path);
    if (kind) return kind === "deleted" ? "deleted" : "modified";
    if (untracked.has(path)) return "untracked";
    if (repo.index[path] === undefined && isIgnored(path)) return "ignored";
    return staged.has(path) ? "staged" : "recorded";
  };
  return {
    root: place,
    isRepo: true,
    branch: repo.detached ? null : repo.branch,
    isMerging: repo.pending !== null,
    files: [
      ...new Set([
        ...Object.keys(work),
        ...status.unstaged.map(({ path }) => path),
        ...status.conflicted,
      ]),
    ]
      .sort()
      .map((path) => ({ path, state: stateOf(path) }))
      .sort((a, b) => orderOf(a.state) - orderOf(b.state)),
    staged: status.staged,
    graph:
      headHash(repo) || Object.keys(repo.tracking).length
        ? graphOf(repo)
        : { rows: [], lanes: 1 },
    remote,
  };
}

export const PANELS = ["files", "staged", "graph", "remote"] as const;
export type Panel = (typeof PANELS)[number];

/** 中身が変わった図 */
export function changedPanels(before: View, after: View): Panel[] {
  const same = (panel: Panel) =>
    JSON.stringify([before[panel], panel === "graph" && before.branch]) ===
    JSON.stringify([after[panel], panel === "graph" && after.branch]);
  return PANELS.filter((panel) => !same(panel));
}
