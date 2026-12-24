import { AlertTriangle, CheckCircle2, Loader2, PenLine, XCircle } from "lucide-react";
import { summaryOf } from "../core/log-text";
import type { LabState, Problem, RunMode } from "../core/types";
import InlineCode from "./InlineCode";
import { TEXT_BUTTON } from "./styles";

const PHASE: Record<Problem["phase"], string> = {
  build: "組み立てるとき",
  server: "サーバーで動かしているとき",
  browser: "ブラウザで動かしているとき",
};

const ROW = "flex items-start gap-1.5 text-sm";

export function ProblemNote({ problem, more, shown, onOpen }: { problem: Problem; more: number; shown: boolean; onOpen: (file: string) => void }) {
  const { file, line, warning, phase, hint, message } = problem;
  const Icon = warning ? AlertTriangle : XCircle;
  const place = file && `${file}${line ? `の${line}行目` : ""}`;
  return (
    <>
      <p className={`${ROW} font-bold ${warning ? "text-amber-800 dark:text-amber-300" : "text-red-700 dark:text-red-300"}`}>
        <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        <span className="min-w-0 break-words">
          {PHASE[phase]}の{warning ? "注意" : "エラー"}
          {place && ` — ${place}`}
          {more > 0 && `（ほかに${more}件）`}
        </span>
      </p>
      <p className="text-sm leading-relaxed text-foreground">
        <InlineCode text={hint} />
      </p>
      {phase === "build" && !warning && (
        <p className="text-xs text-muted-foreground">{shown ? "画面は、この間違いが入る前のままです" : "ここを直すと、画面が出ます"}</p>
      )}
      <p lang="en" className="line-clamp-3 break-words font-mono text-xs text-muted-foreground">
        {message}
      </p>
      {file && (
        <button type="button" onClick={() => onOpen(file)} className={`${TEXT_BUTTON} -ml-2`}>
          <PenLine size={14} aria-hidden="true" />
          {file}を開く
        </button>
      )}
    </>
  );
}

/** いまの様子と、止まった理由。中身が替わっても、高さがあまり変わらないようにする */
export default function StatusStrip({
  state,
  blank,
  mode = "dev",
  onOpen,
}: {
  state: LabState;
  blank: boolean;
  mode?: RunMode;
  onOpen: (file: string) => void;
}) {
  const problems = [...state.problems].sort((a, b) => Number(a.warning ?? false) - Number(b.warning ?? false));
  const [problem] = problems;
  return (
    <div role="status" className="min-h-[10.5rem] space-y-1 rounded-xl border border-border bg-card p-3 lg:min-h-[8.5rem]">
      {blank ? (
        <p className={`${ROW} text-foreground`}>
          <PenLine size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          コードの___が空欄です。書き換えると、すぐに動きます
        </p>
      ) : problem ? (
        <ProblemNote problem={problem} more={problems.length - 1} shown={state.html !== ""} onOpen={onOpen} />
      ) : (
        <>
          <p className={`${ROW} font-bold ${state.loading ? "text-foreground" : "text-emerald-700 dark:text-emerald-300"}`}>
            {state.loading ? (
              <Loader2 size={16} aria-hidden="true" className="mt-0.5 shrink-0 motion-safe:animate-spin" />
            ) : (
              <CheckCircle2 size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            )}
            <span className="min-w-0 break-words">{summaryOf(state)}</span>
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {mode === "dev" ? "書き換えると、手が止まったところで動かし直します。" : "書き換えは、「ビルドする」を押すと画面に出ます。"}
            間違いがあれば、ファイルと行番号といっしょにここへ出ます
          </p>
        </>
      )}
    </div>
  );
}
