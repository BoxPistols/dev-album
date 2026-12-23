import { useId, useState, type ReactNode } from "react";
import { Check, CircleMinus, X } from "lucide-react";
import { useReport, type SingleReport } from "../core/meisai";
import LabFrame from "../ui/LabFrame";
import Verdict from "../ui/Verdict";
import {
  MAX_YEN,
  MONTHS,
  RULES,
  formatYen,
  parseYen,
  spansOf,
  toCsv,
  type Change,
} from "./change";

const RUNS = [1, 2, 3, 4].map((run) => ({ label: `${run}か月`, value: run }));
const GAPS = [
  { label: "続けて払う", value: 0 },
  { label: "1か月空く", value: 1 },
];

function Choices({
  label,
  items,
  value,
  onPick,
}: {
  label: string;
  items: { label: string; value: number }[];
  value: number;
  onPick: (value: number) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-pressed={item.value === value}
          onClick={() => onPick(item.value)}
          className="min-h-11 rounded-lg border border-border bg-card px-3 text-sm text-foreground transition duration-150 hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-primary aria-pressed:font-bold"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** 金額の入力欄。読める金額になったときだけ、図に伝える */
function YenField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const invalid = parseYen(text) === null;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        value={text}
        inputMode="numeric"
        autoComplete="off"
        aria-invalid={invalid}
        aria-describedby={`${id}-error`}
        onChange={(event) => {
          setText(event.target.value);
          const yen = parseYen(event.target.value);
          if (yen !== null) onChange(yen);
        }}
        className="min-h-11 w-full rounded-lg border border-border bg-card px-3 text-sm tabular-nums text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      />
      <p id={`${id}-error`} className="text-xs text-foreground">
        {invalid && `1から${MAX_YEN.toLocaleString("ja-JP")}までの数を入れます`}
      </p>
    </div>
  );
}

/** 6か月を横に並べ、同じ金額が続く月を1本の帯にする */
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
        {spansOf(change).map(({ yen, months }, i) => (
          <li
            key={months[0]}
            style={{ gridColumn: `span ${months.length}` }}
            className={`flex min-h-14 min-w-0 flex-col items-center justify-center rounded-lg border text-foreground ${
              yen === null
                ? "border-dashed border-border"
                : i === 0
                  ? "border-border bg-background"
                  : "border-primary bg-primary/10"
            }`}
          >
            <span className="sr-only">{months.join("、")}月</span>
            <span className="flex flex-wrap justify-center text-xs font-bold tabular-nums sm:text-sm">
              {yen === null ? (
                "なし"
              ) : (
                <>
                  {yen.toLocaleString("ja-JP")}
                  <span>円</span>
                </>
              )}
            </span>
            <span className="text-xs">{months.length}か月</span>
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
  const paid = MONTHS.length - change.run - change.gap;
  return (
    <>
      <Panel title="値上げ">
        {raise ? (
          <Found note={`${raise.since}から`}>
            {raise.shop} {formatYen(raise.before)} → {formatYen(raise.after)}
          </Found>
        ) : (
          <NotFound
            note={`合わない決まり: ${broken.map(({ text }) => text).join("、")}`}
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
    before: 990,
    after: 1290,
    run: 3,
    gap: 0,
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
      label="前の金額とあとの金額の間"
      items={GAPS}
      value={change.gap}
      onPick={(gap) => set({ gap })}
    />,
    <div className="grid grid-cols-2 gap-2">
      <YenField
        label="前の金額（円）"
        value={change.before}
        onChange={(before) => set({ before })}
      />
      <YenField
        label="あとの金額（円）"
        value={change.after}
        onChange={(after) => set({ after })}
      />
    </div>,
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
          <p className="min-h-24 text-sm text-muted-foreground">
            調べています…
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
