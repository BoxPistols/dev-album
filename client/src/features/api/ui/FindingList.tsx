import type { ReactNode } from "react";
import Verdict from "@/features/course/ui/Verdict";

export interface FindingItem {
  /** どこの話か（行番号や、データの中の場所） */
  where: string;
  message: ReactNode;
}

/** 検証の指摘。件数だけを読み上げ、中身は一覧で見せる */
export default function FindingList({
  title,
  passed,
  items,
  heightClass,
}: {
  title: string;
  /** 指摘が無いときの文 */
  passed: string;
  items: FindingItem[];
  heightClass: string;
}) {
  return (
    <div className="min-w-0">
      <h4 className="mb-1 text-sm font-bold text-foreground">{title}</h4>
      <div
        role="region"
        aria-label={title}
        tabIndex={0}
        className={`overflow-auto rounded-xl border border-border bg-card p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${heightClass}`}
      >
        <div role="status">
          <Verdict ok={items.length === 0}>
            {items.length === 0 ? passed : `指摘が${items.length}件`}
          </Verdict>
        </div>
        <ul className="mt-2 space-y-2">
          {items.map((item, i) => (
            <li key={i} className="text-sm text-foreground">
              <span className="block font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
                {item.where}
              </span>
              {item.message}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
