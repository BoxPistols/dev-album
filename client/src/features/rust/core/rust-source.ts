import { dedent, findLine, indentOf } from "@/features/course/core/code-source";

export { excerpt } from "@/features/course/core/code-source";

/** startを含む行から始まる項目（関数・型・implなど）を、直前のコメントと属性ごと取り出す */
export function rustItem(source: string, start: string): string {
  const lines = source.split("\n");
  const at = findLine(lines, start);
  let first = at;
  while (first > 0 && /^\s*(\/\/|#\[)/.test(lines[first - 1])) first--;
  const close = `${" ".repeat(indentOf(lines[at]))}}`;
  const oneLine = /[;}]$/.test(lines[at]);
  const last = oneLine ? at : lines.indexOf(close, at);
  if (last < 0) throw new Error(`「${start}」の終わりが見つからない`);
  return dedent(lines.slice(first, last + 1));
}

/** 複数の項目を取り出し、1行空けて並べる */
export const rustItems = (source: string, ...starts: string[]) =>
  starts.map((start) => rustItem(source, start)).join("\n\n");
