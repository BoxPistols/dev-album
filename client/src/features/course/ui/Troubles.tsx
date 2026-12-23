import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export interface Trouble {
  /** 画面に出る文や、起きること */
  symptom: ReactNode;
  fix: ReactNode;
}

/** うまくいかないときに開く説明。ふだんは閉じておく */
export default function Troubles({ items }: { items: readonly Trouble[] }) {
  return (
    <div className="not-prose divide-y divide-border rounded-xl border border-border bg-card">
      {items.map(({ symptom, fix }, i) => (
        <details key={i} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-start gap-2 rounded-xl p-4 text-sm font-medium leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
            <ChevronRight
              size={16}
              aria-hidden="true"
              className="mt-1 shrink-0 text-primary transition-transform duration-150 group-open:rotate-90"
            />
            <span className="min-w-0 break-words">{symptom}</span>
          </summary>
          <div className="space-y-2 px-4 pb-4 pl-10 text-sm leading-relaxed text-muted-foreground">
            {fix}
          </div>
        </details>
      ))}
    </div>
  );
}
