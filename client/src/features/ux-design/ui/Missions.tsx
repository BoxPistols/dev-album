import { useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";

export interface Mission {
  text: string;
  /** いまの状態が、条件を満たしているか */
  met: boolean;
}

interface Achieved {
  all: ReadonlySet<string>;
  /** 直前の操作で満たした条件。1回の操作で2つ満たすこともある */
  latest: readonly string[];
}

/** 一度満たした条件は、操作を戻しても達成のままにする */
function useAchieved(missions: readonly Mission[]): Achieved {
  const [achieved, setAchieved] = useState<Achieved>({
    all: new Set(),
    latest: [],
  });
  const fresh = missions
    .filter(({ met, text }) => met && !achieved.all.has(text))
    .map(({ text }) => text);
  if (fresh.length > 0) {
    setAchieved({ all: new Set([...achieved.all, ...fresh]), latest: fresh });
  }
  return achieved;
}

/** 試すことの一覧。順番は決めず、条件を満たしたものに印を付ける */
export default function Missions({
  missions,
}: {
  missions: readonly Mission[];
}) {
  const { all: achieved, latest } = useAchieved(missions);
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <p className="flex flex-wrap justify-between gap-x-3 text-xs font-medium text-muted-foreground">
        <span>試すこと（どれからでも）</span>
        <span className="tabular-nums">
          {achieved.size} / {missions.length}
        </span>
      </p>
      <ul className="mt-2 space-y-1.5">
        {missions.map(({ text }) => {
          const done = achieved.has(text);
          return (
            <li
              key={text}
              className="flex items-start gap-2 text-sm leading-relaxed text-foreground"
            >
              {done ? (
                <CheckCircle2
                  size={18}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                />
              ) : (
                <Circle
                  size={18}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-muted-foreground"
                />
              )}
              <span className="min-w-0 flex-1">{text}</span>
              {/* 付いたときに行の折り返しが変わらないよう、場所を先に取っておく */}
              <span
                className={`mt-0.5 shrink-0 text-xs font-bold ${done ? "text-emerald-700 dark:text-emerald-300" : "invisible"}`}
              >
                達成
              </span>
            </li>
          );
        })}
      </ul>
      <p role="status" className="sr-only">
        {latest.length > 0 && `達成: ${latest.join("、")}`}
      </p>
    </div>
  );
}
