import { countChanges, hunksOf } from "./diff";
import { blobHash, formatDate, short, subject } from "./objects";
import {
  compareTrees,
  decorations,
  detachedPlace,
  distance,
  headCommit,
  headHash,
  upstreamOf,
  type FileChange,
  type Status,
} from "./repo";
import type { Commit, Repo, Tree } from "./types";

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/** 1 file changed, 2 insertions(+), 1 deletion(-) */
export function summary(files: number, added: number, removed: number) {
  const parts = [`${plural(files, "file")} changed`];
  if (added > 0 || removed === 0)
    parts.push(`${plural(added, "insertion")}(+)`);
  if (removed > 0 || added === 0)
    parts.push(`${plural(removed, "deletion")}(-)`);
  return ` ${parts.join(", ")}`;
}

/** 新しくできたファイルと、消えたファイルの行 */
const modes = (changes: readonly FileChange[]) =>
  changes.flatMap(({ path, kind }) =>
    kind === "modified"
      ? []
      : [` ${kind === "new" ? "create" : "delete"} mode 100644 ${path}`],
  );

const counted = (before: Tree, after: Tree) =>
  compareTrees(before, after).map((change) => ({
    ...change,
    ...countChanges(before[change.path] ?? "", after[change.path] ?? ""),
  }));

/** git commitのあとに出る、変わった量のまとめ */
export function commitSummary(before: Tree, after: Tree): string[] {
  const files = counted(before, after);
  if (files.length === 0) return [];
  const sum = (key: "added" | "removed") =>
    files.reduce((total, file) => total + file[key], 0);
  return [summary(files.length, sum("added"), sum("removed")), ...modes(files)];
}

/** git mergeやgit log --statで出る、ファイルごとの量のグラフ */
export function diffStat(
  before: Tree,
  after: Tree,
  { withModes }: { withModes: boolean },
): string[] {
  const files = counted(before, after);
  if (files.length === 0) return [];
  const name = Math.max(...files.map(({ path }) => path.length));
  const largest = Math.max(...files.map((f) => f.added + f.removed));
  const digits = String(largest).length;
  const room = 80 - name - digits - 6;
  const scale = (count: number) =>
    largest <= room || count === 0
      ? count
      : 1 + Math.floor((count * (room - 1)) / largest);
  const [total] = commitSummary(before, after);
  return [
    ...files.map(({ path, added, removed }) => {
      const all = added + removed;
      let plus = scale(added);
      let minus = scale(removed);
      if (largest > room && plus && minus) {
        // 増えた分と消えた分を足した長さを先に決め、少ないほうの長さから割り当てる
        const width = Math.max(scale(all), 2);
        if (added < removed) minus = width - plus;
        else plus = width - minus;
      }
      const graph = all > 0 ? ` ${"+".repeat(plus)}${"-".repeat(minus)}` : "";
      return ` ${path.padEnd(name)} | ${String(all).padStart(digits)}${graph}`;
    }),
    total,
    ...(withModes ? modes(files) : []),
  ];
}

/** diff --gitから始まる、1ファイル分の差分 */
function filePatch(path: string, before?: string, after?: string): string[] {
  const from = before === undefined ? "0000000" : short(blobHash(before));
  const to = after === undefined ? "0000000" : short(blobHash(after));
  const mode =
    before === undefined
      ? ["new file mode 100644"]
      : after === undefined
        ? ["deleted file mode 100644"]
        : [];
  const hunks = hunksOf(before ?? "", after ?? "");
  return [
    `diff --git a/${path} b/${path}`,
    ...mode,
    `index ${from}..${to}${mode.length ? "" : " 100644"}`,
    ...(hunks.length
      ? [
          `--- ${before === undefined ? "/dev/null" : `a/${path}`}`,
          `+++ ${after === undefined ? "/dev/null" : `b/${path}`}`,
          ...hunks,
        ]
      : []),
  ];
}

export const patch = (
  before: Tree,
  after: Tree,
  wanted: (path: string) => boolean = () => true,
): string[] =>
  compareTrees(before, after)
    .filter(({ path }) => wanted(path))
    .flatMap(({ path }) => filePatch(path, before[path], after[path]));

/** origin/mainとの前後の関係。git statusと、ブランチの切り替えで出る */
export function trackingLines(repo: Repo): string[] {
  if (repo.detached) return [];
  const upstream = upstreamOf(repo);
  const mine = headHash(repo);
  if (!upstream || !mine) return [];
  const { name, hash } = upstream;
  if (!hash)
    return [
      `Your branch is based on '${name}', but the upstream is gone.`,
      '  (use "git branch --unset-upstream" to fixup)',
    ];
  const { ahead, behind } = distance(repo.commits, mine, hash);
  if (!ahead && !behind) return [`Your branch is up to date with '${name}'.`];
  if (!behind)
    return [
      `Your branch is ahead of '${name}' by ${plural(ahead, "commit")}.`,
      '  (use "git push" to publish your local commits)',
    ];
  if (!ahead)
    return [
      `Your branch is behind '${name}' by ${plural(behind, "commit")}, and can be fast-forwarded.`,
      '  (use "git pull" to update your local branch)',
    ];
  return [
    `Your branch and '${name}' have diverged,`,
    `and have ${ahead} and ${behind} different commits each, respectively.`,
    '  (use "git pull" if you want to integrate the remote branch with yours)',
  ];
}

const LABELS = {
  new: "new file:   ",
  modified: "modified:   ",
  deleted: "deleted:    ",
};

/** 中身がすべて追跡外のフォルダは、フォルダの名前だけを出す */
export function collapse(
  untracked: readonly string[],
  known: Iterable<string>,
) {
  const folders = new Set<string>();
  for (const path of known)
    for (let at = path.indexOf("/"); at >= 0; at = path.indexOf("/", at + 1))
      folders.add(path.slice(0, at + 1));
  return [
    ...new Set(
      untracked.map((path) => {
        for (
          let at = path.indexOf("/");
          at >= 0;
          at = path.indexOf("/", at + 1)
        )
          if (!folders.has(path.slice(0, at + 1))) return path.slice(0, at + 1);
        return path;
      }),
    ),
  ];
}

const CONFLICT_CODES = (repo: Repo, path: string) => {
  const { base, ours, theirs } = repo.conflicts[path];
  if (ours === undefined) return { long: "deleted by us:   ", code: "DU" };
  if (theirs === undefined) return { long: "deleted by them: ", code: "UD" };
  return base === undefined
    ? { long: "both added:      ", code: "AA" }
    : { long: "both modified:   ", code: "UU" };
};

function pendingLines(repo: Repo): string[] {
  const { pending } = repo;
  const conflicted = Object.keys(repo.conflicts).length > 0;
  if (!pending) return [];
  if (pending.kind === "revert")
    return [
      `You are currently reverting commit ${short(pending.theirs)}.`,
      conflicted
        ? '  (fix conflicts and run "git revert --continue")'
        : '  (all conflicts fixed: run "git revert --continue")',
      '  (use "git revert --skip" to skip this patch)',
      '  (use "git revert --abort" to cancel the revert operation)',
      "",
    ];
  return conflicted
    ? [
        "You have unmerged paths.",
        '  (fix conflicts and run "git commit")',
        '  (use "git merge --abort" to abort the merge)',
        "",
      ]
    : [
        "All conflicts fixed but you are still merging.",
        '  (use "git commit" to conclude merge)',
        "",
      ];
}

/** git statusの全文 */
export function statusText(
  repo: Repo,
  status: Status,
  show: (path: string) => string,
  /** git commitの中で出すときは、最初のコミットの言い方が変わる */
  inCommit = false,
): string[] {
  const head = headHash(repo);
  const { staged, unstaged, conflicted } = status;
  const untracked = collapse(status.untracked, [
    ...Object.keys(repo.index),
    ...conflicted,
  ]);
  const tracking = trackingLines(repo).filter(
    (line) => !inCommit || !line.includes("if you want to integrate"),
  );
  const lines = [
    repo.detached
      ? `HEAD detached ${detachedPlace(repo)}`
      : `On branch ${repo.branch}`,
    ...tracking,
    ...(tracking.length ? [""] : []),
    ...pendingLines(repo),
  ];
  if (!head) lines.push("", inCommit ? "Initial commit" : "No commits yet", "");
  if (staged.length) {
    lines.push(
      "Changes to be committed:",
      ...(repo.pending?.kind === "merge"
        ? []
        : [
            head
              ? '  (use "git restore --staged <file>..." to unstage)'
              : '  (use "git rm --cached <file>..." to unstage)',
          ]),
      ...staged.map(({ path, kind }) => `\t${LABELS[kind]}${show(path)}`),
      "",
    );
  }
  if (conflicted.length) {
    const removed = conflicted.some(
      (path) =>
        repo.conflicts[path].ours === undefined ||
        repo.conflicts[path].theirs === undefined,
    );
    lines.push(
      "Unmerged paths:",
      ...(repo.pending?.kind === "revert"
        ? ['  (use "git restore --staged <file>..." to unstage)']
        : []),
      removed
        ? '  (use "git add/rm <file>..." as appropriate to mark resolution)'
        : '  (use "git add <file>..." to mark resolution)',
      ...conflicted.map(
        (path) => `\t${CONFLICT_CODES(repo, path).long}${show(path)}`,
      ),
      "",
    );
  }
  if (unstaged.length)
    lines.push(
      "Changes not staged for commit:",
      unstaged.some(({ kind }) => kind === "deleted")
        ? '  (use "git add/rm <file>..." to update what will be committed)'
        : '  (use "git add <file>..." to update what will be committed)',
      '  (use "git restore <file>..." to discard changes in working directory)',
      ...unstaged.map(({ path, kind }) => `\t${LABELS[kind]}${show(path)}`),
      "",
    );
  if (untracked.length)
    lines.push(
      "Untracked files:",
      '  (use "git add <file>..." to include in what will be committed)',
      ...untracked.map((path) => `\t${show(path)}`),
      "",
    );
  // 競合を解き終えたマージは、変更が無くてもコミットできるので、この行は出ない
  const isReady = repo.pending?.kind === "merge" && conflicted.length === 0;
  if (staged.length === 0 && !isReady) {
    if (unstaged.length || conflicted.length)
      lines.push(
        'no changes added to commit (use "git add" and/or "git commit -a")',
      );
    else if (untracked.length)
      lines.push(
        'nothing added to commit but untracked files present (use "git add" to track)',
      );
    else
      lines.push(
        head
          ? "nothing to commit, working tree clean"
          : 'nothing to commit (create/copy files and use "git add" to track)',
      );
  }
  return lines;
}

/** git status -s */
export function statusShort(
  repo: Repo,
  status: Status,
  show: (path: string) => string,
  withBranch: boolean,
): string[] {
  const codes = new Map<string, [string, string]>();
  const letter = { new: "A", modified: "M", deleted: "D" };
  for (const { path, kind } of status.staged)
    codes.set(path, [letter[kind], " "]);
  for (const { path, kind } of status.unstaged)
    codes.set(path, [codes.get(path)?.[0] ?? " ", letter[kind]]);
  const rows = [...codes].map(([path, code]) => ({
    path,
    code: code.join(""),
  }));
  for (const path of status.conflicted)
    rows.push({ path, code: CONFLICT_CODES(repo, path).code });
  rows.sort((a, b) => (a.path < b.path ? -1 : 1));
  const untracked = collapse(status.untracked, [
    ...Object.keys(repo.index),
    ...status.conflicted,
  ]);
  return [
    ...(withBranch ? [branchHeader(repo)] : []),
    ...rows.map(({ path, code }) => `${code} ${show(path)}`),
    ...untracked.map((path) => `?? ${show(path)}`),
  ];
}

function branchHeader(repo: Repo): string {
  if (repo.detached) return "## HEAD (no branch)";
  const head = headHash(repo);
  if (!head) return `## No commits yet on ${repo.branch}`;
  const upstream = upstreamOf(repo);
  if (!upstream) return `## ${repo.branch}`;
  const gap = gapLabel(repo, repo.branch);
  return `## ${repo.branch}...${upstream.name}${gap ? ` [${gap}]` : ""}`;
}

/** ahead 1, behind 2 */
export function gapLabel(repo: Repo, branch: string): string {
  const upstream = upstreamOf(repo, branch);
  if (!upstream) return "";
  if (!upstream.hash) return "gone";
  const { ahead, behind } = distance(
    repo.commits,
    repo.branches[branch],
    upstream.hash,
  );
  return [
    ...(ahead ? [`ahead ${ahead}`] : []),
    ...(behind ? [`behind ${behind}`] : []),
  ].join(", ");
}

const refs = (repo: Repo, hash: string) => {
  const names = decorations(repo, hash);
  return names.length ? ` (${names.join(", ")})` : "";
};

/** 1a2b3c4 (HEAD -> main) */
export const hashWithRefs = (repo: Repo, hash: string) =>
  `${short(hash)}${refs(repo, hash)}`;

export const oneline = (repo: Repo, commit: Commit) =>
  `${hashWithRefs(repo, commit.hash)} ${subject(commit)}`;

/** git logの1件分 */
export const fullEntry = (repo: Repo, commit: Commit): string[] => [
  `commit ${commit.hash}${refs(repo, commit.hash)}`,
  ...(commit.parents.length > 1
    ? [`Merge: ${commit.parents.map(short).join(" ")}`]
    : []),
  `Author: ${commit.author.name} <${commit.author.email}>`,
  `Date:   ${formatDate(commit.authored)}`,
  "",
  ...commit.message.split("\n").map((line) => (line ? `    ${line}` : "    ")),
];

/** [main 1a2b3c4] メッセージ */
export function commitLine(repo: Repo, isFirst: boolean): string {
  const commit = headCommit(repo)!;
  const place = repo.detached ? "detached HEAD" : repo.branch;
  const root = isFirst ? " (root-commit)" : "";
  return `[${place}${root} ${short(commit.hash)}] ${subject(commit)}`;
}
