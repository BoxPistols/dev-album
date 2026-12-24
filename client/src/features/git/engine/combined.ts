// 競合しているファイルのgit diff。両側と作業ツリーを同時に比べる形（diff --cc）で出る。
import { diffLines, toLines } from "./diff";
import { blobHash, short } from "./objects";
import type { Conflict } from "./types";

const BOTH = 3;
const CONTEXT = 3;

interface Row {
  text: string;
  /** その行が無い側。1は自分の側、2は相手の側 */
  missing: number;
  /** この行の手前で消えた行 */
  lost: { text: string; from: number }[];
}

function rowsOf(ours: string[], theirs: string[], work: string[]): Row[] {
  // 最後の行の後ろで消えた行も置けるように、空の行を1つ足す
  const rows: Row[] = [...work, ""].map((text) => ({
    text,
    missing: 0,
    lost: [],
  }));
  [ours, theirs].forEach((side, i) => {
    const bit = 1 << i;
    for (const change of diffLines(side, work)) {
      for (let j = change.bStart; j < change.bEnd; j++) rows[j].missing |= bit;
      const { lost } = rows[change.bStart];
      for (const text of side.slice(change.aStart, change.aEnd)) {
        const same = lost.find((l) => l.text === text && !(l.from & bit));
        if (same) same.from |= bit;
        else lost.push({ text, from: bit });
      }
    }
  });
  return rows;
}

const changed = (row: Row) => row.missing > 0 || row.lost.length > 0;

/** 片方の側と同じままのところは出さない */
function worthShowing(rows: readonly Row[]): boolean {
  const patterns = new Set(
    rows.flatMap((row) => [
      ...(row.missing ? [row.missing] : []),
      ...row.lost.map((lost) => lost.from),
    ]),
  );
  return patterns.size > 1 || patterns.has(BOTH);
}

const marks = (bits: number, mark: string) =>
  `${bits & 1 ? mark : " "}${bits & 2 ? mark : " "}`;

/** @@@の後ろに出る、手前の見出しの行。gitと同じく、最後の1文字は落ちる */
function heading(before: readonly Row[]): string {
  const line = before.findLast(({ text }) => /^[A-Za-z_$]/.test(text))?.text;
  const bytes = new TextEncoder().encode(line?.replace(/\n$/, "")).slice(0, 40);
  const text = new TextDecoder().decode(
    bytes.slice(
      0,
      bytes.findLastIndex((byte) => byte > 32),
    ),
  );
  return text && ` ${text}`;
}

export function combinedPatch(
  path: string,
  conflict: Conflict,
  work: string,
  /** 比べる先が、記録ずみのコミットのとき。どちらの側とも違うところが無ければ、何も出ない */
  isRecorded = false,
): string[] {
  const { ours = "", theirs = "" } = conflict;
  const rows = rowsOf(toLines(ours), toLines(theirs), toLines(work));
  const count = rows.length - 1;
  const spans: { from: number; to: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (!changed(rows[i])) continue;
    const from = Math.max(0, i - CONTEXT);
    const to = Math.min(count, i + 1 + CONTEXT);
    const last = spans.at(-1);
    if (last && from <= last.to) last.to = to;
    else spans.push({ from, to });
  }
  /** 手前までの、その側の行の数 */
  const linesBefore = (end: number, bit: number) =>
    rows
      .slice(0, end)
      .reduce(
        (sum, row) =>
          sum +
          (row.missing & bit ? 0 : 1) +
          row.lost.filter((lost) => lost.from & bit).length,
        0,
      );
  let skipped = 0;
  const hunks = spans
    .filter(({ from, to }) => worthShowing(rows.slice(from, to + 1)))
    .flatMap(({ from, to }) => {
      const title = heading(rows.slice(skipped, from));
      skipped = to;
      const side = (bit: number) => {
        const start = linesBefore(from, bit);
        return `-${start + 1},${linesBefore(to, bit) - start}`;
      };
      return [
        `@@@ ${side(1)} ${side(2)} +${from + 1},${to - from} @@@${title}`,
        ...rows
          .slice(from, to)
          .flatMap((row) => [
            ...row.lost.map(
              (lost) => marks(lost.from, "-") + lost.text.replace(/\n$/, ""),
            ),
            marks(row.missing, "+") + row.text.replace(/\n$/, ""),
          ]),
      ];
    });
  if (isRecorded && hunks.length === 0) return [];
  return [
    `diff --cc ${path}`,
    `index ${short(blobHash(ours))},${short(blobHash(theirs))}..${isRecorded ? short(blobHash(work)) : "0000000"}`,
    `--- a/${path}`,
    `+++ b/${path}`,
    ...hunks,
  ];
}
