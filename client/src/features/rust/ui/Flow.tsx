import { Fragment, type ReactNode } from "react";
import { ArrowDown, ArrowRight, type LucideIcon } from "lucide-react";

export interface FlowItem {
  icon: LucideIcon;
  title: string;
  text?: ReactNode;
}

/** 順に進む流れ。広い画面では横に、狭い画面では縦に並べる */
export default function Flow({
  label,
  items,
}: {
  /** 何の流れか */
  label: string;
  items: readonly FlowItem[];
}) {
  return (
    <ol
      aria-label={label}
      className="not-prose flex flex-col items-stretch gap-2 md:flex-row"
    >
      {items.map(({ icon: Icon, title, text }, i) => (
        <Fragment key={title}>
          <li className="flex min-w-0 flex-1 gap-3 rounded-xl border border-border bg-card p-4 md:flex-col md:gap-2">
            <Icon
              size={20}
              aria-hidden="true"
              className="shrink-0 text-primary"
            />
            <div className="min-w-0">
              <p className="break-words text-sm font-bold text-foreground">
                {title}
              </p>
              {text && (
                <div className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                  {text}
                </div>
              )}
            </div>
          </li>
          {i < items.length - 1 && (
            <li
              role="presentation"
              className="flex shrink-0 items-center justify-center text-primary"
            >
              <ArrowRight
                size={18}
                aria-hidden="true"
                className="hidden md:block"
              />
              <ArrowDown size={18} aria-hidden="true" className="md:hidden" />
            </li>
          )}
        </Fragment>
      ))}
    </ol>
  );
}
