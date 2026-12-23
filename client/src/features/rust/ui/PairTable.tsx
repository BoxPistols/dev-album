import { ArrowRight } from "lucide-react";

const CODE = "whitespace-pre-wrap break-words";

/** 左の書き方が、右の書き方に対応することを並べる表 */
export default function PairTable({
  heads,
  pairs,
}: {
  heads: readonly [string, string];
  pairs: readonly (readonly [string, string])[];
}) {
  return (
    <table className="not-prose w-full table-fixed border-separate border-spacing-y-2 text-left text-xs">
      <thead>
        <tr className="text-muted-foreground">
          {heads.map((head) => (
            <th key={head} scope="col" className="w-1/2 px-3 font-medium">
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {pairs.map(([left, right]) => (
          <tr key={right} className="align-top">
            <td className="rounded-l-lg border-y border-l border-border bg-card p-3 text-muted-foreground">
              <pre className={CODE}>
                <code>{left}</code>
              </pre>
            </td>
            <td className="rounded-r-lg border-y border-r border-border bg-card p-3 text-foreground">
              <div className="flex gap-2">
                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <pre className={`${CODE} min-w-0 font-bold`}>
                  <code>{right}</code>
                </pre>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
