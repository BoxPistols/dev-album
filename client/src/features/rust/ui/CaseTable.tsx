import type { ReactNode } from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";

interface Case {
  icon: LucideIcon;
  label: ReactNode;
  /** 段階ごとに起きること。columnsと同じ順 */
  cells: readonly { value: ReactNode; text: string }[];
}

/** 場合（行）ごとに、段階（列）を左から右へ進むと何が起きるか */
export default function CaseTable({
  corner,
  columns,
  cases,
}: {
  /** 1列目の見出し。何の場合かを書く */
  corner: string;
  columns: readonly ReactNode[];
  cases: readonly Case[];
}) {
  return (
    <div className="not-prose rounded-xl border border-border bg-card px-3 pt-3 sm:px-4">
      <table className="w-full table-fixed text-left text-xs">
        <thead>
          <tr className="align-bottom text-muted-foreground">
            <th
              scope="col"
              className={`pb-2 pr-2 font-medium ${columns.length > 2 ? "w-[18%]" : "w-[32%]"}`}
            >
              {corner}
            </th>
            {columns.map((column, i) => (
              <th key={i} scope="col" className="break-words pb-2 pr-2">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cases.map(({ icon: Icon, label, cells }, i) => (
            <tr key={i} className="border-t border-border align-top">
              <th
                scope="row"
                className="break-words py-3 pr-2 font-bold text-foreground sm:text-sm"
              >
                <Icon
                  size={16}
                  aria-hidden="true"
                  className="mb-1 text-primary"
                />
                {label}
              </th>
              {cells.map(({ value, text }, j) => (
                <td key={j} className="py-3 pr-2">
                  <div className="flex gap-1.5">
                    {j > 0 && (
                      <ArrowRight
                        size={14}
                        aria-hidden="true"
                        className="mt-0.5 hidden shrink-0 text-primary sm:block"
                      />
                    )}
                    <div className="min-w-0 break-words">
                      <span className="font-bold text-foreground sm:text-sm">
                        {value}
                      </span>
                      <p className="mt-1 leading-relaxed text-muted-foreground">
                        {text}
                      </p>
                    </div>
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
