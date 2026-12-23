import { useState, type ReactNode } from "react";
import { Check, CircleMinus, X } from "lucide-react";
import {
  LOADING,
  formatYen,
  useReport,
  type SingleReport,
} from "../core/meisai";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import {
  BEFORE,
  MONTHS,
  RULES,
  spansOf,
  toCsv,
  type Change,
  type NextMonth,
} from "./change";

const RUNS = [1, 2, 3, 4].map((run) => ({ label: `${run}か月`, value: run }));
const NEXTS: { label: string; value: NextMonth }[] = [
  { label: "新しい金額だけ", value: "after" },
  { label: "払わない", value: "none" },
  { label: "ほかの買い物も", value: "both" },
];
const AFTERS = [1290, 991, BEFORE, 790].map((yen) => ({
  label: formatYen(yen),
  value: yen,
}));

/** 6か月を横に並べ、同じ払い方が続く月を1本の帯にする */
function Timeline({ change }: { change: Change }) {
  return (
    <div className="space-y-1 rounded-xl border border-border bg-card p-2 text-center sm:p-3">
      <div
        aria-hidden="true"
        className="grid grid-cols-6 gap-1 text-xs text-muted-foreground"
      >
        {MONTHS.map((month) => (
          <span key={month}>{month}月</span>
        ))}
      </div>
      <ol aria-label="動画見放題の支払い" className="grid grid-cols-6 gap-1">
        {spansOf(change).map(({ yens, months }, i) => (
          <li
            key={months[0]}
            style={{ gridColumn: `span ${months.length}` }}
            className={`flex min-h-14 min-w-0 flex-col items-center justify-center rounded-lg border text-foreground ${
              yens.length === 0
                ? "border-dashed border-muted-foreground/50"
                : i === 0
                  ? "border-border bg-background"
                  : "border-primary bg-primary/10"
            }`}
          >
            <span className="sr-only">{months.join("、")}月</span>
            {yens.length === 0 && (
              <span className="text-xs font-bold sm:text-sm">なし</span>
            )}
            {yens.map((yen) => (
              <span
                key={yen}
                className="flex flex-wrap justify-center text-xs font-bold tabular-nums sm:text-sm"
              >
                {yen.toLocaleString("ja-JP")}
                {/* 2つの金額が入る月は、狭い画面では単位を目に見せない（下の決まりに、円を付けて出る） */}
                <span
                  className={yens.length > 1 ? "max-sm:sr-only" : undefined}
                >
                  円
                </span>
              </span>
            ))}
            {yens.length < 2 && (
              <span className="text-xs">{months.length}か月</span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-24 rounded-xl border border-border bg-card p-3">
      <p className="mb-1.5 text-xs text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

function Found({ note, children }: { note: string; children: ReactNode }) {
  return (
    <>
      <Verdict ok>{children}</Verdict>
      <p className="mt-1 text-sm text-foreground">{note}</p>
    </>
  );
}

function NotFound({ note }: { note: string }) {
  return (
    <>
      <p className="flex items-start gap-1.5 text-sm font-bold text-muted-foreground">
        <CircleMinus size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        見つかりませんでした
      </p>
      <p className="mt-1 text-sm text-foreground">{note}</p>
    </>
  );
}

/** アプリの「値上げ」と「毎月続いている支払い」に出る内容 */
function Answer({ report, change }: { report: SingleReport; change: Change }) {
  const [raise] = report.raises;
  const [recurring] = report.recurring;
  const broken = RULES.filter(({ check }) => !check(change).ok);
  const paid = MONTHS.length - change.run - (change.next === "none" ? 1 : 0);
  return (
    <>
      <Panel title="値上げ">
        {raise ? (
          <Found note={`${raise.since}から`}>
            {raise.shop} {formatYen(raise.before)} → {formatYen(raise.after)}
          </Found>
        ) : (
          <NotFound
            note={`合わない決まり: ${broken.map(({ text }) => `「${text}」`).join("")}`}
          />
        )}
      </Panel>
      <Panel title="毎月続いている支払い">
        {recurring ? (
          <Found note={`${recurring.months}か月連続`}>
            {recurring.shop} 月{formatYen(recurring.yen)}
          </Found>
        ) : (
          <NotFound
            note={`${formatYen(change.after)}は、まだ${paid}か月です。3か月続くと出ます`}
          />
        )}
      </Panel>
    </>
  );
}

/** 金額の変わり方を変え、値上げとして見つかるかを、実物のRustで確かめる */
export default function RaiseLab() {
  const [change, setChange] = useState<Change>({
    after: 1290,
    run: 3,
    next: "after",
  });
  const result = useReport(toCsv(change));
  const set = (part: Partial<Change>) => setChange({ ...change, ...part });

  const controls = [
    <Choices
      label="前の金額を払った月の数"
      items={RUNS}
      value={change.run}
      onPick={(run) => set({ run })}
    />,
    <Choices
      label="前の金額が終わった次の月"
      items={NEXTS}
      value={change.next}
      onPick={(next) => set({ next })}
    />,
    <Choices
      label="新しい金額"
      items={AFTERS}
      value={change.after}
      onPick={(after) => set({ after })}
    />,
  ];

  return (
    <LabFrame
      title="どう変わったら、値上げか"
      hint="決まりを1つずつ崩すと、値上げとして見つからなくなります。判定は、このページで書くRustのコードが出します。"
    >
      <Timeline change={change} />
      <ol className="divide-y divide-border rounded-xl border border-border bg-card">
        {RULES.map(({ text, check }, i) => {
          const { ok, seen } = check(change);
          const Icon = ok ? Check : X;
          return (
            <li
              key={text}
              className="grid grid-cols-1 items-center gap-2 p-3 lg:grid-cols-2 lg:gap-4"
            >
              <div className="flex items-start gap-1.5 text-sm">
                <Icon
                  size={16}
                  role="img"
                  aria-label={ok ? "合う" : "合わない"}
                  className="mt-0.5 shrink-0 text-foreground"
                />
                <div className="min-w-0">
                  <p className="font-bold text-foreground">{text}</p>
                  <p className="text-muted-foreground">{seen}</p>
                </div>
              </div>
              {controls[i]}
            </li>
          );
        })}
      </ol>
      <div role="status" className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        {!result ? (
          // 読めたあとの2つの欄と同じ高さにして、下の本文をずらさない
          <p className="min-h-50 text-sm text-muted-foreground lg:min-h-24">
            {LOADING}
          </p>
        ) : result.ok ? (
          <Answer report={result.report} change={change} />
        ) : (
          <Verdict ok={false}>{result.message}</Verdict>
        )}
      </div>
    </LabFrame>
  );
}
