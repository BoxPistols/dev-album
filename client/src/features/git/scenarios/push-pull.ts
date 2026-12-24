import { isAncestor } from "../engine/repo";
import { TARO } from "../engine/replay";
import type { Commits, World } from "../engine/types";
import type { EditAction, Scenario } from "../core/scenario";
import {
  appendLine,
  HELLO,
  inRepo,
  nextLine,
  ON_GITHUB,
  PROJECT,
  ran,
  README_LINES,
  SLUG,
  URL,
} from "./parts";

const onGitHub = (world: World) => world.servers[SLUG];

const HANAKO_LINES = ["Updated on GitHub!", "Another update on GitHub."];

/** ほかの人が、GitHubの上でhello.txtを直す */
const hanakoEdits: EditAction = {
  id: "hanako",
  label: "Hanakoさんが、GitHubでhello.txtに1行足す",
  said: "Hanakoさんが、GitHubの画面でhello.txtに1行足してコミットしました",
  where: "github",
  step: (world) => {
    const { branches, commits } = onGitHub(world);
    const content = commits[branches.main].tree["hello.txt"];
    return content === undefined
      ? null
      : {
          github: SLUG,
          path: "hello.txt",
          content: `${content}${nextLine(content, HANAKO_LINES)}\n`,
          message: "Update hello.txt",
        };
  },
  blocked: "GitHubにhello.txtがまだありません。先にpushします",
};

const hasMerge = (commits: Commits, tip: string) =>
  Object.values(commits).some(
    ({ hash, parents }) => parents.length > 1 && isAncestor(commits, hash, tip),
  );

/** /git/workflow/push-pull: 手元とGitHubを行き来する */
export const PUSH_PULL: Scenario = {
  id: "push-pull",
  title: "GitHubに送って、GitHubから取り込む",
  hint: "手元の履歴とGitHubの履歴が、push・pullのたびにどう揃うかを見比べられます。",
  setup: {
    config: TARO,
    servers: [SLUG],
    steps: [
      ON_GITHUB,
      `git clone ${URL}`,
      `cd ${PROJECT}`,
      { write: "hello.txt", content: HELLO },
      "git add hello.txt",
      'git commit -m "Add hello.txt file"',
    ],
  },
  actions: [hanakoEdits, appendLine("README.md", README_LINES)],
  commands: [
    "git status",
    "git push -u origin main",
    "git push",
    "git pull origin main",
    'git commit -am "Update README"',
    "git pull --no-rebase",
    "git log --oneline",
  ],
  missions: [
    {
      id: "ahead",
      title: "手元がGitHubより1つ先に進んでいることを確かめる",
      example: "git status",
      done: (check) =>
        ran(check, "git status") && /ahead/.test(check.result.output),
    },
    {
      id: "push",
      title: "手元のコミットを、GitHubに送る",
      example: "git push -u origin main",
      done: (check) =>
        ran(check, "git push") &&
        onGitHub(check.before).branches.main !==
          onGitHub(check.after).branches.main,
    },
    {
      id: "pull",
      title: "Hanakoさんの変更を、手元に取り込む",
      example: "git pull origin main",
      done: inRepo(({ old, now }, { after, line }) => {
        const tip = onGitHub(after).branches.main;
        const [from, to] = [old.branches.main, now.branches.main];
        return (
          line !== null &&
          from !== undefined &&
          to !== undefined &&
          !isAncestor(now.commits, tip, from) &&
          isAncestor(now.commits, tip, to)
        );
      }),
    },
    {
      id: "both",
      title:
        "手元とGitHubの両方に新しいコミットがあるときに、pullで合わせてからpushする",
      example: "git pull --no-rebase",
      done: (check) => {
        const { commits, branches } = onGitHub(check.after);
        return ran(check, "git push") && hasMerge(commits, branches.main);
      },
    },
  ],
  finish:
    "送る、取り込む、両方に変更があるときに合わせる、の3つを動かしました。pushが断られたら、先にpullです。",
};
