import { GitBranch, Cloud, MapPin } from "lucide-react";
import type { Graph, GraphRow, Ref } from "../core/graph";

const LANE = 16;
/** 丸の中心の高さ */
const NODE = 14;
const x = (lane: number) => LANE / 2 + lane * LANE;

const REFS = {
  current: { icon: MapPin, note: "いまいるブランチ" },
  detached: { icon: MapPin, note: "いま見ているコミット" },
  branch: { icon: GitBranch, note: "手元のブランチ" },
  remote: { icon: Cloud, note: "最後に通信したときの、GitHubのブランチ" },
} as const;

function RefChip({ name, kind }: Ref) {
  const { icon: Icon, note } = REFS[kind];
  const isHere = kind === "current" || kind === "detached";
  return (
    <span
      title={note}
      className={`inline-flex max-w-full items-center gap-1 rounded border px-1.5 font-mono text-xs leading-5 ${
        isHere
          ? "border-primary bg-primary/10 font-bold text-primary"
          : kind === "remote"
            ? "border-dashed border-muted-foreground bg-card text-foreground"
            : "border-border bg-card text-foreground"
      }`}
    >
      <Icon size={12} aria-hidden="true" className="shrink-0" />
      <span className="sr-only">{note}: </span>
      <span className="min-w-0 break-all">{name}</span>
    </span>
  );
}

/** 1行分の線と丸。行の高さが変わっても、上下の行とつながる */
function Lines({ row, width }: { row: GraphRow; width: number }) {
  return (
    <svg
      aria-hidden="true"
      width={width}
      className="absolute inset-y-0 left-0 h-full stroke-muted-foreground"
      strokeWidth={2}
    >
      {row.passing.map((lane) => (
        <line key={`p${lane}`} x1={x(lane)} x2={x(lane)} y1="0" y2="100%" />
      ))}
      {row.from.map((lane) => (
        <line key={`f${lane}`} x1={x(lane)} x2={x(row.lane)} y1="0" y2={NODE} />
      ))}
      {row.to.map((lane) => (
        <line
          key={`t${lane}`}
          x1={x(row.lane)}
          x2={x(lane)}
          y1={NODE}
          y2="100%"
        />
      ))}
      <circle
        cx={x(row.lane)}
        cy={NODE}
        r={5}
        className={row.isHead ? "fill-primary stroke-primary" : "fill-card"}
      />
    </svg>
  );
}

/** コミットの履歴。新しいものが上で、枝分かれは左の線で表す */
export default function CommitGraph({ graph }: { graph: Graph }) {
  if (graph.rows.length === 0)
    return (
      <p className="p-3 text-xs text-muted-foreground">
        まだコミットがありません
      </p>
    );
  const width = graph.lanes * LANE;
  return (
    <ol aria-label="コミット（新しい順）" className="px-2">
      {graph.rows.map((row) => (
        <li
          key={row.hash}
          className="relative min-h-11 py-1"
          style={{ paddingLeft: width + 6 }}
        >
          <Lines row={row} width={width} />
          <p className="break-words text-xs leading-5 text-foreground">
            {row.subject}
          </p>
          <p className="flex flex-wrap items-center gap-1 font-mono text-xs leading-5 text-muted-foreground">
            {row.short}
            {row.refs.map((ref) => (
              <RefChip key={`${ref.kind}-${ref.name}`} {...ref} />
            ))}
          </p>
        </li>
      ))}
    </ol>
  );
}
