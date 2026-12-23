import { useState } from "react";
import {
  Check,
  Crown,
  Eye,
  Hash,
  MoveRight,
  Pencil,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import CodeLines from "@/features/course/ui/CodeLines";
import LabFrame from "@/features/course/ui/LabFrame";
import StepControls from "@/features/course/ui/StepControls";

/** 変数がいまどうなっているか */
export type VarState =
  "owner" | "borrow" | "borrowMut" | "moved" | "value" | "dropped";

export interface SceneVar {
  name: string;
  state: VarState;
  /** ownerとborrowが指すヒープの値の番号 */
  heap?: number;
  /** 変数がそのまま持つ値（整数など） */
  value?: string;
}

export interface SceneStep {
  /** いま実行した行（1始まり） */
  line: number;
  note: string;
  vars: SceneVar[];
  /** textは、コードに書く形のまま出す（文字列なら"を付ける） */
  heap: { text: string; freed?: boolean }[];
}

export interface Scene {
  source: string;
  title: string;
  steps: SceneStep[];
}

const STATE: Record<VarState, { icon: LucideIcon; label: string }> = {
  owner: { icon: Crown, label: "持ち主" },
  borrow: { icon: Eye, label: "借りて読む" },
  borrowMut: { icon: Pencil, label: "借りて書き換える" },
  moved: { icon: MoveRight, label: "移動済み" },
  value: { icon: Hash, label: "値を持つ" },
  dropped: { icon: Trash2, label: "範囲の終わり" },
};

/** 変数と値の箱の高さと間隔。間の線の位置を計算するため固定する */
const ROW = 64;
const GAP = 12;
const LINK_WIDTH = 36;
const centerOf = (index: number) => index * (ROW + GAP) + ROW / 2;

/** rowsは、進めても高さが変わらないように、いちばん多い段階の行数を渡す */
function Diagram({ step, rows }: { step: SceneStep; rows: number }) {
  const height = rows * ROW + (rows - 1) * GAP;
  return (
    <div>
      <div
        className="grid mb-2 text-xs font-medium text-muted-foreground"
        style={{ gridTemplateColumns: `1fr ${LINK_WIDTH}px 1fr` }}
      >
        <span>変数</span>
        <span />
        <span>変数の外の値（ヒープ）</span>
      </div>
      <div
        className="grid"
        style={{ gridTemplateColumns: `1fr ${LINK_WIDTH}px 1fr` }}
      >
        <ul className="flex flex-col" style={{ gap: GAP }}>
          {step.vars.map((variable) => {
            const { icon: Icon, label } = STATE[variable.state];
            const inactive =
              variable.state === "moved" || variable.state === "dropped";
            return (
              <li
                key={variable.name}
                style={{ height: ROW }}
                className={`flex flex-col justify-center rounded-lg border px-2 md:px-3 ${inactive ? "border-dashed border-muted-foreground/50 bg-muted" : "border-border bg-card"}`}
              >
                <span
                  className={`font-mono text-sm font-bold ${inactive ? "text-muted-foreground line-through" : "text-foreground"}`}
                >
                  {variable.name}
                  {variable.value && ` = ${variable.value}`}
                </span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Icon size={13} aria-hidden="true" className="shrink-0" />
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
        <svg
          width={LINK_WIDTH}
          height={height}
          aria-hidden="true"
          className="text-primary"
        >
          {step.vars.map((variable, i) =>
            variable.heap === undefined ? null : (
              <g key={variable.name} stroke="currentColor" fill="currentColor">
                <line
                  x1={4}
                  y1={centerOf(i)}
                  x2={LINK_WIDTH - 8}
                  y2={centerOf(variable.heap)}
                  strokeWidth={2}
                  strokeDasharray={
                    variable.state === "owner" ? undefined : "5 4"
                  }
                />
                <circle
                  cx={LINK_WIDTH - 7}
                  cy={centerOf(variable.heap)}
                  r={4}
                  stroke="none"
                />
              </g>
            ),
          )}
        </svg>
        <ul className="flex flex-col" style={{ gap: GAP }}>
          {step.heap.map((value, i) => (
            <li
              key={i}
              style={{ height: ROW }}
              className={`flex flex-col justify-center rounded-lg border px-2 md:px-3 ${value.freed ? "border-dashed border-muted-foreground/50 bg-muted" : "border-primary bg-card"}`}
            >
              <span
                className={`font-mono text-sm font-bold ${value.freed ? "text-muted-foreground line-through" : "text-foreground"}`}
              >
                {value.text}
              </span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                {value.freed ? (
                  <Trash2 size={13} aria-hidden="true" />
                ) : (
                  <Check size={13} aria-hidden="true" />
                )}
                {value.freed ? "片付けた" : "使用中"}
              </span>
            </li>
          ))}
          {step.heap.length === 0 && (
            <li
              style={{ height: ROW }}
              className="flex items-center px-3 text-xs text-muted-foreground"
            >
              なし
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

/** コードを1行ずつ進めながら、変数と値の関係を図で見る */
export default function OwnershipStepper({
  scene,
  hint,
}: {
  scene: Scene;
  hint?: string;
}) {
  const [index, setIndex] = useState(0);
  const step = scene.steps[index];
  const rows = Math.max(
    1,
    ...scene.steps.flatMap(({ vars, heap }) => [vars.length, heap.length]),
  );
  return (
    <LabFrame title={scene.title} hint={hint}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeLines source={scene.source} active={step.line} />
        <Diagram step={step} rows={rows} />
      </div>
      <p
        role="status"
        className="min-h-12 text-sm leading-relaxed text-foreground"
      >
        {step.note}
      </p>
      <StepControls
        index={index}
        count={scene.steps.length}
        onChange={setIndex}
        nextLabel="次の行へ"
      />
    </LabFrame>
  );
}
