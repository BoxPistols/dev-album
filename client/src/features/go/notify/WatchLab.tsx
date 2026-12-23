import { useState } from "react";
import { AlarmClock, OctagonX, RotateCcw, SquareTerminal } from "lucide-react";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import CodeLines from "@/features/course/ui/CodeLines";
import LabFrame from "@/features/course/ui/LabFrame";
import { START, WATCH_SOURCE, interrupt, tick } from "./watch";

/** 時間が来るのと、止める合図の、早いほうで進む様子を見る */
export default function WatchLab() {
  const [state, setState] = useState(START);
  const { line, text, output, stopped } = state;
  return (
    <LabFrame
      title="時間が来るか、止められるまで待つ"
      hint="ボタンを押すと、待っていたところから進みます。色の付いた行が、進むきっかけになった行です。"
    >
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-disabled={stopped}
          onClick={() => setState(tick)}
          className={PRIMARY_BUTTON}
        >
          <AlarmClock size={16} aria-hidden="true" />
          30分たつ
        </button>
        <button
          type="button"
          aria-disabled={stopped}
          onClick={() => setState(interrupt)}
          className={SECONDARY_BUTTON}
        >
          <OctagonX size={16} aria-hidden="true" />
          Ctrl+Cを押す
        </button>
        <button
          type="button"
          onClick={() => setState(START)}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={16} aria-hidden="true" />
          最初から
        </button>
      </div>
      <p role="status" className="min-h-12 text-sm text-foreground">
        {text}
      </p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0">
          <CodeLines source={WATCH_SOURCE} active={line} />
        </div>
        <div className="min-w-0 rounded-lg border border-border bg-card p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <SquareTerminal
              size={14}
              aria-hidden="true"
              className="text-primary"
            />
            ターミナル
          </p>
          <ul className="font-mono text-sm text-foreground">
            {output.map((row, i) => (
              <li key={i}>{row}</li>
            ))}
          </ul>
        </div>
      </div>
    </LabFrame>
  );
}
