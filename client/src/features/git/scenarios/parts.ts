// 複数のページの端末で使う、ファイルの中身・編集・判定
import { headCommit, statusOf, workTree } from "../engine/repo";
import type { Flow, FlowStep } from "../engine/replay";
import { TARO } from "../engine/replay";
import { HOME } from "../engine/shell";
import type { Repo, World } from "../engine/types";
import type { Check, EditAction } from "../core/scenario";

export const PROJECT = "my-first-project";
export const ROOT = `${HOME}/${PROJECT}`;
export const SLUG = `taro/${PROJECT}`;
export const URL = `git@github.com:${SLUG}.git`;

export const README = "# my-first-project\n\nGitの練習用のリポジトリです。\n";
export const HELLO =
  "Hello, Git!\nThis is my first Git project.\nI'm learning Git and GitHub.\n";
export const EXCITED = "I'm excited to learn more!";

/** README.mdだけを記録した、手元のリポジトリ */
export const START: Flow = {
  config: TARO,
  steps: [
    `git init ${PROJECT}`,
    `cd ${PROJECT}`,
    { write: "README.md", content: README },
    "git add README.md",
    'git commit -m "Initial commit"',
  ],
};

/** GitHubにREADME.mdだけのリポジトリがある状態 */
export const ON_GITHUB: FlowStep = {
  github: SLUG,
  path: "README.md",
  content: README,
  message: "Initial commit",
  by: { name: TARO["user.name"], email: TARO["user.email"] },
};

export const repoOf = (world: World, root = ROOT): Repo | undefined =>
  world.repos[root];

export const contentOf = (world: World, path: string, root = ROOT) =>
  world.files[`${root}/${path}`];

/** 練習のリポジトリの、操作の前（old）と後（now） */
interface Repos {
  old: Repo;
  now: Repo;
}

/** リポジトリの前と後で決まるミッションの判定。フォルダごと消したあとは、いつも未達成のままにする */
export const inRepo =
  (judge: (repos: Repos, check: Check) => boolean, root = ROOT) =>
  (check: Check): boolean => {
    const old = repoOf(check.before, root);
    const now = repoOf(check.after, root);
    return old !== undefined && now !== undefined && judge({ old, now }, check);
  };

/** mainを残したまま、別のブランチにいる */
export const isOffMain = (repo: Repo) =>
  !repo.detached && repo.branch !== "main" && repo.branches.main !== undefined;

/** そのファイルが、いまのコミットに入っている */
export const isRecorded = (world: World, path: string, root = ROOT) => {
  const repo = repoOf(world, root);
  return repo !== undefined && headCommit(repo)?.tree[path] !== undefined;
};

/** git statusのように、そのコマンドを打って、うまくいった */
export const ran = ({ line, result }: Check, command: string) =>
  line !== null &&
  result.ok &&
  line
    .replace(/ +/g, " ")
    .split(/&&|;/)
    .some((part) => {
      const text = part.trim();
      return text === command || text.startsWith(`${command} `);
    });

/** まだ記録していない変更を、git diffで見た */
export const sawDiff = (check: Check, root = ROOT) => {
  const repo = repoOf(check.after, root);
  return (
    repo !== undefined &&
    ran(check, "git diff") &&
    /^\+[^+]/m.test(check.result.output) &&
    statusOf(repo, workTree(check.after, root)).unstaged.length > 0
  );
};

/** まだ書いていない行を選ぶ。使い切ったら、番号を付けて足す */
export function nextLine(content: string, lines: readonly string[]): string {
  const written = content.split("\n");
  const unused = lines.find((line) => !written.includes(line));
  if (unused !== undefined) return unused;
  let count = 2;
  while (written.includes(`${lines.at(-1)} (${count})`)) count++;
  return `${lines.at(-1)} (${count})`;
}

const withNewline = (content: string) =>
  content === "" || content.endsWith("\n") ? content : `${content}\n`;

/** 決まった中身で、ファイルを作る（もう一度押すと、その中身に戻る） */
export const createFile = (
  path: string,
  content: string,
  root = ROOT,
): EditAction => ({
  id: `create-${path}`,
  label: `${path}を作る`,
  said: `${path}を作って保存しました`,
  where: "editor",
  step: (world) =>
    contentOf(world, path, root) === undefined
      ? { write: `${root}/${path}`, content }
      : null,
  blocked: `${path}は、もうあります`,
});

/** ファイルの最後に、1行足す */
export const appendLine = (
  path: string,
  lines: readonly string[],
  root = ROOT,
): EditAction => ({
  id: `append-${path}`,
  label: `${path}に1行足す`,
  said: `${path}の最後に1行足して保存しました`,
  where: "editor",
  step: (world) => {
    const content = contentOf(world, path, root);
    return content === undefined
      ? null
      : {
          write: `${root}/${path}`,
          content: `${withNewline(content)}${nextLine(content, lines)}\n`,
        };
  },
  blocked: `先に${path}を用意します`,
});

export const HELLO_LINES = [
  EXCITED,
  "Branch development is fun!",
  "One more line.",
];
export const README_LINES = [
  "変更を記録する練習をしています。",
  "ブランチの練習もします。",
  "もう1行足しました。",
];
