import type { ReactNode } from "react";
import { CheckCircle2, Info } from "lucide-react";

/** いまの状態の読み取り。目標に届いたときだけ、印と色を変える */
export default function Finding({
  reached,
  children,
}: {
  reached: boolean;
  children: ReactNode;
}) {
  const Icon = reached ? CheckCircle2 : Info;
  return (
    <p
      className={`flex items-start gap-1.5 text-sm font-bold leading-relaxed ${reached ? "text-emerald-700 dark:text-emerald-300" : "text-foreground"}`}
    >
      <Icon size={16} aria-hidden="true" className="mt-1 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}
