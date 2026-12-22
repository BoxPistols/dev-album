import { useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  Hash,
  MoveRight,
  RotateCcw,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { SNIPPETS } from "./snippets";
import type { Scene, SceneStep, VarState } from "./scenes";

const STATE: Record<VarState, { icon: LucideIcon; label: string }> = {
  owner: { icon: Crown, label: "持ち主" },
  borrow: { icon: Eye, label: "借りている" },
  moved: { icon: MoveRight, label: "移動済み" },
  value: { icon: Hash, label: "値を持つ" },
  dropped: { icon: Trash2, label: "範囲の終わり" },
};

/** 変数と値の箱の高さと間隔。間の線の位置を計算するため固定する */
const ROW = 64;
const GAP = 12;
const LINK_WIDTH = 56;
const centerOf = (index: number) => index * (ROW + GAP) + ROW / 2;

const BUTTON =
  "inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-lg text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:cursor-not-allowed";

function Diagram({ step }: { step: SceneStep }) {
  const rows = Math.max(1, step.vars.length, step.heap.length);
  const height = rows * ROW + (rows - 1) * GAP;
  return (
    <div>
      <div
        className="grid mb-2 text-xs font-medium text-muted-foreground"
        style={{ gridTemplateColumns: `1fr ${LINK_WIDTH}px 1fr` }}
      >
        <span>変数</span>
        <span />
        <span>ヒープの値</span>
      </div>
      <div
        className="grid"
        style={{ gridTemplateColumns: `1fr ${LINK_WIDTH}px 1fr` }}
      >
        <ul className="space-y-3">
          {step.vars.map((variable) => {
            const { icon: Icon, label } = STATE[variable.state];
            const inactive =
              variable.state === "moved" || variable.state === "dropped";
            return (
              <li
                key={variable.name}
                style={{ height: ROW }}
                className={`flex flex-col justify-center rounded-lg border px-3 ${inactive ? "border-dashed border-border bg-muted" : "border-border bg-card"}`}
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
                    variable.state === "borrow" ? "5 4" : undefined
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
        <ul className="space-y-3">
          {step.heap.map((value, i) => (
            <li
              key={i}
              style={{ height: ROW }}
              className={`flex flex-col justify-center rounded-lg border px-3 ${value.freed ? "border-dashed border-border bg-muted" : "border-primary bg-card"}`}
            >
              <span
                className={`font-mono text-sm font-bold ${value.freed ? "text-muted-foreground line-through" : "text-foreground"}`}
              >
                "{value.text}"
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
export default function OwnershipStepper({ scene }: { scene: Scene }) {
  const [index, setIndex] = useState(0);
  const step = scene.steps[index];
  const lines = SNIPPETS[scene.snippet].split("\n");
  const last = scene.steps.length - 1;

  return (
    <figure className="not-prose rounded-2xl border border-border bg-muted p-4 space-y-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-bold text-foreground">{scene.title}</span>
        <span className="text-xs text-muted-foreground">
          {index + 1} / {scene.steps.length}
        </span>
      </figcaption>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <pre
          tabIndex={0}
          aria-label="コード"
          className="overflow-x-auto rounded-lg border border-border bg-card py-3 text-xs leading-6 text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <code className="block w-max min-w-full">
            {lines.map((line, i) => {
              const active = i + 1 === step.line;
              return (
                <span
                  key={i}
                  aria-current={active ? "step" : undefined}
                  className={`flex pr-4 ${active ? "bg-primary/10 font-bold" : ""}`}
                >
                  <span className="flex w-6 shrink-0 items-center justify-center text-primary">
                    {active && <ChevronRight size={14} aria-hidden="true" />}
                  </span>
                  {line || " "}
                </span>
              );
            })}
          </code>
        </pre>
        <Diagram step={step} />
      </div>

      <p
        role="status"
        className="min-h-12 text-sm leading-relaxed text-foreground"
      >
        {step.note}
      </p>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setIndex(index - 1)}
          disabled={index === 0}
          className={`${BUTTON} border border-border bg-card text-foreground hover:bg-background`}
        >
          <ChevronLeft size={16} aria-hidden="true" />
          戻る
        </button>
        <button
          type="button"
          onClick={() => setIndex(index === last ? 0 : index + 1)}
          className={`${BUTTON} bg-primary text-primary-foreground hover:opacity-90`}
        >
          {index === last ? (
            <>
              <RotateCcw size={16} aria-hidden="true" />
              最初から
            </>
          ) : (
            <>
              次の行へ
              <ChevronRight size={16} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </figure>
  );
}
