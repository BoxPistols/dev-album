import { useId, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { NeutralToneMapping } from "three";
import { Toggle } from "../Demo";
import R3fDemo from "../R3fDemo";
import CheckResult from "./CheckResult";
import LighthouseScene from "./LighthouseScene";
import { FAULTS, PUZZLES, checksOf, faultOf, type Fault } from "./models";

const letter = (index: number) => String.fromCharCode(65 + index);
const labelOf = (failed: string) => FAULTS.find((fault) => fault.failed === failed)?.label;

/** 6つの灯台から壊れた物を見分ける演習。答え合わせは、検査の記録で行う */
export default function BrokenModels() {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<Record<number, Fault>>({});
  const [checked, setChecked] = useState<readonly number[]>([]);
  const [doubleSided, setDoubleSided] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [box, setBox] = useState(false);
  const group = useId();

  const { model, explain } = PUZZLES[index]!;
  const pick = picks[index];
  const done = checked.includes(index);
  const right = pick === faultOf(model);
  const score = checked.filter((at) => picks[at] === faultOf(PUZZLES[at]!.model)).length;

  // disabledにすると、押した直後にキーボードの位置が失われる。そこで、いつでも選べるボタンにしておく
  const advance = () => {
    if (done) setIndex((index + 1) % PUZZLES.length);
    else if (pick !== undefined) setChecked([...checked, index]);
  };

  return (
    <section aria-label="壊れた模型を見分ける演習" className="mb-8">
      <R3fDemo
        title={`灯台${letter(index)}`}
        height={480}
        camera={{ position: [10, 8, 22], fov: 36 }}
        target={[0, 5.2, 0]}
        distance={[8, 40]}
        gl={{ toneMapping: NeutralToneMapping }}
        controls={
          <>
            <div role="group" aria-label="見る模型" className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">模型:</span>
              {PUZZLES.map((puzzle, at) => (
                <Toggle key={puzzle.model} label={`${letter(at)}${checked.includes(at) ? "（済み）" : ""}`} value={at === index} onChange={() => setIndex(at)} />
              ))}
            </div>
            <div role="group" aria-label="調べる道具" className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">道具:</span>
              <Toggle label="裏側も描く" value={doubleSided} onChange={setDoubleSided} />
              <Toggle label="面の網" value={wireframe} onChange={setWireframe} />
              <Toggle label="塔に1mの箱を足す" value={box} onChange={setBox} />
            </div>
          </>
        }
      >
        {() => <LighthouseScene model={model} doubleSided={doubleSided} wireframe={wireframe} box={box} />}
      </R3fDemo>

      <div className="-mt-4 rounded-lg border border-border bg-card p-4">
        <fieldset disabled={done}>
          <legend className="mb-2 text-sm font-semibold text-foreground">灯台{letter(index)}の、どこが悪い？</legend>
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {FAULTS.map(({ failed, label }) => (
              <label key={label} className="flex min-w-0 items-center gap-2 py-1 text-sm text-foreground">
                <input
                  type="radio" name={`${group}-${index}`} className="shrink-0 accent-primary"
                  checked={pick === failed} onChange={() => setPicks({ ...picks, [index]: failed })}
                />
                <span className="min-w-0">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button" aria-disabled={pick === undefined} onClick={advance}
            className="rounded-md border border-primary bg-primary/10 px-3 py-1.5 text-sm font-semibold text-foreground transition-colors duration-150 aria-disabled:cursor-not-allowed aria-disabled:border-border aria-disabled:bg-muted aria-disabled:text-muted-foreground"
          >
            {done ? "次の灯台を見る" : "検査して答え合わせ"}
          </button>
          <p className="text-sm text-muted-foreground">{PUZZLES.length}つのうち{checked.length}つを検査、{score}つ正解</p>
        </div>
        <div role="status">
          {done && (
            <p className="mt-4 flex gap-2 text-sm leading-relaxed text-foreground">
              {right
                ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-700 dark:text-green-400" aria-hidden="true" />
                : <XCircle size={18} className="mt-0.5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />}
              <span className="min-w-0"><span className="font-semibold">{right ? "正解" : `不正解。答えは「${labelOf(faultOf(model))}」`}</span>：{explain}</span>
            </p>
          )}
        </div>
        {done && <div className="mt-3"><CheckResult rows={checksOf(model)} /></div>}
      </div>
    </section>
  );
}
