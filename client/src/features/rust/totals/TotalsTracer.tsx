import { useState } from "react";
import { ChevronRight, PackagePlus, Plus } from "lucide-react";
import LabFrame from "../ui/LabFrame";
import StepControls from "../ui/StepControls";
import { SECONDARY_BUTTON } from "../ui/buttons";
import { STATEMENTS, sortByYen, traceTotals, type Row } from "./trace";

const ROWS = STATEMENTS.flatMap((statement) => statement.rows);

/** 最後に、箱からVecへ並べるところ */
const TO_VEC = [
  { code: "totals.into_iter()", text: "箱を、名前の順に1つずつ取り出す" },
  { code: ".map(…).collect()", text: "1つずつTotalにして、Vecに集める" },
];

const MODES = {
  month: {
    label: "月ごと",
    keyOf: (row: Row) => row.month,
    sorted: "古い月から",
    finish: [
      ...TO_VEC,
      {
        code: "total_by_month(rows)",
        text: "名前の順が、古い月からの順になる",
      },
    ],
  },
  shop: {
    label: "店ごと",
    keyOf: (row: Row) => row.shop,
    sorted: "金額の大きい順",
    finish: [
      ...TO_VEC,
      { code: "totals.sort_by_key(…)", text: "金額の大きい順に並べ替える" },
    ],
  },
} as const;

type Mode = keyof typeof MODES;

/** 読む明細。いまの行と、箱の名前になる列を目立たせる */
function Rows({ index, mode }: { index: number; mode: Mode }) {
  let at = 0;
  return (
    <div className="space-y-3">
      {STATEMENTS.map(({ file, rows }) => (
        <div key={file}>
          <p className="mb-1 font-mono text-xs text-muted-foreground">{file}</p>
          <ol aria-label={file} className="space-y-1">
            {rows.map((row) => {
              const i = at++;
              const current = i === index;
              const mark = (on: boolean) =>
                current && on ? "rounded bg-primary/10 px-1" : "px-1";
              return (
                <li
                  key={i}
                  aria-current={current ? "step" : undefined}
                  className={`flex min-h-9 items-center gap-1 rounded-lg border px-2 text-sm ${
                    current
                      ? "border-primary bg-card font-bold text-foreground"
                      : i < index
                        ? "border-border bg-card text-foreground"
                        : "border-dashed border-border text-muted-foreground"
                  }`}
                >
                  <ChevronRight
                    size={16}
                    aria-hidden="true"
                    className={`shrink-0 text-primary ${current ? "" : "invisible"}`}
                  />
                  <span
                    className={`shrink-0 tabular-nums ${mark(mode === "month")}`}
                  >
                    {row.month}
                  </span>
                  <span className={`min-w-0 ${mark(mode === "shop")}`}>
                    {row.shop}
                  </span>
                  <span className="ml-auto shrink-0 tabular-nums">
                    {row.yen}円
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** total_byが1行ずつ読んで、名前の付いた箱に足していく様子を見る */
export default function TotalsTracer() {
  const [mode, setMode] = useState<Mode>("month");
  const [index, setIndex] = useState(0);
  const { keyOf, sorted, finish } = MODES[mode];
  const states = traceTotals(ROWS, keyOf);
  // 最後の1つは、足し終えた箱をVecに並べるところ
  const state = states.at(index);
  const added = states[Math.min(index, states.length - 1)].boxes;
  const boxes = !state && mode === "shop" ? sortByYen(added) : added;
  const actions = state
    ? [
        { code: "key(row)", text: `箱の名前は「${state.key}」` },
        {
          code: ".entry(…).or_insert(0)",
          text:
            state.before === null
              ? "箱がまだ無いので、0円の箱を作る"
              : "もうある箱を使う",
        },
        {
          code: "+= row.yen",
          text: `${state.before ?? 0}円に${ROWS[index].yen}円を足して、${state.after}円`,
        },
      ]
    : finish;

  return (
    <LabFrame
      title="1行ずつ読んで、箱に足す"
      hint="「次の行へ」を押すと、いまの行がどの箱に足されるかが分かります。月ごとと店ごとは、途中でも切り替えられます。"
    >
      <div role="group" aria-label="分け方" className="flex flex-wrap gap-2">
        {(Object.keys(MODES) as Mode[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === mode}
            onClick={() => setMode(id)}
            className={`${SECONDARY_BUTTON} aria-pressed:border-primary aria-pressed:font-bold`}
          >
            {MODES[id].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Rows index={index} mode={mode} />
        <div>
          <p className="mb-1 text-xs text-muted-foreground">
            {state
              ? "箱（BTreeMap）。名前の順に並ぶ"
              : `結果（Vec<Total>）。${sorted}`}
          </p>
          <ul className="min-h-46 space-y-2">
            {boxes.map((box) => {
              const current = box.name === state?.key;
              const Icon = state?.before === null ? PackagePlus : Plus;
              return (
                <li
                  key={box.name}
                  className={`flex min-h-14 flex-col justify-center rounded-lg border bg-card px-3 text-sm text-foreground ${
                    current ? "border-primary font-bold" : "border-border"
                  }`}
                >
                  <span className="flex justify-between gap-3">
                    <span className="min-w-0 break-words">{box.name}</span>
                    <span className="shrink-0 tabular-nums">{box.yen}円</span>
                  </span>
                  {current && (
                    <span className="mt-1 flex items-center gap-1 text-xs font-normal text-muted-foreground">
                      <Icon
                        size={14}
                        aria-hidden="true"
                        className="shrink-0 text-primary"
                      />
                      {state?.before === null ? "新しい箱" : "足した"}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div role="status">
        <ol className="grid grid-cols-1 gap-2 lg:grid-cols-3">
          {actions.map(({ code, text }) => (
            <li
              key={code}
              className="rounded-lg border border-border bg-card px-3 py-2"
            >
              <code className="break-words text-xs text-muted-foreground">
                {code}
              </code>
              <span className="mt-1 block text-sm text-foreground">{text}</span>
            </li>
          ))}
        </ol>
      </div>
      <StepControls
        index={index}
        count={ROWS.length + 1}
        onChange={setIndex}
        nextLabel="次の行へ"
      />
    </LabFrame>
  );
}
