/** リポジトリの根からのパスと、ファイルの中身 */
export type Tree = Readonly<Record<string, string>>;

export interface Person {
  name: string;
  email: string;
}

/** 日時。offsetは、UTCからのずれ（分） */
export interface Stamp {
  seconds: number;
  offset: number;
}

export interface Commit {
  hash: string;
  tree: Tree;
  parents: readonly string[];
  author: Person;
  authored: Stamp;
  committer: Person;
  committed: Stamp;
  message: string;
}

export type Commits = Readonly<Record<string, Commit>>;

/** 競合しているファイルの、3つの中身。無い側は、そのファイルが無かったことを表す */
export interface Conflict {
  base?: string;
  ours?: string;
  theirs?: string;
}

/** 途中で止まっているマージか取り消し */
export interface Pending {
  kind: "merge" | "revert";
  theirs: string;
  message: string;
}

export interface Stash {
  hash: string;
  label: string;
  base: string;
  index: Tree;
  /** 記録した時点の作業ツリー。追跡しているファイルだけ */
  work: Tree;
}

export interface ReflogEntry {
  hash: string;
  text: string;
}

/** ブランチが追いかける、リモートのブランチ */
export interface Upstream {
  remote: string;
  branch: string;
}

export interface Repo {
  commits: Commits;
  /** いまいるブランチの名前。detachedがあるときは、直前にいたブランチ */
  branch: string;
  /** ブランチを離れてコミットを直接見ているときの、そのコミット */
  detached: string | null;
  branches: Readonly<Record<string, string>>;
  /** origin/mainのような、最後に通信したときのリモートの位置 */
  tracking: Readonly<Record<string, string>>;
  /** origin/HEADが指す先。cloneしたときだけできる */
  remoteHead: string | null;
  remotes: Readonly<Record<string, string>>;
  upstream: Readonly<Record<string, Upstream>>;
  index: Tree;
  conflicts: Readonly<Record<string, Conflict>>;
  pending: Pending | null;
  origHead: string | null;
  stashes: readonly Stash[];
  reflog: readonly ReflogEntry[];
  config: Readonly<Record<string, string>>;
  /** 「git switch -」で戻る先 */
  previous: string | null;
}

/** GitHubの上のリポジトリ */
export interface Server {
  commits: Commits;
  branches: Readonly<Record<string, string>>;
}

/** 端末の中の世界。書き換えずに、いつも新しいものを作る */
export interface World {
  /** いまいるフォルダ（絶対パス） */
  cwd: string;
  /** 絶対パスと、ファイルの中身 */
  files: Readonly<Record<string, string>>;
  dirs: readonly string[];
  /** リポジトリの根の絶対パス */
  repos: Readonly<Record<string, Repo>>;
  config: Readonly<Record<string, string>>;
  /** URLと、GitHubの上のリポジトリ */
  servers: Readonly<Record<string, Server>>;
}

export interface Note {
  /** done: 起きたこと。help: 直し方。limit: この端末が省いていること */
  kind: "done" | "help" | "limit";
  text: string;
}

export interface Result {
  world: World;
  /** 本物と同じ形の出力。最後の改行は付けない */
  output: string;
  ok: boolean;
  note?: Note;
}
