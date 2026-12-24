import { AlertTriangle, CheckCircle2, Loader2, PenLine } from "lucide-react";
import InlineCode from "@/features/nextjs/ui/InlineCode";
import { ProblemNote } from "@/features/nextjs/ui/StatusStrip";
import { moveText } from "../core/describe";
import { emptyHint, isEmptyScreen } from "../core/status";
import type { ReactLabState } from "../types";

const ROW = "flex items-start gap-1.5 text-sm";

/** いまの様子と、止まった理由。中身が替わっても、高さがあまり変わらないようにする */
export default function StatusStrip({
  state,
  blank,
  singlePage,
  onOpen,
}: {
  state: ReactLabState;
  blank: boolean;
  singlePage: boolean;
  onOpen: (file: string) => void;
}) {
  // URL欄のある枠では、小さなブラウザの下に出る
  const outside = singlePage && state.outside !== null;
  const [problem] = [...state.problems].sort((a, b) => Number(a.warning ?? false) - Number(b.warning ?? false));
  return (
    <div role="status" className="min-h-[10.5rem] space-y-1 rounded-xl border border-border bg-card p-3 lg:min-h-[8.5rem]">
      {blank ? (
        <p className={`${ROW} text-foreground`}>
          <PenLine size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          コードの___が空欄です。書き換えると、すぐに動きます
        </p>
      ) : problem ? (
        <ProblemNote problem={problem} more={state.problems.length - 1} shown={state.html !== ""} onOpen={onOpen} />
      ) : isEmptyScreen(state) ? (
        <>
          <p className={`${ROW} font-bold text-amber-800 dark:text-amber-300`}>
            <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            動きましたが、画面には何も出ていません
          </p>
          <p className="text-sm leading-relaxed text-foreground">
            <InlineCode text={emptyHint(state, singlePage)} />
          </p>
        </>
      ) : (
        <>
          <p className={`${ROW} font-bold ${state.loading ? "text-foreground" : "text-emerald-700 dark:text-emerald-300"}`}>
            {state.loading ? (
              <Loader2 size={16} aria-hidden="true" className="mt-0.5 shrink-0 motion-safe:animate-spin" />
            ) : (
              <CheckCircle2 size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            )}
            {state.loading ? "動かしています" : "動いています"}
          </p>
          {!outside && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              書き換えると、手が止まったところで動かし直します。間違いがあれば、ファイルと行番号といっしょにここへ出ます
            </p>
          )}
        </>
      )}
      {outside && <p className="break-words text-sm leading-relaxed text-foreground">{moveText(state)}</p>}
    </div>
  );
}
