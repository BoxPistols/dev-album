import { TARO } from "../engine/replay";
import type { Scenario } from "../core/scenario";
import { headCommit, headHash, headTree } from "../engine/repo";
import {
  appendLine,
  EXCITED,
  HELLO,
  HELLO_LINES,
  inRepo,
  PROJECT,
  ran,
  sawDiff,
  README,
  README_LINES,
} from "./parts";

const PAST = {
  config: TARO,
  steps: [
    `git init ${PROJECT}`,
    `cd ${PROJECT}`,
    { write: "README.md", content: README },
    "git add README.md",
    'git commit -m "Initial commit"',
    { write: "hello.txt", content: HELLO },
    "git add hello.txt",
    'git commit -m "Add hello.txt file"',
    { write: "hello.txt", content: `${HELLO}${EXCITED}\n` },
    'git commit -am "Update hello.txt"',
  ],
};

/** /git/workflow/history: 見る */
export const HISTORY: Scenario = {
  id: "history",
  title: "履歴と、変わった行を見る",
  hint: "コミットが3つある状態から始まります。見るだけのコマンドなので、図は変わりません。",
  setup: PAST,
  actions: [
    appendLine("hello.txt", HELLO_LINES),
    appendLine("README.md", README_LINES),
  ],
  commands: [
    "git log --oneline",
    "git log",
    "git show HEAD~1",
    "git diff",
    "git diff HEAD~2 HEAD",
    "git status",
  ],
  missions: [
    {
      id: "log",
      title: "コミットの一覧を、1行ずつ表示する",
      example: "git log --oneline",
      done: (check) =>
        ran(check, "git log") && /^[0-9a-f]{7} /.test(check.result.output),
    },
    {
      id: "show",
      title: "ひとつ前のコミットで、何が変わったかを見る",
      example: "git show HEAD~1",
      done: (check) =>
        (ran(check, "git show") || ran(check, "git log -p")) &&
        check.result.output.includes("diff --git"),
    },
    {
      id: "diff",
      title: "ファイルに1行足して、まだ記録していない変更を見る",
      example: "git diff",
      done: (check) => sawDiff(check),
    },
  ],
  finish:
    "一覧はgit log、1つのコミットの中身はgit show、まだ記録していない変更はgit diffで見られます。",
};

/** /git/workflow/historyの後半: 取り消す */
export const UNDO: Scenario = {
  id: "undo",
  title: "変更を取り消す",
  hint: "取り消したいものがどこにあるか（ファイル・ステージ・コミット）で、使うコマンドが変わります。",
  setup: PAST,
  actions: [
    appendLine("README.md", README_LINES),
    appendLine("hello.txt", HELLO_LINES),
  ],
  commands: [
    "git restore README.md",
    "git add README.md",
    "git restore --staged README.md",
    "git revert HEAD",
    "git reset --soft HEAD~1",
    "git status",
    "git log --oneline",
  ],
  missions: [
    {
      id: "restore",
      title: "README.mdに1行足してから、その変更を捨てて元に戻す",
      example: "git restore README.md",
      done: inRepo(
        ({ old, now }, { before, after, line, result }) =>
          line !== null &&
          result.ok &&
          /\b(restore|checkout)\b/.test(line) &&
          JSON.stringify(before.files) !== JSON.stringify(after.files) &&
          headHash(old) === headHash(now),
      ),
    },
    {
      id: "unstage",
      title: "ステージに入れたREADME.mdを、変更は残したままステージから外す",
      example: "git restore --staged README.md",
      done: inRepo(({ old, now }, { before, after, line }) => {
        const tree = headTree(now);
        return (
          line !== null &&
          headHash(old) === headHash(now) &&
          JSON.stringify(before.files) === JSON.stringify(after.files) &&
          Object.keys(tree).some(
            (path) =>
              old.index[path] !== tree[path] && now.index[path] === tree[path],
          )
        );
      }),
    },
    {
      id: "revert",
      title: "いちばん新しいコミットを打ち消す、新しいコミットを作る",
      example: "git revert HEAD",
      done: inRepo(
        ({ old, now }, check) =>
          ran(check, "git revert") && headHash(old) !== headHash(now),
      ),
    },
    {
      id: "reset",
      title: "直前のコミットを取り消し、変更はステージに残す",
      example: "git reset --soft HEAD~1",
      done: inRepo(({ old, now }, { line }) => {
        const tip = headCommit(old);
        return (
          line !== null &&
          tip !== undefined &&
          tip.parents[0] === headHash(now) &&
          Object.keys(tip.tree).some(
            (path) =>
              tip.tree[path] !== headTree(now)[path] &&
              now.index[path] === tip.tree[path],
          )
        );
      }),
    },
  ],
  finish:
    "ファイルはgit restore、ステージはgit restore --staged、GitHubに送ったコミットはgit revert、手元だけのコミットはgit resetで取り消せます。",
};
