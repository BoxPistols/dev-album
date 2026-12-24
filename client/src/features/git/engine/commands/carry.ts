import { headHash, headTree } from "../repo";
import type { Repo, Result, Tree, World } from "../types";
import { done, failed, moveHead, save, workOf, type Ctx } from "./base";

export interface Carried {
  index: Tree;
  work: Tree;
  /** 記録していない変更があって、上書きを止めるファイル */
  blocked: string[];
  /** Gitが追いかけていないのに、上書きされてしまうファイル */
  untracked: string[];
}

/**
 * いまのコミットからtoへ移るときの、ステージと作業ツリー。
 * 2つのコミットで同じファイルは、記録していない変更もそのまま持っていく
 */
export function carry(repo: Repo, work: Tree, to: Tree): Carried {
  const head = headTree(repo);
  const index: Record<string, string> = { ...repo.index };
  const next: Record<string, string> = { ...work };
  const blocked: string[] = [];
  const untracked: string[] = [];
  const paths = new Set([...Object.keys(head), ...Object.keys(to)]);
  for (const path of [...paths].sort()) {
    if (head[path] === to[path]) continue;
    const settled = index[path] === to[path];
    if (settled) continue;
    if (index[path] === undefined && head[path] === undefined) {
      if (work[path] !== undefined) {
        untracked.push(path);
        continue;
      }
    } else if (index[path] !== head[path] || work[path] !== index[path]) {
      if (work[path] !== undefined || index[path] !== head[path]) {
        blocked.push(path);
        continue;
      }
    }
    if (to[path] === undefined) {
      delete index[path];
      delete next[path];
    } else {
      index[path] = to[path];
      next[path] = to[path];
    }
  }
  return { index, work: next, blocked, untracked };
}

/** 記録していない変更や、同じ名前のファイルを上書きしそうなときは、始める前に止まる */
export function blockedBy(
  ctx: Ctx,
  { blocked, untracked }: Carried,
  verb: "checkout" | "merge",
): Result | null {
  if (blocked.length === 0 && untracked.length === 0) return null;
  const before = verb === "checkout" ? "switch branches" : "merge";
  const list = (files: string[]) => files.map((path) => `\t${path}`);
  return failed(
    ctx.world,
    [
      ...(blocked.length
        ? [
            `error: Your local changes to the following files would be overwritten by ${verb}:`,
            ...list(blocked),
            `Please commit your changes or stash them before you ${before}.`,
          ]
        : []),
      ...(untracked.length
        ? [
            `error: The following untracked working tree files would be overwritten by ${verb}:`,
            ...list(untracked),
            `Please move or remove them before you ${before}.`,
          ]
        : []),
      "Aborting",
    ],
    blocked.length
      ? `${blocked.join("、")}に、記録していない変更があります。先にコミットするか、git stashで脇に置きます。`
      : `${untracked.join("、")}は、${verb === "checkout" ? "移る先" : "取り込む側"}にもあるファイルです。上書きを防ぐために止まりました。`,
  );
}

export const blockedByMerge = (ctx: Ctx, moved: Carried) =>
  blockedBy(ctx, moved, "merge");

/** ステージに入れたあとで直したファイルがあり、始める前には戻せない */
function notUpToDate(ctx: Ctx): string | undefined {
  const { index } = ctx.repo;
  const head = headTree(ctx.repo);
  const work = workOf(ctx);
  return Object.keys(index)
    .sort()
    .find(
      (path) =>
        index[path] !== head[path] &&
        work[path] !== undefined &&
        work[path] !== index[path],
    );
}

/** マージか取り消しをやめて、始める前に戻す */
export function abortPending(ctx: Ctx, text: string): Result {
  const dirty = notUpToDate(ctx);
  return dirty === undefined
    ? done(beforePending(ctx), "", text)
    : failed(
        ctx.world,
        [
          `error: Entry '${dirty}' not uptodate. Cannot merge.`,
          "fatal: Could not reset index file to revision 'HEAD'.",
        ],
        `${dirty}に、git addしたあとで直した変更があるので、止まりました。もう一度「git add ${dirty}」をしてから、やめます。`,
      );
}

function beforePending(ctx: Ctx): World {
  const { repo } = ctx;
  const head = headTree(repo);
  const work: Record<string, string> = { ...workOf(ctx) };
  for (const path of new Set([
    ...Object.keys(head),
    ...Object.keys(repo.index),
    ...Object.keys(repo.conflicts),
  ])) {
    const touched =
      repo.conflicts[path] !== undefined || repo.index[path] !== head[path];
    if (!touched) continue;
    if (head[path] === undefined) delete work[path];
    else work[path] = head[path];
  }
  return save(
    ctx,
    {
      ...moveHead(repo, headHash(repo)!, "reset: moving to HEAD"),
      origHead: headHash(repo)!,
      index: head,
      conflicts: {},
      pending: null,
    },
    work,
  );
}
