export interface Selected {
  code: string;
  start: number;
  end: number;
}

/** Tabを押したときの字下げ。Shift+Tabでは、行頭の空白を2つ減らす。変わらないときはnull */
export function indent(
  { code, start, end }: Selected,
  outdent: boolean,
): Selected | null {
  if (!outdent) {
    return {
      code: `${code.slice(0, start)}  ${code.slice(end)}`,
      start: start + 2,
      end: start + 2,
    };
  }
  const lineStart = code.lastIndexOf("\n", start - 1) + 1;
  if (!code.startsWith("  ", lineStart)) return null;
  return {
    code: code.slice(0, lineStart) + code.slice(lineStart + 2),
    start: Math.max(lineStart, start - 2),
    end: Math.max(lineStart, end - 2),
  };
}
