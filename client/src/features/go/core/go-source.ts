import { dedent, findLine } from "@/features/course/core/code-source";

export { excerpt } from "@/features/course/core/code-source";

/** startを含む行から始まる項目（関数・型・まとめた定数など）を、直前のコメントごと取り出す */
export function goItem(source: string, start: string): string {
  const lines = source.split("\n");
  const at = findLine(lines, start);
  let first = at;
  while (first > 0 && /^\s*\/\//.test(lines[first - 1])) first--;
  const indent = /^\s*/.exec(lines[at])![0];
  const oneLine = !/[{(]$/.test(lines[at]);
  const last = oneLine
    ? at
    : lines.findIndex(
        (line, i) =>
          i > at && [`${indent}}`, `${indent})`, `${indent}})`].includes(line),
      );
  if (last < 0) throw new Error(`「${start}」の終わりが見つからない`);
  return dedent(lines.slice(first, last + 1));
}

/** 複数の項目を取り出し、1行空けて並べる */
export const goItems = (source: string, ...starts: string[]) =>
  starts.map((start) => goItem(source, start)).join("\n\n");
