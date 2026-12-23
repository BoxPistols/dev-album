import { ArrowRight } from "lucide-react";

const TYPES = [
  { owned: "String", borrowed: "&str" },
  { owned: "Vec<i64>", borrowed: "&[i64]" },
  { owned: "Vec<Row>", borrowed: "&[Row]" },
];

/** 値を持つ型と、その中身を借りて読む型を並べる */
export default function BorrowedTypes() {
  return (
    <table className="not-prose w-full table-fixed border-separate border-spacing-y-2 text-left text-xs">
      <thead>
        <tr className="text-muted-foreground">
          <th scope="col" className="w-1/2 px-3 font-medium">
            持っている型
          </th>
          <th scope="col" className="w-1/2 px-3 font-medium">
            借りて読む型
          </th>
        </tr>
      </thead>
      <tbody>
        {TYPES.map(({ owned, borrowed }) => (
          <tr key={owned}>
            <td className="rounded-l-lg border-y border-l border-border bg-card p-3 text-muted-foreground">
              <code>{owned}</code>
            </td>
            <td className="rounded-r-lg border-y border-r border-border bg-card p-3 text-foreground">
              <span className="flex items-center gap-2">
                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="shrink-0 text-primary"
                />
                <code className="font-bold">{borrowed}</code>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
