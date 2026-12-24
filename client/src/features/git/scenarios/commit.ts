import type { Scenario } from "../core/scenario";
import {
  appendLine,
  createFile,
  HELLO,
  HELLO_LINES,
  isRecorded,
  ran,
  sawDiff,
  README_LINES,
  repoOf,
  START,
} from "./parts";

/** /git/workflow/commit: 作る → 選ぶ → 記録する */
export const COMMIT: Scenario = {
  id: "commit",
  title: "ファイルを作って、コミットする",
  hint: "コマンドを打つと、ファイルが「作業ツリー」から「ステージ」、「コミットの履歴」へ進みます。",
  setup: START,
  actions: [
    createFile("hello.txt", HELLO),
    appendLine("hello.txt", HELLO_LINES),
    appendLine("README.md", README_LINES),
  ],
  commands: [
    "git status",
    "git add hello.txt",
    'git commit -m "Add hello.txt file"',
    "git diff",
    "git log --oneline",
  ],
  missions: [
    {
      id: "untracked",
      title: "hello.txtを作り、Gitがまだ追いかけていないことを確かめる",
      example: "git status",
      done: (check) =>
        ran(check, "git status") &&
        /Untracked files[\s\S]*hello\.txt|\?\? hello\.txt/.test(
          check.result.output,
        ),
    },
    {
      id: "stage",
      title: "hello.txtをステージに入れる",
      example: "git add hello.txt",
      done: ({ after }) => repoOf(after)?.index["hello.txt"] !== undefined,
    },
    {
      id: "commit",
      title: "ステージの中身を、メッセージを付けて記録する",
      example: 'git commit -m "Add hello.txt file"',
      done: ({ after }) => isRecorded(after, "hello.txt"),
    },
    {
      id: "diff",
      title: "ファイルに1行足して、変わった行を見る",
      example: "git diff",
      done: (check) => sawDiff(check),
    },
  ],
  finish:
    "作る、選ぶ、記録する、の流れを一通り動かしました。書き換えたファイルも、同じようにgit addとgit commitで記録できます。",
};
