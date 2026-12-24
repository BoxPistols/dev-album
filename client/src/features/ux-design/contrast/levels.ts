import { contrast, rgbOf } from "../core/color";

export interface Level {
  text: "通常の文字" | "大きな文字";
  level: "AA" | "AAA";
  /** 必要な比 */
  need: number;
}

/** WCAG 2.2の達成基準1.4.3（AA）と1.4.6（AAA） */
export const LEVELS: readonly Level[] = [
  { text: "通常の文字", level: "AA", need: 4.5 },
  { text: "通常の文字", level: "AAA", need: 7 },
  { text: "大きな文字", level: "AA", need: 3 },
  { text: "大きな文字", level: "AAA", need: 4.5 },
];

export interface ColorPair {
  text: string;
  background: string;
}

export const EXAMPLES: readonly { label: string; value: ColorPair }[] = [
  {
    label: "白に薄い灰色",
    value: { text: "#9CA3AF", background: "#FFFFFF" },
  },
  {
    label: "緑のボタン",
    value: { text: "#FFFFFF", background: "#16A34A" },
  },
  {
    label: "オレンジのボタン",
    value: { text: "#FFFFFF", background: "#F97316" },
  },
];

/** 比と、基準ごとの合否。合否は丸めない比で決める */
export function check({ text, background }: ColorPair) {
  const ratio = contrast(rgbOf(text), rgbOf(background));
  return {
    ratio,
    results: LEVELS.map((level) => ({ ...level, pass: ratio >= level.need })),
  };
}
