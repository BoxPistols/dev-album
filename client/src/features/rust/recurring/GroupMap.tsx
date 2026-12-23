import { ArrowDown, ArrowRight } from "lucide-react";

/** 箱ごとの、読んだ行（読んだ順）と、集まった月 */
const GROUPS = [
  {
    shop: "動画見放題",
    yen: 990,
    read: ["2026-08"],
    months: ["2026-08"],
    note: "同じ店でも、金額が違えば別の箱になる",
  },
  {
    shop: "動画見放題",
    yen: 1290,
    read: ["2026-11", "2026-10"],
    months: ["2026-10", "2026-11"],
    note: "読んだ順に関係なく、古い月から並ぶ",
  },
  {
    shop: "喫茶こもれび",
    yen: 450,
    read: ["2026-10", "2026-10"],
    months: ["2026-10"],
    note: "同じ月に2回払っても、1か月になる",
  },
];

/** group_monthsが、明細の行を店と金額の組に分け、月を集める様子 */
export default function GroupMap() {
  return (
    <ul className="not-prose space-y-2">
      {GROUPS.map(({ shop, yen, read, months, note }) => (
        <li
          key={`${shop}${yen}`}
          className="grid grid-cols-1 items-center gap-2 rounded-xl border border-border bg-card p-3 text-sm text-foreground lg:grid-cols-[1fr_auto_1fr] lg:gap-4"
        >
          <div>
            <p className="mb-1 text-xs text-muted-foreground">読んだ行</p>
            {read.map((month, i) => (
              <p key={i} className="flex flex-wrap gap-x-3 tabular-nums">
                <span>{month}</span>
                <span>{shop}</span>
                <span className="ml-auto">{yen}円</span>
              </p>
            ))}
          </div>
          <ArrowRight
            size={18}
            aria-hidden="true"
            className="hidden text-primary lg:block"
          />
          <ArrowDown
            size={18}
            aria-hidden="true"
            className="mx-auto text-primary lg:hidden"
          />
          <div>
            <p className="mb-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
              <span>箱の名前</span>
              <code className="text-foreground">{`("${shop}", ${yen})`}</code>
            </p>
            <p className="flex flex-wrap gap-1 tabular-nums">
              {months.map((month) => (
                <span
                  key={month}
                  className="rounded-lg border border-primary bg-primary/10 px-2 py-0.5 font-bold"
                >
                  {month}
                </span>
              ))}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{note}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
