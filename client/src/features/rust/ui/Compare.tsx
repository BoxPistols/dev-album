import { ArrowRight } from "lucide-react";

/** TypeScriptでの書き方と、Rustでの書き方を並べる */
export default function Compare({
  pairs,
}: {
  pairs: readonly { ts: string; rust: string }[];
}) {
  return (
    <table className="not-prose w-full table-fixed border-separate border-spacing-y-2 text-left text-xs">
      <thead>
        <tr className="text-muted-foreground">
          <th scope="col" className="w-1/2 px-3 font-medium">
            TypeScript
          </th>
          <th scope="col" className="w-1/2 px-3 font-medium">
            Rust
          </th>
        </tr>
      </thead>
      <tbody>
        {pairs.map(({ ts, rust }) => (
          <tr key={rust} className="align-top">
            <td className="rounded-l-lg border-y border-l border-border bg-card p-3 text-muted-foreground">
              <pre className="whitespace-pre-wrap break-words">
                <code>{ts}</code>
              </pre>
            </td>
            <td className="rounded-r-lg border-y border-r border-border bg-card p-3 text-foreground">
              <div className="flex gap-2">
                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <pre className="min-w-0 whitespace-pre-wrap break-words font-bold">
                  <code>{rust}</code>
                </pre>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
