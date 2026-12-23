import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import OSToggle from "@/components/OSToggle";
import { useOS } from "@/contexts/OSContext";
import Terminal from "./Terminal";

export interface OsStep {
  icon: LucideIcon;
  title: string;
  text: ReactNode;
  run?: { cmd: string; output?: string };
}

export type OsGuides = Record<
  "mac" | "windows",
  { label: string; steps: OsStep[] }
>;

/** OSごとに違う手順。選んだOSの分だけを出す */
export default function OsSteps({ guides }: { guides: OsGuides }) {
  const { selectedOS } = useOS();
  const { label, steps } = guides[selectedOS];
  return (
    <div className="not-prose space-y-3">
      <OSToggle />
      <p role="status" className="text-sm font-bold text-foreground">
        {label}
      </p>
      <ol className="space-y-3">
        {steps.map(({ icon: Icon, title, text, run }, i) => (
          <li
            key={title}
            className="space-y-3 rounded-xl border border-border bg-card p-4"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-primary text-sm tabular-nums text-primary"
              >
                {i + 1}
              </span>
              <Icon
                size={18}
                aria-hidden="true"
                className="shrink-0 text-primary"
              />
              {title}
            </h3>
            <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
              {text}
            </div>
            {run && <Terminal run={run} />}
          </li>
        ))}
      </ol>
    </div>
  );
}
