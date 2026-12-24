/** 1か所の変わったところ。数えるのは行の番号（0から） */
export interface Change {
  aStart: number;
  aEnd: number;
  bStart: number;
  bEnd: number;
}

/** 改行を付けたまま、行に分ける。gitは、改行で終わる行と終わらない行を別の行として扱う */
export const toLines = (content: string): string[] =>
  content.match(/[^\n]*\n|[^\n]+$/g) ?? [];

/** 残った行の印。trueは、相手に無い行（消えた行・増えた行） */
function markChanged(a: readonly string[], b: readonly string[]) {
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  const rows = a.length - head - tail;
  const cols = b.length - head - tail;
  // 後ろから数えた、共通する行の最大の数
  const common = Array.from(
    { length: rows + 1 },
    () => new Uint16Array(cols + 1),
  );
  for (let i = rows - 1; i >= 0; i--)
    for (let j = cols - 1; j >= 0; j--)
      common[i][j] =
        a[head + i] === b[head + j]
          ? common[i + 1][j + 1] + 1
          : Math.max(common[i + 1][j], common[i][j + 1]);

  const removed = a.map((_, i) => i >= head && i < head + rows);
  const added = b.map((_, j) => j >= head && j < head + cols);
  let i = 0;
  let j = 0;
  while (i < rows && j < cols) {
    if (a[head + i] === b[head + j]) {
      removed[head + i++] = false;
      added[head + j++] = false;
    } else if (common[i + 1][j] >= common[i][j + 1]) i++;
    else j++;
  }
  return { removed, added };
}

/** 同じ行が続くときに、変わったところを後ろへ寄せる（gitの並べ方に合わせる） */
function slideDown(lines: readonly string[], changed: boolean[]) {
  for (let end = lines.length - 1; end >= 0; end--) {
    if (!changed[end] || changed[end + 1]) continue;
    let start = end;
    while (start > 0 && changed[start - 1]) start--;
    let last = end;
    while (last + 1 < lines.length && lines[start] === lines[last + 1]) {
      changed[start++] = false;
      changed[++last] = true;
      while (changed[last + 1]) last++;
    }
    end = Math.min(end, start);
  }
}

export function diffLines(
  a: readonly string[],
  b: readonly string[],
): Change[] {
  const { removed, added } = markChanged(a, b);
  slideDown(a, removed);
  slideDown(b, added);
  const changes: Change[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (!removed[i] && !added[j]) {
      i++;
      j++;
      continue;
    }
    const change = { aStart: i, aEnd: i, bStart: j, bEnd: j };
    while (removed[i]) i++;
    while (added[j]) j++;
    changes.push({ ...change, aEnd: i, bEnd: j });
  }
  return changes;
}

export interface Counts {
  added: number;
  removed: number;
}

export function countChanges(before: string, after: string): Counts {
  const changes = diffLines(toLines(before), toLines(after));
  return {
    added: changes.reduce((sum, c) => sum + c.bEnd - c.bStart, 0),
    removed: changes.reduce((sum, c) => sum + c.aEnd - c.aStart, 0),
  };
}

const CONTEXT = 3;

const range = (start: number, count: number) =>
  count === 1 ? `${start + 1}` : `${count === 0 ? start : start + 1},${count}`;

const show = (mark: string, line: string) =>
  line.endsWith("\n")
    ? [`${mark}${line.slice(0, -1)}`]
    : [`${mark}${line}`, "\\ No newline at end of file"];

/** @@の後ろに付く見出し。手前で最後に出てきた、文字で始まる行 */
function heading(lines: readonly string[], before: number): string {
  for (let i = before - 1; i >= 0; i--)
    if (/^[A-Za-z_$]/.test(lines[i]))
      return ` ${lines[i].trimEnd().slice(0, 80)}`;
  return "";
}

/** @@から始まる、差分の本体 */
export function hunksOf(before: string, after: string): string[] {
  const a = toLines(before);
  const b = toLines(after);
  const groups: Change[][] = [];
  for (const change of diffLines(a, b)) {
    const last = groups.at(-1);
    if (last && change.aStart - last[last.length - 1].aEnd <= CONTEXT * 2)
      last.push(change);
    else groups.push([change]);
  }
  return groups.flatMap((group) => {
    const first = group[0];
    const last = group[group.length - 1];
    const lead = Math.min(CONTEXT, first.aStart);
    const trail = Math.min(CONTEXT, a.length - last.aEnd);
    const aFrom = first.aStart - lead;
    const bFrom = first.bStart - lead;
    const lines = [
      `@@ -${range(aFrom, last.aEnd + trail - aFrom)} +${range(bFrom, last.bEnd + trail - bFrom)} @@${heading(a, aFrom)}`,
    ];
    let at = aFrom;
    for (const change of group) {
      lines.push(...a.slice(at, change.aStart).flatMap((l) => show(" ", l)));
      lines.push(
        ...a.slice(change.aStart, change.aEnd).flatMap((l) => show("-", l)),
      );
      lines.push(
        ...b.slice(change.bStart, change.bEnd).flatMap((l) => show("+", l)),
      );
      at = change.aEnd;
    }
    lines.push(...a.slice(at, at + trail).flatMap((l) => show(" ", l)));
    return lines;
  });
}
