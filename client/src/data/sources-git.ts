// Gitマニュアルが依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
// ページの端末（features/git）が合わせているgit 2.43の文書を指す。
import type { Source } from "./sources";

const docs = (name: string) =>
  `https://github.com/git/git/blob/v2.43.0/Documentation/${name}.txt`;

export const GIT_SOURCES: Source[] = [
  {
    id: "git-doc-reset-restore-revert",
    title: "Git: git(1) Reset, restore and revert",
    url: docs("git"),
    kind: "official-repo",
    verifiedAt: "2026-12-24",
    quotes: [
      "is about making a new commit that reverts the",
      "is about restoring files in the working tree",
      "is about updating your branch, moving the tip",
    ],
    usedBy: ["/git/workflow/history"],
  },
  {
    id: "git-doc-restore",
    title: "Git: git-restore(1)",
    url: docs("git-restore"),
    kind: "official-repo",
    verifiedAt: "2026-12-24",
    quotes: [
      "By default, if `--staged` is given, the contents are restored from `HEAD`,",
      "otherwise from the index. Use `--source` to restore from a different commit.",
    ],
    usedBy: ["/git/workflow/history"],
  },
  {
    id: "git-doc-reset",
    title: "Git: git-reset(1)",
    url: docs("git-reset"),
    kind: "official-repo",
    verifiedAt: "2026-12-24",
    quotes: [
      "Does not touch the index file or the working tree at all (but",
      "Resets the index and working tree. Any changes to tracked files in the",
    ],
    usedBy: ["/git/workflow/history"],
  },
  {
    id: "git-doc-revert",
    title: "Git: git-revert(1)",
    url: docs("git-revert"),
    kind: "official-repo",
    verifiedAt: "2026-12-24",
    quotes: [
      "related patches introduce, and record some new commits that record",
      "them.  This requires your working tree to be clean (no modifications",
    ],
    usedBy: ["/git/workflow/history"],
  },
  {
    id: "git-doc-rebase-upstream",
    title: "Git: git-rebase(1) Recovering from upstream rebase",
    url: docs("git-rebase"),
    kind: "official-repo",
    verifiedAt: "2026-12-24",
    quotes: [
      "Rebasing (or any other form of rewriting) a branch that others have",
      "based work on is a bad idea: anyone downstream of it is forced to",
    ],
    usedBy: ["/git/workflow/history"],
  },
  {
    id: "git-doc-merge-conflicts",
    title:
      "Git: git-merge(1) How conflicts are presented / How to resolve conflicts",
    url: docs("git-merge"),
    kind: "official-repo",
    verifiedAt: "2026-12-24",
    quotes: [
      "final result verbatim.  When both sides made changes to the same area,",
      "is typically your side, and the part afterwards is typically their side.",
      "the working tree.  Edit the files into shape and",
      "'git add' them to the index.  Use 'git commit' or",
      "Decide not to merge.  The only clean-ups you need are to reset",
      "started, 'git merge --abort' will in some cases be unable to",
    ],
    usedBy: ["/git/workflow/branch"],
  },
];
