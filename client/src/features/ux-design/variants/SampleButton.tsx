import { CalendarPlus } from "lucide-react";
import type { Combination } from "./axes";

const VARIANT: Record<string, string> = {
  Primary: "border-transparent bg-primary text-primary-foreground",
  Secondary: "border-primary bg-card text-primary",
  Ghost: "border-transparent text-primary underline underline-offset-4",
  Danger:
    "border-red-700 bg-card text-red-700 dark:border-red-300 dark:text-red-300",
};

const SIZE: Record<string, string> = {
  Small: "h-8 px-3 text-xs",
  Medium: "h-10 px-4 text-sm",
  Large: "h-12 px-6 text-base",
};

/** Disabledは種類によらず同じ見た目、Hoverは影の線を足す */
const DISABLED = "border-dashed border-border bg-muted text-muted-foreground";
const HOVER = "ring-2 ring-primary/50 ring-offset-2 ring-offset-background";

/** 軸の値から決まる、ボタンの見本。押すための部品ではない */
export default function SampleButton({
  variant,
  size,
  state,
  icon,
}: Combination) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-2 font-bold ${SIZE[size]} ${state === "Disabled" ? DISABLED : VARIANT[variant]} ${state === "Hover" ? HOVER : ""}`}
    >
      {icon === "あり" && <CalendarPlus size={16} aria-hidden="true" />}
      予約する
    </span>
  );
}
