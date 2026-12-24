import { CheckCircle2, Circle, Lightbulb } from "lucide-react";

export interface MissionItem {
  id: string;
  title: string;
  hint?: string;
}

/** やってみること。順番は決めず、達成したものに印を付ける */
export default function Missions({
  missions,
  achieved,
}: {
  missions: MissionItem[];
  achieved: string[];
}) {
  const count = missions.filter((m) => achieved.includes(m.id)).length;
  return (
    <div>
      <p className="text-sm font-bold text-foreground">
        やってみること
        <span className="ml-2 text-xs font-normal text-muted-foreground">
          {count === missions.length
            ? "すべて達成"
            : `${count}/${missions.length}を達成。順番は自由`}
        </span>
      </p>
      <ul className="mt-2 grid gap-2 md:grid-cols-2">
        {missions.map((mission) => {
          const done = achieved.includes(mission.id);
          const Icon = done ? CheckCircle2 : Circle;
          return (
            <li
              key={mission.id}
              className="flex items-start gap-2 rounded-lg border border-border bg-card px-3 py-2"
            >
              <Icon
                size={18}
                role="img"
                aria-label={done ? "達成" : "未達成"}
                className={`mt-0.5 shrink-0 ${
                  done
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-muted-foreground"
                }`}
              />
              <div className="min-w-0 text-sm text-foreground">
                <p>{mission.title}</p>
                {mission.hint && (
                  <details className="mt-1 text-xs text-muted-foreground">
                    <summary className="inline-flex min-h-6 cursor-pointer items-center gap-1 rounded underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      <Lightbulb size={12} aria-hidden="true" />
                      手がかり
                    </summary>
                    <p className="mt-1 leading-relaxed">{mission.hint}</p>
                  </details>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
