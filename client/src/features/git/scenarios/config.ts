import { headCommit } from "../engine/repo";
import { HOME } from "../engine/shell";
import type { World } from "../engine/types";
import type { Scenario } from "../core/scenario";
import { appendLine, ran, README_LINES, repoOf } from "./parts";

const ROOT = `${HOME}/practice`;
const nameIn = (world: World) =>
  repoOf(world, ROOT)?.config["user.name"] ?? world.config["user.name"];
const emailIn = (world: World) =>
  repoOf(world, ROOT)?.config["user.email"] ?? world.config["user.email"];

/** /git/environment/git: 最初の設定 */
export const CONFIG: Scenario = {
  id: "config",
  title: "名前とメールアドレスを設定する",
  hint: "Gitを入れた直後と同じ、名前が決まっていない状態です。README.mdは、もうステージに入れてあります。",
  setup: {
    steps: [
      "git init practice",
      "cd practice",
      { write: "README.md", content: "# practice\n" },
      "git add README.md",
    ],
  },
  actions: [appendLine("README.md", README_LINES, ROOT)],
  commands: [
    'git commit -m "Initial commit"',
    'git config --global user.name "Taro"',
    'git config --global user.email "taro@example.com"',
    "git config user.name",
    "git config --list",
    "git log",
  ],
  missions: [
    {
      id: "asked",
      title: "設定する前にコミットして、名前を聞かれるのを見る",
      example: 'git commit -m "Initial commit"',
      done: ({ result }) =>
        result.output.includes("Please tell me who you are"),
    },
    {
      id: "set",
      title: "名前とメールアドレスを設定する",
      example: 'git config --global user.name "Taro"',
      done: ({ after }) =>
        nameIn(after) !== undefined && emailIn(after) !== undefined,
    },
    {
      id: "check",
      title: "設定した値を表示して確かめる",
      example: "git config user.name",
      done: (check) => {
        const name = nameIn(check.after);
        return (
          ran(check, "git config") &&
          name !== undefined &&
          check.result.output.includes(name)
        );
      },
    },
    {
      id: "commit",
      title: "もう一度コミットし、記録に名前が残ったことを確かめる",
      example: "git log",
      done: (check) =>
        (ran(check, "git log") || ran(check, "git show")) &&
        headCommit(repoOf(check.after, ROOT)!) !== undefined &&
        check.result.output.includes("Author:"),
    },
  ],
  finish:
    "この設定は、自分のPCで最初に1回だけ行います。--globalを付けたので、どのリポジトリでも同じ名前が使われます。",
};
