import { TARO } from "../engine/replay";
import { headCommit } from "../engine/repo";
import { HOME } from "../engine/shell";
import type { Scenario } from "../core/scenario";
import { contentOf, ran, repoOf } from "./parts";

const APP = "my-react-app";
const ROOT = `${HOME}/${APP}`;
const SLUG = `taro/${APP}`;
const FEATURE = "feature/update-welcome-message";

const appWith = (title: string) =>
  [
    "import { useState } from 'react'",
    "import './App.css'",
    "",
    "function App() {",
    "  const [count, setCount] = useState(0)",
    "",
    "  return (",
    '    <section id="center">',
    `      <h1>${title}</h1>`,
    "      <button onClick={() => setCount(count + 1)}>Count is {count}</button>",
    "    </section>",
    "  )",
    "}",
    "",
    "export default App",
    "",
  ].join("\n");

const TITLES = [
  "Welcome to My React App!",
  "Hello from my first React app",
  "Get started",
];

/** /git/react/modify: ブランチを切って、変更を記録して送る */
export const REACT_MODIFY: Scenario = {
  id: "react-modify",
  title: "App.jsxの変更を、ブランチに記録して送る",
  hint: "my-react-appは、mainに最初のコミットがあり、GitHubにも送ってある状態です。",
  setup: {
    config: TARO,
    servers: [SLUG],
    steps: [
      `git init ${APP}`,
      `cd ${APP}`,
      { write: ".gitignore", content: "node_modules\ndist\n" },
      {
        write: "package.json",
        content: '{\n  "name": "my-react-app",\n  "private": true\n}\n',
      },
      { write: "src/App.jsx", content: appWith("Get started") },
      {
        write: "node_modules/react/index.js",
        content: "module.exports = {}\n",
      },
      "git add .",
      'git commit -m "Initial commit"',
      `git remote add origin git@github.com:${SLUG}.git`,
      "git push -u origin main",
    ],
  },
  actions: [
    {
      id: "edit-app",
      label: "src/App.jsxの見出しを書き換える",
      said: "src/App.jsxの見出しを書き換えて保存しました",
      where: "editor",
      step: (world) => {
        const now = contentOf(world, "src/App.jsx", ROOT) ?? "";
        const at = TITLES.findIndex((title) => now.includes(title));
        return {
          write: `${ROOT}/src/App.jsx`,
          content: appWith(TITLES[(at + 1) % TITLES.length]),
        };
      },
    },
  ],
  commands: [
    "git status",
    `git checkout -b ${FEATURE}`,
    "git add src/App.jsx",
    'git commit -m "Update welcome message and styling"',
    "git log --oneline -n 3",
    `git push -u origin ${FEATURE}`,
    "git diff",
  ],
  missions: [
    {
      id: "status",
      title: "App.jsxを書き換えて、変更が見つかることを確かめる",
      example: "git status",
      done: (check) =>
        ran(check, "git status") &&
        /modified: +src\/App\.jsx|M src\/App\.jsx/.test(check.result.output),
    },
    {
      id: "branch",
      title: "変更を持ったまま、新しいブランチへ移る",
      example: `git checkout -b ${FEATURE}`,
      done: ({ after }) => {
        const repo = repoOf(after, ROOT)!;
        return !repo.detached && repo.branch !== "main";
      },
    },
    {
      id: "commit",
      title: "App.jsxを選んで、コミットする",
      example: "git add src/App.jsx",
      done: ({ after }) => {
        const repo = repoOf(after, ROOT)!;
        return (
          repo.branch !== "main" &&
          headCommit(repo)?.tree["src/App.jsx"] !==
            repo.commits[repo.branches.main]?.tree["src/App.jsx"]
        );
      },
    },
    {
      id: "push",
      title: "ブランチを、GitHubに送る",
      example: `git push -u origin ${FEATURE}`,
      done: ({ after }) =>
        Object.keys(after.servers[SLUG].branches).some(
          (name) => name !== "main",
        ),
    },
  ],
  finish:
    "GitHubに、mainとは別のブランチができました。このあとは、GitHubの画面でPull Requestを作ってmainに合わせます。",
};
