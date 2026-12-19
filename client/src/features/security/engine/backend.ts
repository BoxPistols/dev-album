// 画面から模擬の世界（World）を操作する窓口。
// ブラウザではWeb Workerの中で世界を動かす。単体テストはcreateDirectBackend()で同じスレッドで動かす。
// 学習者が書き換えたサーバーのコードは世界の中で実行されるので、終わらないループを書いても
// 画面は固まらず、時間切れでWorkerごと止めて作り直す。

import { getScenario } from "../labs";
import { createHeadlessDriver, runTests, type TestOutcome } from "./driver";
import type {
  Actor,
  BrowserRequestInit,
  BrowserResult,
  LabDriver,
  LabState,
} from "./types";
import { World } from "./world";

export interface LabSnapshot {
  state: LabState;
  /** 達成した攻撃のミッションのid */
  achieved: string[];
}

export interface LabBackend {
  /** 世界を作り直し、シナリオの準備（setup）まで済ませる */
  init(scenarioId: string, code: string): Promise<{ compileError?: string }>;
  request(actor: Actor, init: BrowserRequestInit): Promise<BrowserResult>;
  victim(actionId: string, input: string): Promise<void>;
  snapshot(): Promise<LabSnapshot>;
  runTests(scenarioId: string, code: string): Promise<TestOutcome[]>;
  dispose(): void;
}

type Method = Exclude<keyof LabBackend, "dispose">;

/** Workerの中と単体テストの両方で使う、世界への振り分け */
export class WorldHost {
  private world: World | null = null;
  private lab: LabDriver | null = null;
  private scenarioId = "";

  async call(method: Method, args: unknown[]): Promise<unknown> {
    if (method === "init") {
      const [scenarioId, code] = args as [string, string];
      const scenario = getScenario(scenarioId);
      this.scenarioId = scenarioId;
      this.world = new World(scenario, code);
      this.lab = createHeadlessDriver(this.world);
      const compileError = this.world.snapshot().compileError;
      if (!compileError && scenario.setup) await scenario.setup(this.lab);
      // 準備の通信は学習者の操作ではないので、記録から外す
      this.world.network.length = 0;
      this.world.attackerLog.length = 0;
      return { compileError };
    }
    if (method === "runTests") {
      const [scenarioId, code] = args as [string, string];
      return runTests(getScenario(scenarioId), code);
    }
    const world = this.world;
    const lab = this.lab;
    if (!world || !lab) throw new Error("演習がまだ初期化されていません");
    const scenario = getScenario(this.scenarioId);
    switch (method) {
      case "request":
        return world.browserRequest(
          args[0] as Actor,
          args[1] as BrowserRequestInit,
        );
      case "victim": {
        const action = scenario.victimActions?.find((a) => a.id === args[0]);
        if (!action)
          throw new Error(`被害者の行動が見つかりません: ${String(args[0])}`);
        await action.run(lab, args[1] as string);
        return undefined;
      }
      case "snapshot": {
        const state = world.snapshot();
        const achieved = scenario.missions
          .filter((m) => m.phase === "attack" && m.check?.(state))
          .map((m) => m.id);
        return { state, achieved };
      }
    }
  }
}

const METHODS: Method[] = ["init", "request", "victim", "snapshot", "runTests"];

function build(
  call: (method: Method, args: unknown[]) => Promise<unknown>,
  dispose: () => void,
): LabBackend {
  const backend: Record<string, unknown> = { dispose };
  for (const method of METHODS) {
    backend[method] = (...args: unknown[]) => call(method, args);
  }
  return backend as unknown as LabBackend;
}

/** Workerを使わず、同じスレッドで世界を動かす。単体テスト用 */
export function createDirectBackend(): LabBackend {
  const host = new WorldHost();
  return build(
    async (method, args) => {
      // Workerを挟んだときと同じく、戻り値は複製して渡す
      const value = await host.call(method, args);
      return value === undefined ? undefined : structuredClone(value);
    },
    () => undefined,
  );
}

export class LabTimeoutError extends Error {
  constructor() {
    super(
      "サーバーの処理が時間内に終わりませんでした。終わらないループがないか確かめてください",
    );
    this.name = "LabTimeoutError";
  }
}

const CALL_TIMEOUT_MS = 4000;
const TESTS_TIMEOUT_MS = 20000;

export function createWorkerBackend(): LabBackend {
  let worker: Worker | null = null;
  let nextId = 1;
  const pending = new Map<
    number,
    {
      resolve: (value: unknown) => void;
      reject: (error: unknown) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();

  const start = (): Worker => {
    const created = new Worker(new URL("./lab.worker.ts", import.meta.url), {
      type: "module",
    });
    created.onmessage = (
      event: MessageEvent<{ id: number; value?: unknown; error?: string }>,
    ) => {
      const entry = pending.get(event.data.id);
      if (!entry) return;
      pending.delete(event.data.id);
      clearTimeout(entry.timer);
      if (event.data.error !== undefined)
        entry.reject(new Error(event.data.error));
      else entry.resolve(event.data.value);
    };
    return created;
  };

  const stop = () => {
    worker?.terminate();
    worker = null;
    pending.forEach((entry) => {
      clearTimeout(entry.timer);
      entry.reject(new LabTimeoutError());
    });
    pending.clear();
  };

  return build(
    (method, args) =>
      new Promise((resolve, reject) => {
        worker ??= start();
        const id = nextId++;
        const timer = setTimeout(
          stop,
          method === "runTests" ? TESTS_TIMEOUT_MS : CALL_TIMEOUT_MS,
        );
        pending.set(id, { resolve, reject, timer });
        worker.postMessage({ id, method, args });
      }),
    stop,
  );
}

/** 画面用。学習者のコードを時間制限つきで動かすため、Workerが必須 */
export function createBackend(): LabBackend {
  // 同じスレッドで動かすと終わらないループで画面が固まるので、代わりに失敗させる
  if (typeof Worker === "undefined") {
    throw new Error(
      "このブラウザはWeb Workerに対応していないため、演習を動かせません",
    );
  }
  return createWorkerBackend();
}
