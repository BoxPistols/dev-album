import { Minus, Pencil, Plus, type LucideIcon } from "lucide-react";
import { markRows, type RowMark } from "../engine/diff";
import type { DataTable } from "../engine/types";

const MARKS: Record<
  Exclude<RowMark, "same">,
  { icon: LucideIcon; label: string; style: string }
> = {
  added: {
    icon: Plus,
    label: "追加",
    style: "text-emerald-700 dark:text-emerald-300",
  },
  changed: {
    icon: Pencil,
    label: "変更",
    style: "text-amber-700 dark:text-amber-300",
  },
  removed: {
    icon: Minus,
    label: "削除",
    style: "text-red-700 dark:text-red-300",
  },
};

function Mark({ mark }: { mark: RowMark }) {
  if (mark === "same") return null;
  const { icon: Icon, label, style } = MARKS[mark];
  return (
    <span className={`inline-flex items-center gap-1 font-bold ${style}`}>
      <Icon size={12} aria-hidden="true" />
      {label}
    </span>
  );
}

/** サーバーが持っているデータの表。直前の操作で変わった行に印を付ける */
export default function ServerData({
  before,
  after,
}: {
  before: DataTable;
  after: DataTable;
}) {
  const rows = markRows(before, after);
  return (
    <div className="min-w-0">
      <h4 className="mb-1 text-sm font-bold text-foreground">{after.title}</h4>
      <div
        role="region"
        aria-label={after.title}
        tabIndex={0}
        className={`overflow-auto rounded-xl border border-border bg-card focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${after.tall ? "h-80" : "max-h-72 min-h-40"}`}
      >
        <table className="w-full text-left text-xs text-foreground">
          <thead className="sticky top-0 bg-card">
            <tr>
              <th
                scope="col"
                className="w-16 border-b border-border px-3 py-2 font-medium whitespace-nowrap text-muted-foreground"
              >
                変化
              </th>
              {after.columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="border-b border-border px-3 py-2 font-medium whitespace-nowrap text-muted-foreground"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.key}-${row.mark === "removed" ? "old" : "now"}`}
                className="border-b border-border last:border-b-0"
              >
                <td className="px-3 py-2 whitespace-nowrap">
                  <Mark mark={row.mark} />
                </td>
                {row.cells.map((cell, i) => (
                  <td
                    key={i}
                    className={`px-3 py-2 whitespace-nowrap ${
                      row.mark === "removed"
                        ? "text-muted-foreground line-through"
                        : ""
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="px-3 py-2 text-xs text-muted-foreground">
            {after.empty}
          </p>
        )}
      </div>
    </div>
  );
}
