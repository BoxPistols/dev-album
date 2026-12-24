import { CheckCircle2, Circle } from "lucide-react";
import type { Mission } from "../core/scenario";

/** 達成すると印が付く、することの一覧。順番は決めない */
export default function Missions({
  missions,
  done,
}: {
  missions: readonly Mission[];
  done: readonly string[];
}) {
  return (
    <div className="@container rounded-xl border border-border bg-card p-3">
      <h4 className="text-sm font-bold text-foreground">
        ミッション
        <span className="ml-2 text-xs font-normal text-muted-foreground">
          {done.length} / {missions.length}
        </span>
      </h4>
      <ul className="mt-2 grid gap-x-4 gap-y-2 @2xl:grid-cols-2">
        {missions.map(({ id, title, example }) => {
          const isDone = done.includes(id);
          const Mark = isDone ? CheckCircle2 : Circle;
          return (
            <li key={id} className="flex items-start gap-2">
              <Mark
                size={18}
                role="img"
                aria-label={isDone ? "達成" : "未達成"}
                className={`mt-0.5 shrink-0 ${
                  isDone
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-muted-foreground"
                }`}
              />
              <span className="min-w-0 text-sm leading-relaxed text-foreground">
                {title}
                <code className="block break-words font-mono text-xs text-muted-foreground">
                  {example}
                </code>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
