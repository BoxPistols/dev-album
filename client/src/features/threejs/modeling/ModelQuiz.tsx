import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { NeutralToneMapping } from "three";
import { Toggle } from "../Demo";
import R3fDemo from "../R3fDemo";
import CheckResult from "./CheckResult";
import type { CheckRow } from "./models";

/** 「どこが悪いか」の選択肢。modelは、その壊れ方をした模型 */
export interface Fault<Model extends string> {
  model: Model;
  label: string;
}

/** 見分ける順に並べる模型。explainは、答え合わせのときに出す */
export interface Puzzle<Model extends string> {
  model: Model;
  explain: string;
}

interface ModelQuizProps<Model extends string> {
  /** 模型の呼び名（灯台・クレーン） */
  noun: string;
  puzzles: readonly Puzzle<Model>[];
  faults: readonly Fault<Model>[];
  checksOf: (model: Model) => readonly CheckRow[];
  view: Pick<ComponentProps<typeof R3fDemo>, "height" | "camera" | "target" | "distance">;
  /** 模型を調べる道具。模型を替えても残る */
  tools: ReactNode;
  children: (model: Model) => ReactNode;
}

const letter = (index: number) => String.fromCharCode(65 + index);

/** 壊れた模型を見分ける演習。答え合わせは、検査の記録で行う */
export default function ModelQuiz<Model extends string>({ noun, puzzles, faults, checksOf, view, tools, children }: ModelQuizProps<Model>) {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<Record<number, Model>>({});
  const [checked, setChecked] = useState<readonly number[]>([]);
  const group = useId();

  const { model, explain } = puzzles[index]!;
  const pick = picks[index];
  const done = checked.includes(index);
  const right = pick === model;
  const score = checked.filter((at) => picks[at] === puzzles[at]!.model).length;

  // disabledにすると、押した直後にキーボードの位置が失われる。そこで、いつでも選べるボタンにしておく
  const advance = () => {
    if (done) setIndex((index + 1) % puzzles.length);
    else if (pick !== undefined) setChecked([...checked, index]);
  };

  return (
    <section aria-label="壊れた模型を見分ける演習" className="mb-8">
      <R3fDemo
        title={`${noun}${letter(index)}`}
        {...view}
        still
        gl={{ toneMapping: NeutralToneMapping }}
        controls={
          <>
            <div role="group" aria-label="見る模型" className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">模型:</span>
              {puzzles.map((puzzle, at) => (
                <Toggle key={puzzle.model} label={`${letter(at)}${checked.includes(at) ? "（済み）" : ""}`} value={at === index} onChange={() => setIndex(at)} />
              ))}
            </div>
            {tools}
          </>
        }
      >
        {() => children(model)}
      </R3fDemo>

      <div className="-mt-4 rounded-lg border border-border bg-card p-4">
        <fieldset disabled={done}>
          <legend className="mb-2 text-sm font-semibold text-foreground">{noun}{letter(index)}の、どこが悪い？</legend>
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {faults.map((fault) => (
              <label key={fault.model} className="flex min-w-0 items-center gap-2 py-1 text-sm text-foreground">
                <input
                  type="radio" name={`${group}-${index}`} className="shrink-0 accent-primary"
                  checked={pick === fault.model} onChange={() => setPicks({ ...picks, [index]: fault.model })}
                />
                <span className="min-w-0">{fault.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button" aria-disabled={pick === undefined} onClick={advance}
            className="rounded-md border border-primary bg-primary/10 px-3 py-1.5 text-sm font-semibold text-foreground transition-colors duration-150 aria-disabled:cursor-not-allowed aria-disabled:border-border aria-disabled:bg-muted aria-disabled:text-muted-foreground"
          >
            {done ? `次の${noun}を見る` : "検査して答え合わせ"}
          </button>
          <p className="text-sm text-muted-foreground">{puzzles.length}つのうち{checked.length}つを検査、{score}つ正解</p>
        </div>
        <div role="status">
          {done && (
            <p className="mt-4 flex gap-2 text-sm leading-relaxed text-foreground">
              {right
                ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-700 dark:text-green-400" aria-hidden="true" />
                : <XCircle size={18} className="mt-0.5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />}
              <span className="min-w-0"><span className="font-semibold">{right ? "正解" : `不正解。答えは「${faults.find((fault) => fault.model === model)?.label}」`}</span>：{explain}</span>
            </p>
          )}
        </div>
        {done && <div className="mt-3"><CheckResult rows={checksOf(model)} /></div>}
      </div>
    </section>
  );
}
