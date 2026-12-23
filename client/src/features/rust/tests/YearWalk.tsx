import { ArrowRight, Check, Minus } from "lucide-react";

/** 2026-11・2026-12・2027-01に払ったときの、さかのぼる順。countは、払っていれば何か月目か */
const WALKS = [
  {
    code: "いまのコード",
    answer: "1か月と数える",
    months: [{ month: "2027-01", count: 1 }, { month: "2027-00" }],
  },
  {
    code: "直したあと",
    answer: "3か月と数える",
    months: [
      { month: "2027-01", count: 1 },
      { month: "2026-12", count: 2 },
      { month: "2026-11", count: 3 },
    ],
  },
];

/** 続いた月を1か月ずつさかのぼるとき、年の変わり目で途切れる様子 */
export default function YearWalk() {
  return (
    <ul className="not-prose space-y-2">
      {WALKS.map(({ code, answer, months }) => (
        <li
          key={code}
          className="space-y-2 rounded-xl border border-border bg-card p-3 text-sm text-foreground"
        >
          <p className="flex flex-wrap justify-between gap-x-3">
            <span className="text-muted-foreground">{code}</span>
            <span className="font-bold">{answer}</span>
          </p>
          <ol className="grid grid-cols-3 gap-5">
            {months.map(({ month, count }, i) => {
              const Icon = count ? Check : Minus;
              return (
                <li
                  key={month}
                  className={`relative flex min-h-12 flex-col items-center justify-center whitespace-nowrap rounded-lg border tabular-nums ${
                    count
                      ? "border-primary bg-primary/10 font-bold"
                      : "border-dashed border-muted-foreground/50 text-muted-foreground"
                  }`}
                >
                  {i > 0 && (
                    <ArrowRight
                      size={16}
                      aria-hidden="true"
                      className="absolute right-full mr-0.5 text-primary"
                    />
                  )}
                  {month}
                  <span className="flex items-center gap-1 text-xs">
                    <Icon size={14} aria-hidden="true" className="shrink-0" />
                    {count ? `${count}か月目` : "なし"}
                  </span>
                </li>
              );
            })}
          </ol>
        </li>
      ))}
    </ul>
  );
}
