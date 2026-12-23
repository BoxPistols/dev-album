import { useId, useState } from "react";
import { ChevronRight, Quote } from "lucide-react";
import Examples from "../ui/Examples";
import LabFrame from "../ui/LabFrame";
import StepControls from "../ui/StepControls";
import { traceSplit, type Arm } from "./trace";

const EXAMPLES = [
  {
    label: "店名にカンマがある行",
    value: '2026/09/21,"本, 雑誌のあおぞら",1980',
  },
  { label: "カンマが無い行", value: "2026/09/03,動画見放題,1290" },
];

const ARMS: { arm: Arm; code: string; text: string }[] = [
  {
    arm: "quote",
    code: `'"' => quoted = !quoted,`,
    text: "囲みの中と外を切り替える",
  },
  {
    arm: "comma",
    code: "',' if !quoted => cells.push(…),",
    text: "囲みの外のカンマ。ここまでを1列にする",
  },
  { arm: "other", code: "_ => cell.push(c),", text: "cellの後ろに足す" },
  {
    arm: "end",
    code: "cells.push(cell);",
    text: "行の終わり。残りを最後の列にする",
  },
];

function Variable({ name, value }: { name: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <dt className="font-mono text-xs text-muted-foreground">{name}</dt>
      <dd className="mt-1 min-h-5 break-all font-mono text-sm text-foreground">
        {value}
      </dd>
    </div>
  );
}

/** split_lineが1文字ずつ読んで、列に分けていく様子を見る */
export default function SplitTracer() {
  const [line, setLine] = useState(EXAMPLES[0].value);
  const [index, setIndex] = useState(0);
  const inputId = useId();
  const states = traceSplit(line);
  const state = states[index];
  const chars = [...line];

  const change = (value: string) => {
    setLine(value);
    setIndex(0);
  };

  return (
    <LabFrame
      title="1文字ずつ読んで、列に分ける"
      hint="つまみを動かすか「次の文字へ」を押すと、matchのどの行に当てはまり、変数がどう変わるかが分かります。1行の中身は書き換えられます。"
    >
      <Examples items={EXAMPLES} value={line} onPick={change} />
      <div>
        <label
          htmlFor={inputId}
          className="mb-1 block text-xs text-muted-foreground"
        >
          明細の1行
        </label>
        <input
          id={inputId}
          value={line}
          onChange={(event) => change(event.target.value)}
          spellCheck={false}
          autoComplete="off"
          className="min-h-11 w-full rounded-lg border border-border bg-card px-3 font-mono text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
      </div>

      <ol aria-label="1行の文字" className="flex flex-wrap gap-1">
        {chars.map((c, i) => (
          <li
            key={i}
            aria-current={i === index ? "step" : undefined}
            className={`flex h-8 min-w-7 items-center justify-center rounded border px-1 font-mono text-sm ${
              i === index
                ? "border-2 border-primary bg-card font-bold text-foreground"
                : i < index
                  ? "border-border bg-card text-foreground"
                  : "border-dashed border-border text-muted-foreground"
            }`}
          >
            {c === " " ? "␣" : c}
          </li>
        ))}
      </ol>
      <input
        type="range"
        min={0}
        max={states.length - 1}
        value={index}
        onChange={(event) => setIndex(Number(event.target.value))}
        aria-label="何文字目を読んでいるか"
        className="w-full accent-primary"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ul className="space-y-2">
          {ARMS.map(({ arm, code, text }) => {
            const active = arm === state.arm;
            return (
              <li
                key={arm}
                aria-current={active ? "step" : undefined}
                className={`flex gap-1.5 rounded-lg border bg-card p-3 text-sm ${
                  active
                    ? "border-primary font-bold text-foreground"
                    : "border-border text-muted-foreground"
                }`}
              >
                <ChevronRight
                  size={16}
                  aria-hidden="true"
                  className={`mt-0.5 shrink-0 text-primary ${active ? "" : "invisible"}`}
                />
                <span className="min-w-0">
                  <code className="break-words text-xs">{code}</code>
                  <span className="mt-1 block text-xs font-normal">{text}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <div className="space-y-2" role="status">
          <p className="flex items-center gap-1.5 text-sm text-foreground">
            <Quote size={16} aria-hidden="true" className="text-primary" />
            いまは囲みの{state.quoted ? "中" : "外"}
          </p>
          <dl className="space-y-2">
            <Variable name="quoted" value={String(state.quoted)} />
            <Variable name="cell" value={JSON.stringify(state.cell)} />
            <Variable name="cells" value={JSON.stringify(state.cells)} />
          </dl>
        </div>
      </div>
      <StepControls
        index={index}
        count={states.length}
        onChange={setIndex}
        nextLabel="次の文字へ"
      />
    </LabFrame>
  );
}
