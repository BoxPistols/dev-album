import type { ReactNode } from "react";
import PlaceBadge from "./PlaceBadge";

/** ページの中で操作できる図・演習の枠 */
export default function LabFrame({
  title,
  hint,
  children,
}: {
  title: string;
  /** 何をすると何が起きるか */
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="not-prose rounded-2xl border border-border bg-muted p-4 space-y-4">
      <div>
        <PlaceBadge place="page" />
        <h3 className="mt-2 text-base font-bold text-foreground">{title}</h3>
        {hint && (
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
