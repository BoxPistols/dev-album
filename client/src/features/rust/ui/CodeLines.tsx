import { ChevronRight } from "lucide-react";

/** 図と並べるコード。いま説明している行を、色・太字・矢印で示す */
export default function CodeLines({
  source,
  active,
}: {
  source: string;
  /** いまの行（1始まり） */
  active?: number;
}) {
  return (
    <pre
      tabIndex={0}
      role="group"
      aria-label="コード"
      className="overflow-x-auto rounded-lg border border-border bg-card py-3 text-xs leading-6 text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <code className="block w-max min-w-full">
        {source.split("\n").map((line, i) => {
          const current = i + 1 === active;
          return (
            <span
              key={i}
              aria-current={current ? "step" : undefined}
              className={`flex pr-4 ${current ? "bg-primary/10 font-bold" : ""}`}
            >
              <span className="flex w-6 shrink-0 items-center justify-center text-primary">
                {current && <ChevronRight size={14} aria-hidden="true" />}
              </span>
              {line || " "}
            </span>
          );
        })}
      </code>
    </pre>
  );
}
