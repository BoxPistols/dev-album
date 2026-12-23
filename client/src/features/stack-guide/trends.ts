import data from "./trends.json";
import type { StackGuide } from "./guides";

export interface Series {
  name: string;
  values: readonly (number | null)[];
}

/** 使用率の推移。技術ごとに1本 */
export function usageOf({ of, items }: NonNullable<StackGuide["usage"]>) {
  const { respondents, years, usage } = data[of];
  const all: Record<string, readonly (number | null)[]> = usage;
  return {
    respondents,
    years: years as readonly number[],
    series: items.map((name): Series => ({ name, values: all[name] })),
  };
}

/** 日本で、その言語のあるリポジトリに書いた人の数と、何倍になったか */
export function japanOf(items: NonNullable<StackGuide["japan"]>) {
  return items.map((name) => {
    const [before, after] = data.japan.people[name];
    return { name, before, after, times: after / before };
  });
}

/** npmから取得された回数。多い順 */
export function npmDownloads() {
  return Object.entries(data.npm.downloads)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

/** 縦に並べる名前が重ならないように、間をあける。元の順番は変えない */
export function spread(
  positions: readonly number[],
  gap: number,
  max: number,
): number[] {
  const order = positions
    .map((_, i) => i)
    .sort((a, b) => positions[a] - positions[b]);
  const placed = [...positions];
  for (let i = 1; i < order.length; i++) {
    placed[order[i]] = Math.max(placed[order[i]], placed[order[i - 1]] + gap);
  }
  // 下にはみ出した分は、下から順に押し上げる
  let limit = max;
  for (const i of [...order].reverse()) {
    placed[i] = Math.min(placed[i], limit);
    limit = placed[i] - gap;
  }
  return placed;
}

export const TRENDS = data;
