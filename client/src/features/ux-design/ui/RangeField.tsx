import { useId } from "react";

/** つまみ。いまの値を、単位を付けて右上に出す */
export default function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = String,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** 値の見せ方。読み上げソフトにも同じ文字を伝える */
  format?: (value: number) => string;
}) {
  const id = useId();
  const text = format(value);
  return (
    <div className="min-w-0">
      <div className="flex justify-between gap-3 text-sm text-foreground">
        <label htmlFor={id}>{label}</label>
        <span aria-hidden="true" className="font-bold tabular-nums">
          {text}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(event) => onChange(Number(event.target.value))}
        className="block h-9 w-full rounded-lg accent-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      />
    </div>
  );
}
