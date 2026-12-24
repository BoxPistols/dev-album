// 本物のgitと出力を比べる手順。ページの端末のミッションを全部達成する手順と、つまずきやすい手順。
import type { Scenario } from "../core/scenario";
import { edit, startSession, submit } from "../core/session";
import { flowClock, TARO, type Flow, type FlowStep } from "../engine/replay";
import { SCENARIOS, type ScenarioId } from "../scenarios";

/** 打つ1行か、押すボタン */
export type Move = string | { press: string };

/** ミッションを全部達成する、1つの進め方 */
export const SOLUTIONS: Record<ScenarioId, readonly Move[]> = {
  home: [
    { press: "append-README.md" },
    "git status",
    "git diff",
    'git commit -am "Update README"',
    "git log --oneline",
  ],
  config: [
    'git commit -m "Initial commit"',
    "git config user.name",
    'git config --global user.name "Taro"',
    'git config --global user.email "taro@example.com"',
    "git config user.name",
    "git config --global --list",
    'git commit -m "Initial commit"',
    "git log",
  ],
  "first-repo": [
    "git clone git@github.com:your-username/my-first-project.git",
    "git clone git@github.com:taro/my-first-project.git",
    "git status",
    "cd my-first-project",
    "ls -a",
    "git status",
    "git remote -v",
    { press: "create-hello.txt" },
    "git status",
    "git add hello.txt",
    'git commit -m "Add hello.txt file"',
    "git status",
    "git push",
    "git log --oneline",
  ],
  commit: [
    "git status",
    { press: "create-hello.txt" },
    "git status",
    'git commit -m "Add hello.txt file"',
    "git add hello.txt",
    "git status",
    'git commit -m "Add hello.txt file"',
    "git status",
    { press: "append-hello.txt" },
    { press: "append-README.md" },
    "git status",
    "git diff",
    "git add hello.txt",
    "git status",
    "git diff",
    "git diff --staged",
    "git log",
    "git log --oneline",
  ],
  "push-pull": [
    "git status",
    "git push -u origin main",
    "git push",
    { press: "hanako" },
    "git pull origin main",
    "git log --oneline",
    { press: "hanako" },
    { press: "append-README.md" },
    'git commit -am "Update README"',
    "git push",
    "git pull",
    "git status",
    "git pull --no-rebase",
    "git push",
    "git log --oneline",
    "git log -n 2",
    "git branch -a",
  ],
  history: [
    "git log",
    "git log --oneline",
    "git show HEAD~1",
    "git log -p",
    "git log --stat",
    "git diff HEAD~2 HEAD",
    { press: "append-hello.txt" },
    "git diff",
    "git status",
  ],
  undo: [
    { press: "append-README.md" },
    "git status",
    "git restore README.md",
    "git status",
    { press: "append-README.md" },
    "git add README.md",
    "git restore --staged README.md",
    "git status",
    "git restore .",
    "git revert HEAD",
    "git show HEAD",
    "git reset --soft HEAD~1",
    "git status",
    "git reset",
    "git reset --hard HEAD~1",
    "git reflog",
  ],
  branch: [
    "git branch",
    "git switch -c feature/update-content",
    { press: "append-hello.txt" },
    'git commit -am "Update content"',
    "git branch",
    "git switch main",
    "git merge feature/update-content",
    "git log --oneline",
    "git branch -d feature/update-content",
  ],
  conflict: [
    "git merge feature/title",
    "git status",
    "git diff",
    'git commit -m "too early"',
    "git merge --abort",
    "git merge feature/title",
    { press: "both" },
    "git add hello.txt",
    "git status",
    "git commit",
    "git log",
    "git log --oneline",
  ],
  "react-modify": [
    { press: "edit-app" },
    "git status",
    "git checkout -b feature/update-welcome-message",
    "git add src/App.jsx",
    'git commit -m "Update welcome message and styling"',
    "git log --oneline -n 3",
    "git show",
    "git push",
    "git push -u origin feature/update-welcome-message",
  ],
};

/** ボタンの操作を、書き込む中身やGitHubでのコミットに直した手順 */
function flowOf(scenario: Scenario, moves: readonly Move[]): Flow {
  let session = startSession(scenario);
  const steps: FlowStep[] = [...scenario.setup.steps];
  for (const move of moves) {
    const now = flowClock(steps.length);
    if (typeof move === "string") {
      session = submit(session, scenario, move, now);
      steps.push(move);
      continue;
    }
    const action = scenario.actions.find(({ id }) => id === move.press);
    const step = action?.step(session.world);
    if (!action || !step)
      throw new Error(`${scenario.id}: ${move.press}を押せない`);
    session = edit(session, scenario, action, now);
    steps.push(step);
  }
  return { ...scenario.setup, steps };
}

const SITE = "git@github.com:taro/site.git";

/** ページのミッションの外で、よく出会う出力 */
const EXTRA: Record<string, Flow> = {
  打ち間違い: {
    config: TARO,
    steps: [
      "git status",
      "git init site",
      "cd site",
      "git stauts",
      "git comit",
      "git psuh",
      "git brnch",
      "git add",
      "git add READNE.md",
      "git commit",
      "git log",
      "git push",
      "git pull",
      "git push origin main",
      { write: "README.md", content: "# site\n" },
      "git add .",
      "git commit",
      'git commit -m "Initial commit"',
      "git switch dev",
      "git checkout dev",
      "git merge dev",
      "git branch -d main",
      "git show abc1234",
      "git restore",
      "git restore none.txt",
      "git revert none",
      "git config name Taro",
    ],
  },
  過去のコミットを見る: {
    config: TARO,
    steps: [
      "git init site",
      "cd site",
      { write: "index.html", content: "<h1>Hello</h1>\n" },
      "git add .",
      'git commit -m "Add index.html"',
      {
        write: "index.html",
        content: "<h1>Hello</h1>\n<p>はじめまして</p>\n",
      },
      'git commit -am "あいさつを足す"',
      "git checkout HEAD~1",
      "git status",
      "git branch",
      "git switch -",
      "git switch HEAD~1",
      "git branch topic",
      "git branch -v",
      "git commit --amend -m 'あいさつの段落を足す'",
      "git rm index.html",
      "git status",
      "git reset --hard",
      "git stash",
      { write: "index.html", content: "<h1>Hi</h1>\n<p>はじめまして</p>\n" },
      "git stash",
      "git stash list",
      "git stash pop",
    ],
  },
  "自分で作ってから、GitHubにつなぐ": {
    config: TARO,
    servers: ["taro/site"],
    steps: [
      "git init site",
      "cd site",
      { write: "README.md", content: "# site\n" },
      "git add .",
      'git commit -m "Initial commit"',
      `git remote add origin ${SITE}`,
      `git remote add origin ${SITE}`,
      "git remote -v",
      "git push",
      "git push -u origin main",
      "git status",
      "git switch -c topic",
      { write: "a.txt", content: "a\n" },
      "git add .",
      'git commit -m "Add a.txt"',
      "git push -u origin topic",
      "git branch -vv",
      "git switch main",
      "git merge topic",
      "git push",
      "git push origin --delete topic",
      "git branch -d topic",
      "git fetch",
      {
        github: "taro/site",
        path: "README.md",
        content: "# site\n\nHanako\n",
        message: "Update README.md",
      },
      "git fetch",
      "git status",
      "git pull",
      "git log --oneline",
    ],
  },
  ファイルの名前を付けて調べる: {
    config: TARO,
    steps: [
      "git init site",
      "cd site",
      { write: "README.md", content: "# site\n" },
      "git log README.md",
      "git commit --amend -m x",
      "git switch --detach",
      "git revert HEAD",
      "git add .",
      'git commit -m "Initial commit"',
      { write: "index.html", content: "<h1>Hello</h1>\n" },
      "git add .",
      'git commit -m "Add index.html"',
      { write: "index.html", content: "<h1>Hi</h1>\n" },
      'git commit -am "Update index.html"',
      "git log --oneline index.html",
      "git log --oneline -- README.md",
      "git log -p index.html",
      "git log none.txt",
      "git show HEAD:index.html",
      "git show HEAD~1:index.html",
      "git show HEAD~2:index.html",
      "git show HEAD:none.txt",
      "git show HEAD index.html",
      "git show HEAD README.md",
      "git commit --amend -m 'Say Hi'",
      { write: "index.html", content: "<h1>Hello</h1>\n" },
      "git add .",
      "git switch --detach",
      "git switch -",
      "git remote remove origin",
      "git config --unset user.none",
    ],
  },
  マージの途中で別の操作をする: {
    config: TARO,
    steps: [
      "git init site",
      "cd site",
      { write: "a.txt", content: "1\n" },
      "git add .",
      'git commit -m "Add a.txt"',
      "git switch -c topic",
      { write: "a.txt", content: "topic\n" },
      { write: "b.txt", content: "b\n" },
      "git add .",
      'git commit -m "Update on topic"',
      "git switch main",
      { write: "a.txt", content: "main\n" },
      'git commit -am "Update on main"',
      "git merge",
      "git diff main...topic",
      "git merge topic",
      "git switch topic",
      "git switch none",
      "git merge topic",
      "git commit --amend",
      "git diff",
      "git reset a.txt",
      "git merge --abort",
      "git merge topic",
      "git rm a.txt",
      "git merge --abort",
      "git merge topic",
      { write: "a.txt", content: "main\n" },
      "git add a.txt",
      { write: "a.txt", content: "main\ntopic\n" },
      "git merge --abort",
      'git commit -am "Merge topic"',
      "git show",
      "git show --stat",
      "git log --oneline a.txt",
      "git log --oneline b.txt",
      "git log",
    ],
  },
  "取ってきてから、名前を書かずにマージする": {
    config: TARO,
    servers: ["taro/site"],
    steps: [
      {
        github: "taro/site",
        path: "README.md",
        content: "# site\n",
        message: "Initial commit",
      },
      `git clone ${SITE}`,
      "cd site",
      {
        github: "taro/site",
        path: "README.md",
        content: "# Hanako's site\n",
        message: "Change the title",
      },
      "git fetch",
      "git merge",
      "git merge",
      "git switch -c topic",
      "git push -u origin HEAD",
      "git remote rm none",
    ],
  },
  "両方で同じ行を変えて、pullで競合する": {
    config: TARO,
    servers: ["taro/site"],
    steps: [
      {
        github: "taro/site",
        path: "README.md",
        content: "# site\n",
        message: "Initial commit",
      },
      `git clone ${SITE}`,
      "cd site",
      {
        github: "taro/site",
        path: "README.md",
        content: "# Hanako's site\n",
        message: "Change the title",
      },
      { write: "README.md", content: "# Taro's site\n" },
      "git pull",
      'git commit -am "Rename the site"',
      "git push",
      "git pull --no-rebase",
      "git status",
      { write: "README.md", content: "# Taro and Hanako's site\n" },
      "git add README.md",
      "git commit",
      "git push",
      "git log --oneline",
    ],
  },
};

export const FLOWS: Record<string, Flow> = {
  ...Object.fromEntries(
    Object.entries(SCENARIOS).map(([id, scenario]) => [
      id,
      flowOf(scenario, SOLUTIONS[id as ScenarioId]),
    ]),
  ),
  ...EXTRA,
};

/** 記録に残す、手順の名前 */
export const labelOf = (step: FlowStep): string =>
  typeof step === "string"
    ? step
    : "write" in step
      ? `（${step.write}を書く）`
      : `（GitHubで${step.path}を直す）`;

/** 本物と比べる手順か。シェルのコマンドの出力は、OSで変わるので比べない */
export const isCompared = (step: FlowStep) =>
  typeof step === "string" && step.startsWith("git ");

/** PCの名前で変わるところを伏せる */
export const maskOutput = (output: string) =>
  output.replace(/\(got '[^']*'\)/, "(got '…')");
