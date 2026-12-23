import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Braces,
  Cog,
  type LucideIcon,
} from "lucide-react";
import { LOADING, LOAD_FAILED, useMeisai } from "../core/meisai";
import CodeLines from "@/features/course/ui/CodeLines";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import StepControls from "@/features/course/ui/StepControls";
import { SCENES, cross, type Crossing } from "./bridge";

const EXAMPLES = SCENES.map((scene) => ({ label: scene.label, value: scene }));

/** 文字列は長いので、間を通る印には大きさだけを出す */
const sizeOf = (text: string) =>
  `文字列（${new TextEncoder().encode(text).length}バイト）`;

const returnedOf = ({ returned, thrown, value }: Crossing) => {
  if (thrown) return "例外（Error）";
  if (value.name === "json") return sizeOf(value.text);
  return returned === "[]" ? "空の配列" : returned;
};

function Side({
  icon: Icon,
  name,
  children,
}: {
  icon: LucideIcon;
  name: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
        <Icon size={16} aria-hidden="true" className="text-primary" />
        {name}
      </p>
      {children}
    </div>
  );
}

/** JavaScriptとRustの間を通るもの。図の幅が広ければ左右に、狭ければ上下に進む */
function Passing({ label, value }: { label: "渡す" | "返る"; value?: string }) {
  const [Narrow, Wide] =
    label === "渡す" ? [ArrowDown, ArrowRight] : [ArrowUp, ArrowLeft];
  return (
    <div
      className={`flex min-h-20 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border p-2 text-center text-xs ${
        value
          ? "border-primary bg-card font-bold text-foreground"
          : "border-dashed border-muted-foreground/50 text-muted-foreground"
      }`}
    >
      <span className="flex items-center gap-1 font-normal">
        <Narrow size={16} aria-hidden="true" className="@min-[40rem]:hidden" />
        <Wide
          size={16}
          aria-hidden="true"
          className="hidden @min-[40rem]:block"
        />
        {label}
      </span>
      <span className="max-w-full break-words">{value ?? "なし"}</span>
    </div>
  );
}

/** Rustの側。呼ばれた関数と、残っている明細 */
function RustSide({ rust, rows }: Pick<Crossing, "rust" | "rows">) {
  return (
    <Side icon={Cog} name="Rust">
      <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs">
        <p className="mb-1 text-muted-foreground">呼ばれた関数</p>
        <code className="block min-h-10 break-words leading-relaxed text-foreground">
          {rust ?? "なし"}
        </code>
      </div>
      <div className="grow rounded-lg border border-border bg-card px-3 py-2 text-xs">
        <p className="mb-1 text-muted-foreground">
          <code>rows</code>（{rows.length}件）
        </p>
        <ul className="min-h-20 divide-y divide-border text-foreground">
          {rows.map((row) => (
            <li
              key={row.month}
              className="flex flex-wrap justify-between gap-x-3 py-1"
            >
              <span>
                {row.month} {row.shop}
              </span>
              <span className="tabular-nums">{row.yen}円</span>
            </li>
          ))}
        </ul>
      </div>
    </Side>
  );
}

/** JavaScriptのコードを1行ずつ進め、Rustとの間を何が通るかを見る */
export default function WasmBridge() {
  const state = useMeisai();
  const [scene, setScene] = useState(SCENES[0]);
  const [index, setIndex] = useState(0);
  const crossings = useMemo(
    () => (state === "ready" ? cross(scene.texts) : null),
    [state, scene],
  );
  const current = crossings?.[index];
  const { line, note } = scene.steps[index];

  return (
    <LabFrame
      title="JavaScriptから、Rustのクラスを呼ぶ"
      hint="「次の行へ」を押すと、JavaScriptとRustの間を何が通り、どちらに何が残るかが分かります。値は、いまこのページでRustを動かした結果です。"
    >
      <Choices
        items={EXAMPLES}
        value={scene}
        onPick={(picked) => {
          setScene(picked);
          setIndex(0);
        }}
      />
      <div className="@container">
        {!current ? (
          <p
            role="status"
            className="flex min-h-[55.75rem] items-center justify-center text-sm text-muted-foreground @min-[40rem]:min-h-[29.25rem]"
          >
            {state === "failed" ? LOAD_FAILED : LOADING}
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 @min-[40rem]:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)]">
              <Side icon={Braces} name="JavaScript">
                <CodeLines source={scene.source} active={line} />
              </Side>
              <div className="grid grid-cols-2 content-center gap-2 @min-[40rem]:grid-cols-1">
                <Passing
                  label="渡す"
                  value={current.sent && sizeOf(current.sent)}
                />
                <Passing label="返る" value={returnedOf(current)} />
              </div>
              <RustSide rust={current.rust} rows={current.rows} />
            </div>
            {/* 狭い画面で、コードのいまの行とボタンが同時に見えるように、説明より上に置く */}
            <StepControls
              index={index}
              count={scene.steps.length}
              onChange={setIndex}
              nextLabel="次の行へ"
            />
            <div className="min-h-64 rounded-lg border border-border bg-card p-3 text-foreground @min-[40rem]:min-h-40">
              <p role="status" className="text-sm leading-relaxed">
                {note}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                JavaScriptの<code>{current.value.name}</code>
              </p>
              <pre className="mt-1 whitespace-pre-wrap break-all font-mono text-xs leading-relaxed">
                {current.value.text}
              </pre>
            </div>
          </div>
        )}
      </div>
    </LabFrame>
  );
}
