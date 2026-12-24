import type { MockApi, NextSample, Step } from "./types";

/** 「サーバーの外の条件」の欄で選べる値 */

const DELAYS = [0, 300, 1000, 3000];

export const delaysOf = ({ delay }: Pick<MockApi, "delay">): number[] =>
  [...new Set([...DELAYS, delay])].sort((a, b) => a - b);

export const delayLabel = (delay: number): string => (delay === 0 ? "すぐ" : `${delay / 1000}秒`);

export const clockLabel = (seconds: number): string =>
  seconds >= 3600 ? `${seconds / 3600}時間` : seconds >= 60 ? `${seconds / 60}分` : `${seconds}秒`;

/** その操作を、学習者が画面から行えないなら、理由を返す */
export function stepProblem(step: Step, { apis = [], clock = [], mode }: NextSample): string | null {
  if ("clock" in step) return clock.includes(step.clock) ? null : `clockに${step.clock}がありません`;
  if ("build" in step) return mode === "production" ? null : "ビルドするボタンは、modeがproductionの見本だけにあります";
  if ("api" in step) {
    const api = apis.find(({ url }) => url === step.api);
    if (!api) return `apisに${step.api}がありません`;
    if (step.delay !== undefined && !delaysOf(api).includes(step.delay)) return `返事までの時間に${step.delay}ミリ秒がありません`;
  }
  return null;
}
