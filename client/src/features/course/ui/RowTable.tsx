import type { ReactNode } from "react";

/** 見出しの行が付いた表。1列目は、その行の名前 */
export default function RowTable({
  title,
  heads,
  rows,
}: {
  title?: ReactNode;
  heads: readonly string[];
  /** 1行分の中身。headsと同じ順 */
  rows: readonly (readonly ReactNode[])[];
}) {
  return (
    <div
      className="not-prose overflow-x-auto rounded-xl border border-border bg-card"
      tabIndex={0}
      role="region"
      aria-label={heads.join("・")}
    >
      {title && (
        <p className="flex items-center gap-1.5 px-3 pt-3 text-sm font-bold text-foreground">
          {title}
        </p>
      )}
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr>
            {heads.map((head) => (
              <th key={head} scope="col" className="px-3 pt-2 font-medium">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(([name, ...cells], i) => (
            <tr key={i} className="align-top">
              <th
                scope="row"
                className="w-1/3 break-words px-3 py-2 font-medium text-foreground"
              >
                {name}
              </th>
              {cells.map((cell, j) => (
                <td key={j} className="wrap-anywhere px-3 py-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
