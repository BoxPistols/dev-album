import { CheckCircle2, Circle } from "lucide-react";
import type { ReactNode } from "react";

/** ミッションの一覧。順番は決めない。達成した印は、コードを戻しても残る */
export default function Missions({
  missions,
  achieved,
}: {
  missions: readonly { id: string; text: ReactNode }[];
  achieved: ReadonlySet<string>;
}) {
  const count = missions.filter(({ id }) => achieved.has(id)).length;
  return (
    <div className="space-y-2 rounded-xl border border-border bg-card p-3">
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-bold text-foreground">
        やってみる
        <span
          role="status"
          className="text-xs font-medium text-muted-foreground"
        >
          {count === missions.length
            ? `${missions.length}つとも達成`
            : `${missions.length}つ${count > 0 ? `のうち${count}つを達成` : ""}（順番は自由）`}
        </span>
      </p>
      <ul className="space-y-1.5">
        {missions.map(({ id, text }) => {
          const done = achieved.has(id);
          return (
            <li
              key={id}
              className="flex items-start gap-2 text-sm leading-relaxed text-foreground"
            >
              {done ? (
                <CheckCircle2
                  size={18}
                  role="img"
                  aria-label="達成"
                  className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                />
              ) : (
                <Circle
                  size={18}
                  role="img"
                  aria-label="未達成"
                  className="mt-0.5 shrink-0 text-muted-foreground"
                />
              )}
              <span className="min-w-0 break-words">{text}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
