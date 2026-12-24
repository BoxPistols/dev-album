import {
  VISIONS,
  colorDifference,
  rgbOf,
  seenAs,
  toHex,
  type Vision,
} from "../core/color";

export const STATUSES = [
  { label: "空きあり", mark: "○" },
  { label: "残りわずか", mark: "△" },
  { label: "満席", mark: "×" },
] as const;

/** STATUSESと同じ順の3色 */
export type Palette = readonly [string, string, string];

export const PALETTES: readonly { label: string; value: Palette }[] = [
  { label: "緑・黄・赤", value: ["#4D9A3F", "#C9A227", "#D0573F"] },
  { label: "青・黄・赤茶", value: ["#1D6FB8", "#F2C14E", "#B5451B"] },
  { label: "明るさに差を付ける", value: ["#FCE8B2", "#E8833A", "#7A1F3D"] },
];

/** 離れて見ても違いが分かる差。この教材の目安 */
export const CLEAR = 0.1;

/** 1週間の予約の空き。数字はSTATUSESの番号 */
export const WEEK = [
  { day: "月", status: 0 },
  { day: "火", status: 2 },
  { day: "水", status: 1 },
  { day: "木", status: 0 },
  { day: "金", status: 2 },
  { day: "土", status: 2 },
  { day: "日", status: 1 },
] as const;

const PAIRS = [
  [0, 1],
  [0, 2],
  [1, 2],
] as const;

/** その見え方での3色と、いちばん近い2色の差 */
export function look(palette: Palette, vision: Vision) {
  const seen = palette.map((hex) => seenAs(rgbOf(hex), vision));
  const [closest] = PAIRS.map(([a, b]) => ({
    names: [STATUSES[a].label, STATUSES[b].label] as const,
    difference: colorDifference(seen[a], seen[b]),
  })).sort((x, y) => x.difference - y.difference);
  return { colors: seen.map(toHex), closest };
}

/** 5つの見え方を通して、いちばん小さい差 */
export function smallestDifference(palette: Palette): number {
  return Math.min(
    ...VISIONS.map(({ id }) => look(palette, id).closest.difference),
  );
}
