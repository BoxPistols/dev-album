import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "./buttons";

/** 図を1つずつ進める操作。最後まで進むと、最初に戻るボタンに変わる */
export default function StepControls({
  index,
  count,
  onChange,
  nextLabel = "次へ",
}: {
  index: number;
  count: number;
  onChange: (index: number) => void;
  nextLabel?: string;
}) {
  const last = index >= count - 1;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* disabledにすると、押して最初に戻ったときにフォーカスが消える */}
      <button
        type="button"
        aria-disabled={index === 0}
        onClick={() => index > 0 && onChange(index - 1)}
        className={SECONDARY_BUTTON}
      >
        <ChevronLeft size={16} aria-hidden="true" />
        戻る
      </button>
      <button
        type="button"
        onClick={() => onChange(last ? 0 : index + 1)}
        className={PRIMARY_BUTTON}
      >
        {last ? (
          <>
            <RotateCcw size={16} aria-hidden="true" />
            最初から
          </>
        ) : (
          <>
            {nextLabel}
            <ChevronRight size={16} aria-hidden="true" />
          </>
        )}
      </button>
      <span className="text-xs tabular-nums text-muted-foreground">
        {index + 1} / {count}
      </span>
    </div>
  );
}
