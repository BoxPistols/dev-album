import { diffLines, toLines, type Change } from "./diff";
import type { Conflict, Tree } from "./types";

type Piece =
  | { kind: "same"; lines: string[] }
  | { kind: "clash"; ours: string[]; theirs: string[] };

/** 競合した部分から、両方に共通する行を外へ出す。3行以下の間は、つながったままにする */
function refine(ours: string[], theirs: string[]): Piece[] {
  const changes = diffLines(ours, theirs);
  if (changes.length === 0) return [{ kind: "same", lines: ours }];
  const groups: Change[] = [];
  for (const change of changes) {
    const last = groups.at(-1);
    if (last && change.aStart - last.aEnd <= 3)
      groups[groups.length - 1] = {
        ...last,
        aEnd: change.aEnd,
        bEnd: change.bEnd,
      };
    else groups.push(change);
  }
  const pieces: Piece[] = [];
  let at = 0;
  for (const { aStart, aEnd, bStart, bEnd } of groups) {
    pieces.push({ kind: "same", lines: ours.slice(at, aStart) });
    pieces.push({
      kind: "clash",
      ours: ours.slice(aStart, aEnd),
      theirs: theirs.slice(bStart, bEnd),
    });
    at = aEnd;
  }
  pieces.push({ kind: "same", lines: ours.slice(at) });
  return pieces;
}

const closed = (lines: readonly string[]) =>
  lines.map((line) => (line.endsWith("\n") ? line : `${line}\n`)).join("");

/** 1つのファイルの3者マージ。同じ場所か、すぐ隣を両方が変えていたら競合にする */
export function mergeText(
  base: string,
  ours: string,
  theirs: string,
  labels: { ours: string; theirs: string },
): { content: string; clean: boolean } {
  const o = toLines(base);
  const a = toLines(ours);
  const b = toLines(theirs);
  const changes = [
    ...diffLines(o, a).map((change) => ({ ...change, mine: true })),
    ...diffLines(o, b).map((change) => ({ ...change, mine: false })),
  ].sort((x, y) => x.aStart - y.aStart);

  const spots: { start: number; end: number; changes: typeof changes }[] = [];
  for (const change of changes) {
    const last = spots.at(-1);
    if (last && change.aStart <= last.end) {
      last.changes.push(change);
      last.end = Math.max(last.end, change.aEnd);
    } else
      spots.push({ start: change.aStart, end: change.aEnd, changes: [change] });
  }

  const pieces: Piece[] = [];
  /** もとの行の番号に足すと、それぞれの側の行の番号になる数 */
  const shift = { mine: 0, yours: 0 };
  let at = 0;
  for (const spot of spots) {
    pieces.push({ kind: "same", lines: o.slice(at, spot.start) });
    const aFrom = spot.start + shift.mine;
    const bFrom = spot.start + shift.yours;
    for (const { mine, aStart, aEnd, bStart, bEnd } of spot.changes)
      shift[mine ? "mine" : "yours"] += bEnd - bStart - (aEnd - aStart);
    const aPart = a.slice(aFrom, spot.end + shift.mine);
    const bPart = b.slice(bFrom, spot.end + shift.yours);
    if (spot.changes.every((change) => change.mine))
      pieces.push({ kind: "same", lines: aPart });
    else if (spot.changes.every((change) => !change.mine))
      pieces.push({ kind: "same", lines: bPart });
    else pieces.push(...refine(aPart, bPart));
    at = spot.end;
  }
  pieces.push({ kind: "same", lines: o.slice(at) });

  const clean = pieces.every((piece) => piece.kind === "same");
  const content = pieces
    .map((piece) =>
      piece.kind === "same"
        ? piece.lines.join("")
        : `<<<<<<< ${labels.ours}\n${closed(piece.ours)}=======\n${closed(piece.theirs)}>>>>>>> ${labels.theirs}\n`,
    )
    .join("");
  return { content, clean };
}

export interface MergedTrees {
  /** 作業ツリーに置く中身。競合したファイルには印が入る */
  tree: Tree;
  conflicts: Record<string, Conflict>;
  messages: string[];
}

/** 2つのコミットの中身を、共通の祖先と比べながら1つにする */
export function mergeTrees(
  base: Tree,
  ours: Tree,
  theirs: Tree,
  labels: { ours: string; theirs: string },
): MergedTrees {
  const tree: Record<string, string> = {};
  const conflicts: Record<string, Conflict> = {};
  const messages: string[] = [];
  const paths = new Set([
    ...Object.keys(base),
    ...Object.keys(ours),
    ...Object.keys(theirs),
  ]);
  for (const path of [...paths].sort()) {
    const sides: Conflict = {
      base: base[path],
      ours: ours[path],
      theirs: theirs[path],
    };
    const { base: o, ours: a, theirs: b } = sides;
    const settled = a === b || b === o ? a : a === o ? b : null;
    if (settled !== null) {
      if (settled !== undefined) tree[path] = settled;
      continue;
    }
    if (a === undefined || b === undefined) {
      const [gone, kept] =
        a === undefined
          ? [labels.ours, labels.theirs]
          : [labels.theirs, labels.ours];
      tree[path] = (a ?? b)!;
      conflicts[path] = sides;
      messages.push(
        `CONFLICT (modify/delete): ${path} deleted in ${gone} and modified in ${kept}.  Version ${kept} of ${path} left in tree.`,
      );
      continue;
    }
    const merged = mergeText(o ?? "", a, b, labels);
    tree[path] = merged.content;
    messages.push(`Auto-merging ${path}`);
    if (!merged.clean) {
      conflicts[path] = sides;
      messages.push(
        `CONFLICT (${o === undefined ? "add/add" : "content"}): Merge conflict in ${path}`,
      );
    }
  }
  return { tree, conflicts, messages };
}
