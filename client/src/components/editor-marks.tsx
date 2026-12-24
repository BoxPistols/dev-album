import type { CSSProperties, ReactNode } from "react";
import {
  Check,
  CircleAlert,
  Ellipsis,
  Minus,
  Pencil,
  type LucideIcon,
} from "lucide-react";
import {
  codeEnd,
  spotParts,
  type PlacedSpot,
  type SpotState,
} from "@/lib/challenge-spots";

// ============================================================
// コードの行に付ける印（specs/coding-challenge.md）
// CodingChallengeとVueの枠のエディタが、同じ色・アイコン・言葉を使う
// ============================================================

/** 行に付ける印。行の番号は0から数える */
export interface LineMark {
  start: number;
  /** 終わりの行。この行は含まない。消えた行では、始まりと同じ */
  end: number;
  state: SpotState;
  /** 最初の行の中で、書き換える部分。[はじめ, 終わり) */
  parts: [start: number, end: number][];
  /** 一覧に出す、その行のコード。消えた行では、元のコードの行 */
  code?: string;
}

/** 書き換える行の、いまの場所と状態から印を作る */
export function markOf(
  placed: PlacedSpot,
  state: SpotState,
  initialCode: string,
): LineMark {
  const { spot, start, end, text } = placed;
  const row =
    end > start
      ? text.split("\n")[0]
      : (initialCode.split("\n")[spot.line] ?? "");
  return {
    start,
    end,
    state,
    parts: spotParts(placed, initialCode),
    code: row.trim(),
  };
}

/** これから書き換える行か */
export const isOpen = ({ state }: LineMark) =>
  state !== "ok" && state !== "edited";

/** 印の見た目。エディタの背景はテーマによらず暗いので、色も決め打ちにする */
export const MARK_STYLES: Record<
  SpotState,
  { color: string; icon: LucideIcon; label: string }
> = {
  todo: { color: "#fab387", icon: Pencil, label: "まだ書き換えていません" },
  gone: {
    color: "#fab387",
    icon: Minus,
    label: "ここにあった行が消えています",
  },
  edited: { color: "#89b4fa", icon: Ellipsis, label: "書き換えました" },
  ok: { color: "#a6e3a1", icon: Check, label: "合っています" },
  wrong: { color: "#f38ba8", icon: CircleAlert, label: "見直してください" },
};

/** 印の色を、行の背景に重ねる濃さ（16進の2桁）。濃くすると、コメントの文字がAA（4.5:1）を割る */
export const MARK_TINT = "0a";

export interface EditorHandle {
  /** 印の行へ動いて、これから書き換える部分を選ぶ */
  goTo: (mark: LineMark) => void;
}

/**
 * 印の行の、これから書き換える部分を選ぶ。行の番号（0から）を返す。
 * 書き換える部分が分からない行と消えた行では、文字を選ばずにカーソルだけを置く（続けて打っても、何も消えない）
 */
export function selectMark(
  field: HTMLTextAreaElement,
  { start, end, parts }: LineMark,
): number {
  const rows = field.value.split("\n");
  // 消えた行は、その前の行の終わりから書き足せるようにする
  const gone = end <= start;
  const line = Math.min(gone ? Math.max(0, start - 1) : start, rows.length - 1);
  const at = gone ? (start === 0 ? 0 : rows[line].length) : codeEnd(rows[line]);
  const [from, to] = (gone ? undefined : parts[0]) ?? [at, at];
  const offset = rows
    .slice(0, line)
    .reduce((sum, { length }) => sum + length + 1, 0);
  field.focus({ preventScroll: true });
  field.setSelectionRange(offset + from, offset + to);
  return line;
}

export interface Piece {
  text: string;
  render: (text: string, key: string) => ReactNode;
}

/** 印の行の文字の並びを、書き換える部分の切れ目で分けてまとめる。まだ直す所にだけ、破線の枠を付ける */
export function wrapParts(
  pieces: readonly Piece[],
  mark: LineMark | undefined,
): ReactNode[] {
  const parts = mark?.parts ?? [];
  const groups: { part: number; nodes: ReactNode[] }[] = [];
  let offset = 0;
  pieces.forEach(({ text, render }, index) => {
    const cuts = parts
      .flat()
      .map((at) => at - offset)
      .filter((at) => at > 0 && at < text.length);
    const edges = [0, ...cuts.sort((a, b) => a - b), text.length];
    edges.slice(0, -1).forEach((from, i) => {
      const at = offset + from;
      const part = parts.findIndex(([start, end]) => at >= start && at < end);
      const last = groups.at(-1);
      const node = render(text.slice(from, edges[i + 1]), `${index}-${i}`);
      if (last && last.part === part) last.nodes.push(node);
      else groups.push({ part, nodes: [node] });
    });
    offset += text.length;
  });
  return groups.map(({ part, nodes }, i) =>
    part < 0 || !mark ? (
      nodes
    ) : (
      <mark
        key={`part-${i}`}
        data-part={part}
        className={
          isOpen(mark)
            ? "rounded-sm bg-(--part)/20 outline-1 outline-offset-1 outline-dashed outline-(--part) [&_span]:!text-[#f9e2af]"
            : "bg-transparent text-inherit"
        }
        style={{ "--part": MARK_STYLES[mark.state].color } as CSSProperties}
      >
        {nodes}
      </mark>
    ),
  );
}

/** 「書き換える行」の見出しと、行の番号のボタン。押すと、その行へ動く */
export function MarkButtons({
  marks,
  onSelect,
}: {
  marks: readonly LineMark[];
  onSelect: (mark: LineMark) => void;
}) {
  return (
    <div
      role="group"
      aria-label="書き換える行"
      className="flex flex-wrap items-center gap-1.5 text-xs text-[#cdd6f4]"
    >
      <span aria-hidden="true">書き換える行</span>
      {marks.map((mark, i) => {
        const { color, icon: Icon, label } = MARK_STYLES[mark.state];
        const gone = mark.state === "gone";
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelect(mark)}
            title={label}
            aria-label={
              gone
                ? `消えた行の場所へ移動（${mark.start + 1}行目）`
                : `${mark.start + 1}行目へ移動（${label}）`
            }
            className={`inline-flex min-h-6 min-w-6 items-center gap-1 rounded border px-1.5 font-semibold hover:bg-[#313244] ${gone ? "" : "font-mono"}`}
            style={{ color, borderColor: color }}
          >
            <Icon size={11} strokeWidth={3} aria-hidden="true" />
            {gone ? "消えた行" : mark.start + 1}
          </button>
        );
      })}
    </div>
  );
}

/** 採点のあとに見せる、済んでいない行の1つ。押すと、その行へ動く */
export function MarkLink({
  mark,
  file,
  label = MARK_STYLES[mark.state].label,
  onSelect,
}: {
  mark: LineMark;
  file?: string;
  label?: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex min-h-6 w-full flex-wrap items-baseline gap-x-2 rounded px-1 py-0.5 text-left hover:bg-current/10"
    >
      <span className="font-semibold underline underline-offset-2">
        {file && `${file}の`}
        {mark.state === "gone" ? "消えた行" : `${mark.start + 1}行目`}
      </span>
      <span>{label}</span>
      <code className="min-w-0 flex-1 basis-40 truncate font-mono text-xs">
        {mark.code}
      </code>
    </button>
  );
}
