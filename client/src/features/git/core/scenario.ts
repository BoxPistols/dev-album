// 端末を置くページごとの、初期状態・編集・ミッションの形
import type { Flow, FlowStep } from "../engine/replay";
import type { Result, World } from "../engine/types";

/** コマンドを知らなくてもできる、ファイルやGitHubの操作 */
export interface EditAction {
  id: string;
  label: string;
  /** 端末の記録に出す、したことの1文 */
  said: string;
  /** 誰がどこでする操作か */
  where: "editor" | "github";
  /** 起きること。いまできないときはnull */
  step: (world: World) => Exclude<FlowStep, string> | null;
  /** できないときに出す理由 */
  blocked?: string;
}

/** ミッションの判定に渡す、1回の操作の前と後 */
export interface Check {
  before: World;
  after: World;
  /** 打った行。編集のときはnull */
  line: string | null;
  result: Result;
}

export interface Mission {
  id: string;
  title: string;
  /** 打つコマンドの例 */
  example: string;
  done: (check: Check) => boolean;
}

export interface Scenario {
  id: string;
  title: string;
  /** 何をすると何が起きるか */
  hint: string;
  setup: Flow;
  actions: readonly EditAction[];
  /** ボタンで入れられるコマンド */
  commands: readonly string[];
  missions: readonly Mission[];
  /** 全部達成したときに出す、次にすること */
  finish: string;
}
