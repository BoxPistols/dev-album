// Tabで、打ちかけの言葉の続きを入れる。
import { findRoot } from "../engine/repo";
import { entriesOf, GIT_SUPPORTED, SHELL_SUPPORTED } from "../engine/shell";
import type { World } from "../engine/types";

const TAKES_BRANCH = ["switch", "checkout", "merge", "branch", "log", "push"];

function commonStart(words: readonly string[]): string {
  let start = words[0] ?? "";
  for (const word of words)
    while (!word.startsWith(start)) start = start.slice(0, -1);
  return start;
}

/** 続きを入れた1行。入れるものが無ければnull */
export function complete(world: World, line: string): string | null {
  const words = line.split(/ +/);
  const typed = words[words.length - 1];
  const before = line.slice(0, line.length - typed.length);
  if (words.length === 1 && typed === "") return null;
  const isGit = words[0] === "git";
  const candidates = () => {
    if (words.length === 1) return ["git", ...SHELL_SUPPORTED];
    if (isGit && words.length === 2) return GIT_SUPPORTED;
    const slash = typed.lastIndexOf("/") + 1;
    const files = entriesOf(
      world,
      `${world.cwd}/${typed.slice(0, slash)}`.replace(/\/$/, ""),
    )
      .filter((name) => name !== ".git/")
      .map((name) => typed.slice(0, slash) + name);
    const root = findRoot(world);
    const branches =
      root !== undefined && isGit && TAKES_BRANCH.includes(words[1])
        ? Object.keys(world.repos[root].branches)
        : [];
    return [...branches, ...files];
  };
  if (typed === "") return null;
  const hits = candidates().filter((word) => word.startsWith(typed));
  if (hits.length === 0) return null;
  const start = commonStart(hits);
  const isWhole = hits.length === 1 && !start.endsWith("/");
  const next = before + start + (isWhole ? " " : "");
  return next === line ? null : next;
}
