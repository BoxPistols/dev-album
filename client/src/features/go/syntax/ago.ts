import dateSource from "@tutorials/go/step-03-syntax/date.go?raw";
import { goItem } from "../core/go-source";

/** 図に出すコード。agoのswitchの部分 */
export const AGO_SOURCE = goItem(dateSource, "switch {");

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** 日付で出すときの、図の中の「いま」 */
const NOW = Date.UTC(2026, 11, 23, 3);

export interface AgoResult {
  text: string;
  /** 当てはまったcaseの行（1始まり） */
  line: number;
}

/** Goのagoと同じ判定。どのcaseに当てはまったかも返す */
export function traceAgo(seconds: number): AgoResult {
  const floor = (unit: number) => Math.floor(seconds / unit);
  const cases: [limit: number, text: () => string][] = [
    [MINUTE, () => "たった今"],
    [HOUR, () => `${floor(MINUTE)}分前`],
    [DAY, () => `${floor(HOUR)}時間前`],
    [7 * DAY, () => `${floor(DAY)}日前`],
  ];
  const at = cases.findIndex(([limit]) => seconds < limit);
  // switchの行の次から、caseが2行おきに並ぶ
  const line = 2 + 2 * (at < 0 ? cases.length : at);
  if (at >= 0) return { text: cases[at][1](), line };
  const date = new Date(NOW - seconds * 1000);
  return {
    text: `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日`,
    line,
  };
}

/** つまみの目盛り。短い時間ほど細かく動かせるようにする */
export const PASSED: readonly { label: string; seconds: number }[] = [
  ...[10, 40, 59].map((n) => ({ label: `${n}秒`, seconds: n })),
  ...[1, 5, 30, 59].map((n) => ({ label: `${n}分`, seconds: n * MINUTE })),
  ...[1, 3, 9, 23].map((n) => ({ label: `${n}時間`, seconds: n * HOUR })),
  ...[1, 2, 6, 7, 30].map((n) => ({ label: `${n}日`, seconds: n * DAY })),
];
