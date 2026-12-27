import { Check, X } from "lucide-react";
import type { CheckRow } from "./models";

/** 検査の結果の一覧。落ちた項目は、記号と文字でも示す */
export default function CheckResult({ rows }: { rows: readonly CheckRow[] }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-card text-sm">
      {rows.map(({ name, ok, found }) => (
        <li key={name} className={`flex flex-wrap gap-x-3 gap-y-0.5 px-3 py-1.5 ${ok ? "" : "bg-muted font-semibold"}`}>
          <span className="inline-flex w-20 shrink-0 items-center gap-1 text-foreground">
            {ok ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
            {ok ? "合格" : "不合格"}
          </span>
          <span className="w-36 shrink-0 text-foreground">{name}</span>
          <span className="min-w-0 wrap-anywhere text-muted-foreground">{found}</span>
        </li>
      ))}
    </ul>
  );
}
