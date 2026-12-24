/** 指示の3つの部分。それぞれ、あいまいに言うか、名前で言うかを選ぶ */
export interface Words {
  color: "vague" | "token";
  part: "vague" | "component";
  /** 新しく作らないことを、書き添えるか */
  limit: "none" | "written";
}

export const COLOR_WORDS = [
  { label: "青っぽく", value: "vague" },
  { label: "color/actionを使って", value: "token" },
] as const;

export const PART_WORDS = [
  { label: "予約ボタンみたいなの", value: "vague" },
  { label: "Button（Primary、Medium）", value: "component" },
] as const;

export const LIMIT_WORDS = [
  { label: "書かない", value: "none" },
  { label: "新しい色や部品は作らないで", value: "written" },
] as const;

/** あいまいに言ったときに、毎回変わるところ。4回分の作例 */
const BLUES = ["#3B82F6", "#0EA5E9", "#1E40AF", "#6366F1"] as const;
const SHAPES = [
  { radius: 4, paddingX: 12, size: 14 },
  { radius: 999, paddingX: 24, size: 16 },
  { radius: 12, paddingX: 16, size: 18 },
  { radius: 0, paddingX: 20, size: 13 },
] as const;
/** Buttonコンポーネントの、決まった形 */
const DEFINED = { radius: 8, paddingX: 16, size: 14 } as const;
/** 頼んでいないのに足された飾り。止める言葉が無いときの作例 */
const EXTRAS = [null, "NEW", null, "人気"] as const;

export interface Result {
  color: string;
  radius: number;
  paddingX: number;
  size: number;
  extra: string | null;
}

/** 同じ指示を4回出したときの結果。決まっている所はそろい、決まっていない所はばらつく */
export function fourResults(words: Words, brand: string): Result[] {
  return BLUES.map((blue, i) => ({
    color: words.color === "token" ? brand : blue,
    ...(words.part === "component" ? DEFINED : SHAPES[i]),
    extra: words.limit === "written" ? null : EXTRAS[i],
  }));
}

const kinds = (values: readonly unknown[]) => new Set(values).size;

/** 4つの結果が、何種類に分かれたか */
export function countKinds(results: readonly Result[]) {
  return {
    colors: kinds(results.map(({ color }) => color)),
    shapes: kinds(
      results.map(
        ({ radius, paddingX, size }) => `${radius},${paddingX},${size}`,
      ),
    ),
    extras: results.filter(({ extra }) => extra !== null).length,
  };
}

/** 選んだ言葉をつないだ、指示の文 */
export function sentence(words: Words): string {
  const color =
    words.color === "token" ? "背景はcolor/actionを使って" : "青っぽくして";
  const part =
    words.part === "component"
      ? "既存のButton（Primary、Medium）を置き、"
      : "予約ボタンみたいなのを置いて、";
  const limit =
    words.limit === "written" ? "新しい色や部品は作らないでください。" : "";
  return `${part}${color}ください。${limit}`;
}
