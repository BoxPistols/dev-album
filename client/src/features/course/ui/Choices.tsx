import { useId } from "react";
import { SECONDARY_BUTTON } from "./buttons";

/** 並んだボタンから1つを選ぶ。図に入れる例や、図の見せ方の切り替えに使う */
export default function Choices<T>({
  label = "例",
  showLabel = false,
  items,
  value,
  onPick,
}: {
  /** 何を選ぶボタンか。読み上げソフトに伝える */
  label?: string;
  /** labelを、ボタンの上にも表示する */
  showLabel?: boolean;
  items: readonly { label: string; value: T }[];
  /** いま入っている値。同じ値のボタンを、選んだ状態にする */
  value: T;
  onPick: (value: T) => void;
}) {
  const id = useId();
  return (
    <div>
      <p
        id={id}
        className={showLabel ? "mb-1 text-xs text-muted-foreground" : "sr-only"}
      >
        {label}
      </p>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={item.value === value}
            onClick={() => onPick(item.value)}
            className={`${SECONDARY_BUTTON} aria-pressed:border-primary aria-pressed:font-bold`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
