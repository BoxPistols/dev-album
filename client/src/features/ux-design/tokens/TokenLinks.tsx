import type { Edge, TokenId } from "./graph";
import { ROW, ROW_GAP } from "./layout";

const WIDTH = 56;
const centerOf = (row: number) => row * (ROW + ROW_GAP) + ROW / 2;

/** 2つの列の間に引く、参照の線。左が参照先、右が参照元 */
export default function TokenLinks({
  left,
  right,
  edges,
  isActive,
  height,
}: {
  left: readonly { id: TokenId }[];
  right: readonly { id: TokenId }[];
  edges: readonly Edge[];
  isActive: (edge: Edge) => boolean;
  height: number;
}) {
  const lines = edges
    .map((edge) => ({
      edge,
      active: isActive(edge),
      y1: centerOf(left.findIndex(({ id }) => id === edge.to)),
      y2: centerOf(right.findIndex(({ id }) => id === edge.from)),
    }))
    // つながっている線を、ほかの線の上に重ねる
    .sort((a, b) => Number(a.active) - Number(b.active));
  return (
    <svg
      width={WIDTH}
      height={height}
      aria-hidden="true"
      className="mt-6 hidden shrink-0 @2xl:block"
    >
      {lines.map(({ edge, active, y1, y2 }) => (
        <path
          key={edge.from}
          d={`M0 ${y1} C ${WIDTH / 2} ${y1}, ${WIDTH / 2} ${y2}, ${WIDTH} ${y2}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={active ? 3 : 1}
          strokeDasharray={active ? undefined : "4 4"}
          className={active ? "text-primary" : "text-muted-foreground"}
        />
      ))}
    </svg>
  );
}
