import { CircleCheck, Clock, Hourglass, TimerOff } from "lucide-react";
import type { Fetching } from "./schedule";

/** そのサイトが、時刻nowに何をしているか */
export function stateAt({ start, end, timedOut }: Fetching, now: number) {
  if (now < start) return { icon: Clock, text: "順番を待っている" };
  if (now < end) return { icon: Hourglass, text: "返事を待っている" };
  if (timedOut) return { icon: TimerOff, text: "時間切れ" };
  return { icon: CircleCheck, text: "読めた" };
}

/** サイトごとに、いつからいつまで待つかを、横棒で並べる */
export default function WaitChart({
  fetchings,
  span,
  now,
}: {
  fetchings: readonly Fetching[];
  /** 横幅いっぱいが表す秒数 */
  span: number;
  /** 線を引く時刻（秒） */
  now: number;
}) {
  const at = (seconds: number) => `${(seconds / span) * 100}%`;
  return (
    <ul className="space-y-2" aria-label="サイトごとの待ち時間">
      {fetchings.map((f) => {
        const { icon: Icon, text } = stateAt(f, now);
        return (
          <li
            key={f.name}
            className="rounded-lg border border-border bg-card px-3 py-2"
          >
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-foreground">
              {f.name}
              <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                <Icon size={14} aria-hidden="true" className="text-primary" />
                {text}（{f.start.toFixed(1)}〜{f.end.toFixed(1)}秒）
              </span>
            </p>
            <div
              aria-hidden="true"
              className="relative mt-1.5 h-4 rounded bg-muted"
            >
              <div
                className="absolute inset-y-0 rounded border border-primary bg-primary/10"
                style={{ left: at(f.start), width: at(f.end - f.start) }}
              />
              {now > f.start && (
                <div
                  className="absolute inset-y-0 rounded bg-primary"
                  style={{
                    left: at(f.start),
                    width: at(Math.min(now, f.end) - f.start),
                  }}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
