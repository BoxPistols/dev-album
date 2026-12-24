// 1つ前の送信や、処理の前後のデータと比べる純関数

import type { DataRow, DataTable } from "./types";

export type LineMark = "same" | "added" | "removed";

export interface DiffLine {
  mark: LineMark;
  text: string;
}

/** 行ごとの差。共通の行の並びがいちばん長くなるように対応づける */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split("\n");
  const b = after.split("\n");
  // lengths[i][j]は、aのi行目以降とbのj行目以降に共通する行の数
  const lengths = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i][j] =
        a[i] === b[j]
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push({ mark: "same", text: a[i] });
      i++;
      j++;
    } else if (
      i < a.length &&
      (j === b.length || lengths[i + 1][j] >= lengths[i][j + 1])
    ) {
      out.push({ mark: "removed", text: a[i++] });
    } else {
      out.push({ mark: "added", text: b[j++] });
    }
  }
  return out;
}

export type RowMark = "same" | "added" | "changed" | "removed";

export interface MarkedRow extends DataRow {
  mark: RowMark;
}

/** 処理の後の行に、前と比べた印を付ける。消えた行は、元の位置の近くに残す */
export function markRows(before: DataTable, after: DataTable): MarkedRow[] {
  const old = new Map(before.rows.map((row) => [row.key, row]));
  const now = new Set(after.rows.map((row) => row.key));
  const marked: MarkedRow[] = after.rows.map((row) => {
    const previous = old.get(row.key);
    if (!previous) return { ...row, mark: "added" };
    const same = row.cells.every((cell, i) => cell === previous.cells[i]);
    return { ...row, mark: same ? "same" : "changed" };
  });
  if (after.replaced) return marked;
  for (const [i, row] of before.rows.entries()) {
    if (!now.has(row.key)) {
      marked.splice(Math.min(i, marked.length), 0, { ...row, mark: "removed" });
    }
  }
  return marked;
}

const COUNT_LABEL: [RowMark, string][] = [
  ["added", "追加"],
  ["changed", "変更"],
  ["removed", "削除"],
];

/** データがどう変わったかを1行で書く。最初の表だけを見る */
export function summarizeChange(
  before: DataTable[],
  after: DataTable[],
): string {
  if (!before[0] || !after[0]) return "変化なし";
  const rows = markRows(before[0], after[0]);
  const parts = COUNT_LABEL.flatMap(([mark, label]) => {
    const count = rows.filter((row) => row.mark === mark).length;
    return count > 0 ? [`${count}行${label}`] : [];
  });
  return parts.length > 0 ? parts.join("・") : "変化なし";
}
