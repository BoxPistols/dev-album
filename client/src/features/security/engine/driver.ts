// 画面を使わずに演習を動かす窓口。単体テストと、Workerの中でのテスト実行が使う。
// ページ内のスクリプトは動かない（描画しない）ので、visitは使えない。

import type {
  Actor,
  BrowserRequestInit,
  BrowserResult,
  LabDriver,
  LabTest,
  LabTestResult,
  Scenario,
} from "./types";
import { World } from "./world";

export function createHeadlessDriver(world: World): LabDriver {
  return {
    canRender: false,
    async navigate(
      actor: Actor,
      init: BrowserRequestInit | string,
    ): Promise<BrowserResult> {
      const request = typeof init === "string" ? { url: init } : init;
      return world.browserRequest(actor, { kind: "navigate", ...request });
    },
    async visit(): Promise<BrowserResult> {
      throw new Error(
        "ページのスクリプトを動かすテストは、ブラウザ上でだけ実行できます",
      );
    },
    async raw(request) {
      return world.raw(request);
    },
    async state() {
      return world.snapshot();
    },
    async setTrapPage(path, html) {
      world.trapPages[path] = html;
    },
    async setCookie(actor, cookie) {
      world.setCookie(actor, cookie);
    },
    async clearCookies(actor) {
      world.clearCookies(actor);
    },
    async advance(ms) {
      world.spend(ms);
    },
  };
}

/** 世界を作り、シナリオの準備（setup）まで済ませる */
export async function createWorld(
  scenario: Scenario,
  code: string,
): Promise<{ world: World; lab: LabDriver }> {
  const world = new World(scenario, code);
  const lab = createHeadlessDriver(world);
  if (scenario.setup) await scenario.setup(lab);
  return { world, lab };
}

export interface TestOutcome extends LabTestResult {
  id: string;
  label: string;
  kind: LabTest["kind"];
  /** ブラウザが要るテストを、描画できない環境で飛ばした */
  skipped?: boolean;
}

/**
 * コードに対してテストを1件ずつ実行する。
 * テスト同士が影響しないように、1件ごとに世界を作り直す
 */
export async function runTests(
  scenario: Scenario,
  code: string,
  makeDriver: (world: World) => LabDriver = createHeadlessDriver,
): Promise<TestOutcome[]> {
  const outcomes: TestOutcome[] = [];
  for (const test of scenario.tests) {
    const world = new World(scenario, code);
    const lab = makeDriver(world);
    const base = { id: test.id, label: test.label, kind: test.kind };
    if (test.needsBrowser && !lab.canRender) {
      outcomes.push({
        ...base,
        pass: true,
        skipped: true,
        detail: "ブラウザ上でだけ実行するテスト",
      });
      continue;
    }
    try {
      if (scenario.setup) await scenario.setup(lab);
      const compileError = world.snapshot().compileError;
      if (compileError) {
        outcomes.push({
          ...base,
          pass: false,
          detail: `コードを読み込めません: ${compileError}`,
        });
        continue;
      }
      outcomes.push({ ...base, ...(await test.run(lab)) });
    } catch (error) {
      outcomes.push({
        ...base,
        pass: false,
        detail: `テストの途中でエラー: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }
  return outcomes;
}
