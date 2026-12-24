import { TARO } from "../engine/replay";
import { headCommit, isAncestor } from "../engine/repo";
import type { World } from "../engine/types";
import type { EditAction, Scenario } from "../core/scenario";
import {
  appendLine,
  contentOf,
  HELLO,
  HELLO_LINES,
  PROJECT,
  ran,
  README_LINES,
  repoOf,
  ROOT,
} from "./parts";

const BASE = [
  `git init ${PROJECT}`,
  `cd ${PROJECT}`,
  { write: "hello.txt", content: HELLO },
  { write: "README.md", content: "# my-first-project\n" },
  "git add .",
  'git commit -m "Add hello.txt file"',
];

/** /git/workflow/branch: 分けて、合わせる */
export const BRANCH: Scenario = {
  id: "branch",
  title: "ブランチを作って、mainに合わせる",
  hint: "コミットを積むと、履歴の図の枝が伸びます。mainに戻ると、ファイルの中身もmainの状態に戻ります。",
  setup: { config: TARO, steps: BASE },
  actions: [
    appendLine("hello.txt", HELLO_LINES),
    appendLine("README.md", README_LINES),
  ],
  commands: [
    "git switch -c feature/update-content",
    'git commit -am "Update content"',
    "git switch main",
    "git merge feature/update-content",
    "git branch -d feature/update-content",
    "git branch",
    "git log --oneline",
  ],
  missions: [
    {
      id: "create",
      title: "ブランチを作って、そこへ移る",
      example: "git switch -c feature/update-content",
      done: ({ after }) => {
        const repo = repoOf(after)!;
        return !repo.detached && repo.branch !== "main";
      },
    },
    {
      id: "commit",
      title: "hello.txtに1行足して、そのブランチにコミットする",
      example: 'git commit -am "Update content"',
      done: ({ after }) => {
        const repo = repoOf(after)!;
        const tip = repo.branches[repo.branch];
        return (
          repo.branch !== "main" &&
          repo.branches.main !== undefined &&
          tip !== undefined &&
          !isAncestor(repo.commits, tip, repo.branches.main)
        );
      },
    },
    {
      id: "merge",
      title: "mainに戻って、ブランチの変更を取り込む",
      example: "git merge feature/update-content",
      done: (check) => {
        const repo = repoOf(check.after)!;
        return (
          ran(check, "git merge") &&
          repo.branch === "main" &&
          repoOf(check.before)!.branches.main !== repo.branches.main
        );
      },
    },
    {
      id: "delete",
      title: "取り込み終わったブランチを消す",
      example: "git branch -d feature/update-content",
      done: ({ before, after, line, result }) =>
        line !== null &&
        result.ok &&
        Object.keys(repoOf(after)!.branches).length <
          Object.keys(repoOf(before)!.branches).length,
    },
  ],
  finish:
    "作る、積む、合わせる、消す、の一巡を動かしました。両方のブランチにコミットを作ってからマージすると、親が2つあるコミットもできます。",
};

const THEIRS = "feature/title";
const MARKS = /^<<<<<<< .*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> .*\n/gm;

const resolveWith = (
  id: string,
  label: string,
  said: string,
  keep: string,
): EditAction => ({
  id,
  label,
  said,
  where: "editor",
  step: (world: World) => {
    const content = contentOf(world, "hello.txt");
    if (content === undefined || content.search(MARKS) < 0) return null;
    return {
      write: `${ROOT}/hello.txt`,
      content: content.replace(MARKS, keep),
    };
  },
  blocked: "競合の印が、hello.txtにありません",
});

/** /git/workflow/branchの後半: 競合を直す */
export const CONFLICT: Scenario = {
  id: "conflict",
  title: "競合を直す",
  hint: `mainと${THEIRS}で、hello.txtの同じ行を別々に書き換えてあります。どちらを残すかを自分で決めます。`,
  setup: {
    config: TARO,
    steps: [
      ...BASE,
      `git switch -c ${THEIRS}`,
      {
        write: "hello.txt",
        content: HELLO.replace("Hello, Git!", "Hello, everyone!"),
      },
      'git commit -am "Change the greeting for everyone"',
      "git switch main",
      {
        write: "hello.txt",
        content: HELLO.replace("Hello, Git!", "Hello, Git and GitHub!"),
      },
      'git commit -am "Mention GitHub in the greeting"',
    ],
  },
  actions: [
    resolveWith(
      "ours",
      "mainの行を残す",
      "hello.txtの印を消し、mainの行だけを残して保存しました",
      "$1",
    ),
    resolveWith(
      "theirs",
      "feature/titleの行を残す",
      "hello.txtの印を消し、feature/titleの行だけを残して保存しました",
      "$2",
    ),
    resolveWith(
      "both",
      "両方の行を残す",
      "hello.txtの印を消し、両方の行を残して保存しました",
      "$1$2",
    ),
  ],
  commands: [
    `git merge ${THEIRS}`,
    "git status",
    "cat hello.txt",
    "git add hello.txt",
    "git commit",
    "git merge --abort",
    "git log --oneline",
  ],
  missions: [
    {
      id: "conflict",
      title: `${THEIRS}をマージして、CONFLICTと出るのを見る`,
      example: `git merge ${THEIRS}`,
      done: ({ after }) => Object.keys(repoOf(after)!.conflicts).length > 0,
    },
    {
      id: "fix",
      title: "hello.txtの中の印（<<<<<<< から >>>>>>> まで）を、残す行に直す",
      example: "cat hello.txt",
      done: ({ before, after }) =>
        /^<<<<<<< /m.test(contentOf(before, "hello.txt") ?? "") &&
        !/^(<<<<<<<|>>>>>>>) /m.test(contentOf(after, "hello.txt") ?? "") &&
        repoOf(after)!.pending !== null,
    },
    {
      id: "add",
      title: "直し終わったことを、Gitに伝える",
      example: "git add hello.txt",
      done: ({ before, after }) =>
        Object.keys(repoOf(before)!.conflicts).length > 0 &&
        Object.keys(repoOf(after)!.conflicts).length === 0 &&
        repoOf(after)!.pending !== null,
    },
    {
      id: "finish",
      title: "コミットして、マージを仕上げる",
      example: "git commit",
      done: ({ after }) => headCommit(repoOf(after)!)!.parents.length > 1,
    },
  ],
  finish:
    "競合は、中身を直す、git add、git commitの順で片付きます。やめたいときは、いつでもgit merge --abortで始める前に戻れます。",
};
