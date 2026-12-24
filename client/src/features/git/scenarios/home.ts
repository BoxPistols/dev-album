import { headCommit } from "../engine/repo";
import type { Scenario } from "../core/scenario";
import { appendLine, README_LINES, repoOf, sawDiff, START } from "./parts";

/** /git: 入口で、まず1つコミットする */
export const HOME_TRIAL: Scenario = {
  id: "home",
  title: "まず1つ、コミットしてみる",
  hint: "README.mdを書き換えてから、コマンドを打ちます。インストールは要りません。",
  setup: START,
  actions: [appendLine("README.md", README_LINES)],
  commands: [
    "git status",
    "git diff",
    'git commit -am "Update README"',
    "git log --oneline",
  ],
  missions: [
    {
      id: "diff",
      title: "README.mdを書き換えて、変わった行を見る",
      example: "git diff",
      done: (check) => sawDiff(check),
    },
    {
      id: "commit",
      title: "変更を、メッセージを付けて記録する",
      example: 'git commit -am "Update README"',
      done: ({ after }) =>
        (headCommit(repoOf(after)!)?.parents.length ?? 0) > 0,
    },
  ],
  finish:
    "これで1つ記録できました。続きは、ワークフローのページにある端末で試せます。",
};
