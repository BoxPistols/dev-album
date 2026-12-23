// 明細アプリのファイルから、ページに載せる部分を取り出す。
// 手で写すと、アプリを直したときにページだけが古くなる。

const indentOf = (line: string) => line.length - line.trimStart().length;

function dedent(lines: string[]): string {
  const width = Math.min(...lines.filter((l) => l.trim()).map(indentOf));
  return lines.map((line) => line.slice(width)).join("\n");
}

function findLine(lines: string[], text: string, from = 0): number {
  const at = lines.findIndex((line, i) => i >= from && line.includes(text));
  if (at < 0) throw new Error(`「${text}」を含む行が見つからない`);
  return at;
}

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

/** fromを含む行から、toを含む行までを取り出す */
export function excerpt(source: string, from: string, to: string): string {
  const lines = source.split("\n");
  const first = findLine(lines, from);
  return dedent(lines.slice(first, findLine(lines, to, first) + 1));
}
