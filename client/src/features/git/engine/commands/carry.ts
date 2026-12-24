import { headHash, headTree } from "../repo";
import type { Repo, Tree, World } from "../types";
import { moveHead, save, workOf, type Ctx } from "./base";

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
    const settled = index[path] === to[path] && head[path] !== undefined;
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

/** マージか取り消しをやめて、始める前に戻す */
export function abortPending(ctx: Ctx): World {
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
