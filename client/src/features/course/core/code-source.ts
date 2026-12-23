// 講座のアプリのファイルから、ページに載せる部分を取り出す。
// 手で写すと、アプリを直したときにページだけが古くなる。

export const indentOf = (line: string) => line.length - line.trimStart().length;

export function dedent(lines: string[]): string {
  const width = Math.min(...lines.filter((l) => l.trim()).map(indentOf));
  return lines.map((line) => line.slice(width)).join("\n");
}

export function findLine(lines: string[], text: string, from = 0): number {
  const at = lines.findIndex((line, i) => i >= from && line.includes(text));
  if (at < 0) throw new Error(`「${text}」を含む行が見つからない`);
  return at;
}

/** fromを含む行から、toを含む行までを取り出す */
export function excerpt(source: string, from: string, to: string): string {
  const lines = source.split("\n");
  const first = findLine(lines, from);
  return dedent(lines.slice(first, findLine(lines, to, first) + 1));
}
