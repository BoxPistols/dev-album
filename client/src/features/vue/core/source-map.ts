import type { LineMap } from "./types";

const BASE64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const DIGITS = new Map([...BASE64].map((char, value) => [char, value]));

/** ソースマップのVLQを1区切りぶん読む（1文字が6ビット。最上位が続きの印、最下位が符号） */
function decodeSegment(segment: string): number[] {
  const values: number[] = [];
  let value = 0;
  let shift = 0;
  for (const char of segment) {
    const digit = DIGITS.get(char) ?? 0;
    value += (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
      continue;
    }
    values.push(value & 1 ? -(value >> 1) : value >> 1);
    value = 0;
    shift = 0;
  }
  return values;
}

/**
 * ソースマップのmappingsを、「変換後の行 → 元の行」の表にする。
 * 知りたいのは行番号だけなので、同じ行の中では最初に出てくる対応を使う。
 */
export function decodeLineMap(mappings: string): LineMap {
  let sourceLine = 0;
  return mappings.split(";").map((line) => {
    let first = 0;
    for (const segment of line.split(",")) {
      const fields = decodeSegment(segment);
      if (fields.length < 4) continue;
      sourceLine += fields[2];
      if (first === 0) first = sourceLine + 1;
    }
    return first;
  });
}

/** 変換後の行（1から）を、元の行（1から）に直す。対応が無ければ、すぐ上の行で探す */
export function originalLine(
  map: LineMap | undefined,
  generatedLine: number | undefined,
): number | undefined {
  if (!map || !generatedLine) return undefined;
  for (let i = Math.min(generatedLine, map.length) - 1; i >= 0; i--) {
    if (map[i] > 0) return map[i];
  }
  return undefined;
}
