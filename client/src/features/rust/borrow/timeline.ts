/** 借用が続く行の範囲。行は1始まり */
export interface Span {
  from: number;
  to: number;
}

/** 名前が最初に出る行から、最後に出る行まで。借用は、最後に使った行で終わる */
export function spanOf(source: string, name: string): Span {
  const used = new RegExp(`\\b${name}\\b`);
  const lines = source.split("\n");
  return {
    from: lines.findIndex((line) => used.test(line)) + 1,
    to: lines.findLastIndex((line) => used.test(line)) + 1,
  };
}

/** 2つの範囲が重なる行。重ならなければundefined */
export function overlapOf(a: Span, b: Span): Span | undefined {
  const from = Math.max(a.from, b.from);
  const to = Math.min(a.to, b.to);
  return from <= to ? { from, to } : undefined;
}
