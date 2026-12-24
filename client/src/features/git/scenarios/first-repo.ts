import { TARO } from "../engine/replay";
import type { Scenario } from "../core/scenario";
import {
  createFile,
  HELLO,
  isRecorded,
  ON_GITHUB,
  PROJECT,
  ran,
  repoOf,
  ROOT,
  SLUG,
  URL,
} from "./parts";

const hello = createFile("hello.txt", HELLO);

/** /git/github/first-repo: GitHubから写してくる */
export const FIRST_REPO: Scenario = {
  id: "first-repo",
  title: "GitHubのリポジトリを、手元に写す",
  hint: `GitHubに ${SLUG} があり、手元には何も無い状態から始まります。`,
  setup: { config: TARO, servers: [SLUG], steps: [ON_GITHUB] },
  actions: [
    {
      ...hello,
      step: (world) => (repoOf(world) ? hello.step(world) : null),
      blocked: `先にリポジトリをcloneします（作ったあとは押せません）`,
    },
  ],
  commands: [
    `git clone ${URL}`,
    `cd ${PROJECT}`,
    "ls -a",
    "git remote -v",
    "git add hello.txt",
    'git commit -m "Add hello.txt file"',
    "git status",
  ],
  missions: [
    {
      id: "clone",
      title: "リポジトリを、手元に写す",
      example: `git clone ${URL}`,
      done: ({ after }) => repoOf(after)?.remotes.origin !== undefined,
    },
    {
      id: "look",
      title: "写したフォルダに入り、.gitがあることを確かめる",
      example: `cd ${PROJECT} && ls -a`,
      done: (check) =>
        check.after.cwd === ROOT &&
        ran(check, "ls") &&
        check.result.output.includes(".git"),
    },
    {
      id: "remote",
      title: "つなぎ先（origin）のURLを表示する",
      example: "git remote -v",
      done: (check) => {
        const url = repoOf(check.after)?.remotes.origin;
        return (
          ran(check, "git remote") &&
          url !== undefined &&
          check.result.output.includes(url)
        );
      },
    },
    {
      id: "commit",
      title: "hello.txtを作って、最初のコミットをする",
      example: 'git commit -m "Add hello.txt file"',
      done: ({ after }) => isRecorded(after, "hello.txt"),
    },
  ],
  finish:
    "cloneすると、ファイルと履歴に加えて、つなぎ先の設定も付いてきます。作ったコミットをGitHubに送るのは、git pushです。",
};
