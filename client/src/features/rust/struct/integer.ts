export interface IntegerType {
  name: "u8" | "u16" | "i64";
  min: bigint;
  max: bigint;
  /** 画面に出す範囲 */
  range: string;
}

/** Rowで使う整数の型 */
export const INTEGERS: IntegerType[] = [
  { name: "u8", min: 0n, max: 255n, range: "0〜255" },
  { name: "u16", min: 0n, max: 65535n, range: "0〜65535" },
  {
    name: "i64",
    min: -(2n ** 63n),
    max: 2n ** 63n - 1n,
    range: "約−922京〜約922京",
  },
];

export const EXAMPLES = [
  { label: "金額", value: "1290" },
  { label: "月", value: "09" },
  { label: "返金", value: "-1290" },
  { label: "カンマ入りの金額", value: "1,290" },
];

type Parsed =
  | { ok: true; value: bigint }
  | { ok: false; reason: "empty" | "digit" | "large" | "small" };

/** Rustのparseと同じ決まりで、文字列を整数にする */
export function parseInteger(text: string, { min, max }: IntegerType): Parsed {
  if (text === "") return { ok: false, reason: "empty" };
  const minus = min < 0n && text.startsWith("-");
  const digits = minus || text.startsWith("+") ? text.slice(1) : text;
  if (digits === "") return { ok: false, reason: "digit" };
  let value = 0n;
  for (const c of digits) {
    if (c < "0" || c > "9") return { ok: false, reason: "digit" };
    value = value * 10n + BigInt(c);
    if (minus && -value < min) return { ok: false, reason: "small" };
    if (!minus && value > max) return { ok: false, reason: "large" };
  }
  return { ok: true, value: minus ? -value : value };
}

/** 画面に出す結果と、数にならない理由 */
export function explain(
  text: string,
  type: IntegerType,
): { ok: boolean; message: string } {
  const parsed = parseInteger(text, type);
  if (parsed.ok) return { ok: true, message: `${parsed.value}になる` };
  const minus = type.min === 0n && /^-\d+$/.test(text);
  const reason = {
    empty: "文字が無い",
    digit: minus ? "0より小さい数は入らない" : "数字でない文字がある",
    large: type.name === "i64" ? "大きすぎて入らない" : `${type.max}より大きい`,
    small: "小さすぎて入らない",
  }[parsed.reason];
  return { ok: false, message: `止まる: ${reason}` };
}
