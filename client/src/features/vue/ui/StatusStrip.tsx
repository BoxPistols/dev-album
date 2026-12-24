import { AlertTriangle, CheckCircle2, Loader2, XCircle } from "lucide-react";
import type { Problem } from "../core/types";
import type { VuePreview } from "./useVuePreview";

function ProblemNote({ problem, stale }: { problem: Problem; stale: boolean }) {
  const warning = problem.kind === "warning";
  const Icon = warning ? AlertTriangle : XCircle;
  const place = problem.line
    ? `${problem.file ?? "App.vue"}の${problem.line}行目: `
    : problem.file
      ? `${problem.file}: `
      : "";
  return (
    <>
      <p
        className={`flex items-start gap-1.5 text-sm font-bold ${
          warning
            ? "text-amber-800 dark:text-amber-300"
            : "text-red-700 dark:text-red-300"
        }`}
      >
        <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        <span className="min-w-0 break-words">
          {place}
          {problem.title}
        </span>
      </p>
      {problem.hint && (
        <p className="text-sm leading-relaxed text-foreground">
          {problem.hint}
        </p>
      )}
      <p
        lang="en"
        className="break-words font-mono text-xs text-muted-foreground"
      >
        {problem.message}
      </p>
      {stale && (
        <p className="text-xs text-muted-foreground">
          上の結果は、この間違いが入る前に動いていたもの
        </p>
      )}
    </>
  );
}

/** コードがいま動いているか、どこで止まったかを知らせる欄。中身が替わっても、高さがあまり変わらないようにする */
export default function StatusStrip({ preview }: { preview: VuePreview }) {
  const { state, status, blank } = preview;
  const [problem] = state.problems;
  return (
    <div
      role="status"
      className="min-h-[9.5rem] lg:min-h-[6.5rem] space-y-1 rounded-xl border border-border bg-card p-3"
    >
      {blank ? (
        <p className="text-sm text-foreground">
          コードの___が空欄です。書き換えると、すぐに動きます
        </p>
      ) : problem ? (
        <ProblemNote problem={problem} stale={state.stale} />
      ) : state.shown ? (
        <p className="flex items-start gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <span>いまのコードが動いています</span>
        </p>
      ) : (
        <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
          <Loader2 size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            {status === "failed"
              ? "変換の道具を読み込めていません"
              : "準備ができしだい、動かします"}
          </span>
        </p>
      )}
      {!blank && !problem && state.shown && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          書き換えると、手が止まったところで結果が更新されます。間違いがあれば、行番号といっしょにここへ出ます
        </p>
      )}
    </div>
  );
}
