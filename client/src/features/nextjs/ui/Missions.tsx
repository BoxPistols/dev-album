import { CheckCircle2, Circle } from "lucide-react";
import type { Mission } from "../core/types";
import InlineCode from "./InlineCode";

/** ミッションの一覧。順番は決めない。達成した印は、はじめからに戻しても残る */
export default function Missions({
  missions,
  achieved,
}: {
  /** 判定のしかたは、置く枠ごとに違う。ここでは文だけを使う */
  missions: readonly Pick<Mission, "id" | "text" | "note">[];
  achieved: ReadonlySet<string>;
}) {
  const count = missions.filter(({ id }) => achieved.has(id)).length;
  return (
    <div className="space-y-2 rounded-xl border border-border bg-card p-3">
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-bold text-foreground">
        やってみる
        <span role="status" className="text-xs font-medium text-muted-foreground">
          {count === missions.length
            ? `${missions.length}つとも達成`
            : `${missions.length}つ${count > 0 ? `のうち${count}つを達成` : ""}（順番は自由）`}
        </span>
      </p>
      <ol className="space-y-2">
        {missions.map(({ id, text, note }) => {
          const done = achieved.has(id);
          const Icon = done ? CheckCircle2 : Circle;
          return (
            <li key={id} className="flex items-start gap-2 text-sm leading-relaxed text-foreground">
              <Icon
                size={18}
                role="img"
                aria-label={done ? "達成" : "未達成"}
                className={`mt-0.5 shrink-0 ${done ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}`}
              />
              <span className="min-w-0 break-words">
                <InlineCode text={text} />
                {note && (
                  // 達成する前から場所を取っておき、印が付いたときに画面を下げない
                  <span
                    aria-hidden={!done}
                    className={`block text-xs leading-relaxed text-muted-foreground ${done ? "" : "invisible"}`}
                  >
                    <InlineCode text={note} />
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
