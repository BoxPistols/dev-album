// 決めておいた手順を、最初から順に実行する。
// 端末の初期状態を作るのにも、本物のgitと比べる記録を作るのにも使う。
import { absolute } from "./commands/base";
import { editOnGitHub, withServer } from "./github";
import { HOME, run } from "./shell";
import type { Person, Result, Stamp, World } from "./types";

/** 打つ1行 */
type Line = string;

/** エディタで書いたことにする、ファイルの中身。場所は、いまいるフォルダから見たパスか、絶対パス */
export interface WriteStep {
  write: string;
  content: string;
}

/** GitHubの上で、ほかの人がしたコミット */
export interface GitHubStep {
  github: string;
  branch?: string;
  path: string;
  content: string;
  message: string;
  /** 書いていないときは、もう1人の人（Hanako） */
  by?: Person;
}

export type FlowStep = Line | WriteStep | GitHubStep;

export interface Flow {
  /** GitHubに用意しておく、空のリポジトリ */
  servers?: readonly string[];
  config?: Readonly<Record<string, string>>;
  steps: readonly FlowStep[];
}

export const TARO = {
  "user.name": "Taro",
  "user.email": "taro@example.com",
} as const;

/** GitHubの上で作業する、もう1人 */
export const HANAKO: Person = { name: "Hanako", email: "hanako@example.com" };

/** 2026-04-06 10:00 +0900から、手順ごとに5分ずつ進む */
export const flowClock = (step: number): Stamp => ({
  seconds: 1775437200 + step * 300,
  offset: 540,
});

export const emptyWorld = ({
  servers = [],
  config = {},
}: Partial<Flow> = {}): World =>
  servers.reduce<World>(
    (world, slug) => withServer(world, slug, { commits: {}, branches: {} }),
    { cwd: HOME, files: {}, dirs: [], repos: {}, config, servers: {} },
  );

/** ファイルの中身を置き換える。打たなくてもできる編集に使う */
export const writeFile = (
  world: World,
  path: string,
  content: string,
): World => ({
  ...world,
  files: { ...world.files, [absolute(world.cwd, path)]: content },
});

export function applyStep(world: World, step: FlowStep, now: Stamp): Result {
  if (typeof step === "string") return run(world, step, now);
  const next =
    "write" in step
      ? writeFile(world, step.write, step.content)
      : editOnGitHub(
          world,
          step.github,
          {
            branch: step.branch ?? "main",
            path: step.path,
            change: () => step.content,
            message: step.message,
            by: step.by ?? HANAKO,
          },
          now,
        );
  return { world: next, output: "", ok: true };
}

export function replay(flow: Flow): { world: World; results: Result[] } {
  const results: Result[] = [];
  let world = emptyWorld(flow);
  flow.steps.forEach((step, i) => {
    const result = applyStep(world, step, flowClock(i));
    results.push(result);
    ({ world } = result);
  });
  return { world, results };
}
