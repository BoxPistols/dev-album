import type { ReactNode } from "react";
import { CheckCircle2, XCircle, type LucideIcon } from "lucide-react";

/** うまくいったか・止まったかを、アイコンと色と文字で示す */
export default function Verdict({
  ok,
  icon: Icon = ok ? CheckCircle2 : XCircle,
  children,
}: {
  ok: boolean;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <p
      className={`flex items-start gap-1.5 text-sm font-bold ${
        ok
          ? "text-emerald-700 dark:text-emerald-300"
          : "text-red-700 dark:text-red-300"
      }`}
    >
      <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}
