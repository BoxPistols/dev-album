import { SECONDARY_BUTTON } from "./buttons";

/** 図に入れる例を選ぶボタン */
export default function Examples<T>({
  items,
  value,
  onPick,
}: {
  items: readonly { label: string; value: T }[];
  /** いま入っている値。同じ例のボタンを、選んだ状態にする */
  value: T;
  onPick: (value: T) => void;
}) {
  return (
    <div role="group" aria-label="例" className="flex flex-wrap gap-2">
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
  );
}
