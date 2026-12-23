import { useId, useState } from "react";
import { Eye, Pencil, type LucideIcon } from "lucide-react";
import LabFrame from "../ui/LabFrame";
import SnippetOutput from "../ui/SnippetOutput";
import Verdict from "../ui/Verdict";
import { PLACEMENTS } from "./data";
import { overlapOf, spanOf, type Span } from "./timeline";

const BORROWS: { name: string; icon: LucideIcon; text: string }[] = [
  { name: "first", icon: Eye, text: "読むために借りている間" },
  { name: "push", icon: Pencil, text: "書き換えるために借りている間" },
];

const within = (span: Span | undefined, line: number) =>
  span !== undefined && span.from <= line && line <= span.to;

/** コードの行の横に、借用が続く範囲を縦の帯で出す */
function Timeline({ source }: { source: string }) {
  const bars = BORROWS.map((borrow) => ({
    ...borrow,
    span: spanOf(source, borrow.name),
  }));
  const [first, push] = bars.map((bar) => bar.span);
  const overlap = overlapOf(first, push);

  return (
    <table className="w-full border-separate border-spacing-x-1 border-spacing-y-0 rounded-lg border border-border bg-card py-2 pr-1 text-left font-mono text-xs leading-7 text-foreground">
      <thead className="text-muted-foreground">
        <tr>
          <th scope="col">
            <span className="sr-only">行</span>
          </th>
          {bars.map(({ name }) => (
            <th
              key={name}
              scope="col"
              className="w-9 text-center font-medium sm:w-14"
            >
              {name}
            </th>
          ))}
          <th scope="col">
            <span className="sr-only">コード</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {source.split("\n").map((indented, i) => {
          const line = i + 1;
          const code = indented.trimStart();
          return (
            <tr key={line}>
              <th
                scope="row"
                className="w-4 text-right font-normal text-muted-foreground"
              >
                {line}
              </th>
              {bars.map(({ name, icon: Icon, text, span }) => {
                if (line !== span.from) {
                  return within(span, line) ? null : <td key={name} />;
                }
                return (
                  <td
                    key={name}
                    rowSpan={span.to - span.from + 1}
                    className="rounded-md border border-primary bg-primary/10 text-primary"
                  >
                    <Icon size={14} aria-hidden="true" className="mx-auto" />
                    <span className="sr-only">{text}</span>
                  </td>
                );
              })}
              <td>
                {/* 狭い画面で折り返さないよう、字下げを詰める */}
                <div
                  className={`flex flex-wrap items-center gap-x-3 ${code === indented ? "pl-1" : "pl-4"}`}
                >
                  <code className={line === push.from ? "font-bold" : ""}>
                    {code}
                  </code>
                  {within(overlap, line) && (
                    <Verdict ok={false}>重なる</Verdict>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** 1件足す行の場所を変えて、借用が重なるとコンパイルが止まることを見る */
export default function BorrowTimeline() {
  const name = useId();
  const [picked, setPicked] = useState(PLACEMENTS[1]);

  return (
    <LabFrame
      title="足す行を動かして、借用の重なりを見る"
      hint="rows.push(7700);を置く場所を選ぶと、2つの借用が続く範囲（縦の帯）と、rustcに通した結果が変わります。"
    >
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-foreground">
          rows.push(7700);を置く場所
        </legend>
        <div className="flex flex-wrap gap-2">
          {PLACEMENTS.map((placement) => (
            <label
              key={placement.label}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground has-[:checked]:border-primary has-[:checked]:font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
            >
              <input
                type="radio"
                name={name}
                checked={picked === placement}
                onChange={() => setPicked(placement)}
                className="accent-primary"
              />
              {placement.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Timeline source={picked.snippet.source} />
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {BORROWS.map(({ name, icon: Icon, text }) => (
              <li key={name} className="flex items-center gap-1.5">
                <Icon size={14} aria-hidden="true" className="text-primary" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div role="status" className="min-w-0 space-y-3">
          <SnippetOutput result={picked.snippet.result} />
          <p className="text-sm leading-relaxed text-foreground">
            {picked.note}
          </p>
        </div>
      </div>
    </LabFrame>
  );
}
