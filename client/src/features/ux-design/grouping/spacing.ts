export interface Spacing {
  /** 名前と時間の間（px） */
  inner: number;
  /** 項目と項目の間（px） */
  outer: number;
  /** 行間（文字の大きさの何倍か） */
  leading: number;
  /** 文字の大きさ（px） */
  size: number;
}

export const HOURS = [
  { name: "モーニング", time: "7:00〜11:00" },
  { name: "ランチ", time: "11:30〜14:00" },
  { name: "ディナー", time: "17:30〜22:00" },
] as const;

/**
 * 目に見える間。行間を広げると、文字の上下にも空きが付くので、その分を足す
 */
export function visibleGaps({ inner, outer, leading, size }: Spacing) {
  const line = (leading - 1) * size;
  return { inner: inner + line, outer: outer + line };
}

export type Grouping = "reversed" | "same" | "weak" | "clear";

/** 境目は、この教材の目安 */
export function judge(spacing: Spacing): { ratio: number; grouping: Grouping } {
  const { inner, outer } = visibleGaps(spacing);
  const ratio = outer / inner;
  const grouping =
    ratio < 0.85
      ? "reversed"
      : ratio <= 1.25
        ? "same"
        : ratio < 2
          ? "weak"
          : "clear";
  return { ratio, grouping };
}

const [morning, lunch] = HOURS;

export const READING: Record<Grouping, string> = {
  reversed: `「${morning.time}」が、下の「${lunch.name}」に近い。${lunch.name}が朝の時間に読める`,
  same: `「${morning.time}」が、「${morning.name}」と「${lunch.name}」のどちらの時間か、間からは決まらない`,
  weak: "名前と時間は組に見えるが、項目の切れ目は弱い",
  clear: "名前と時間が1つの組になり、3つの項目に分かれて見える",
};
