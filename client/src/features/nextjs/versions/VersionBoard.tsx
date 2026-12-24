import { AlertTriangle, CheckCircle2, PencilLine, RotateCcw, Shuffle, Undo2, XCircle, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import { CHOICE_ROW, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import Missions from "../ui/Missions";
import { TEXT_BUTTON } from "../ui/styles";
import { useAchieved } from "../ui/useAchieved";
import { behaviorOf, CHANGES, countOk, formOf, metMissions, MISSIONS, toggle, VERSIONS, type Fixed, type Outcome, type Version } from "./changes";

/** 色だけに頼らず、アイコンと言葉でも見分ける */
const LOOKS: Record<Outcome, { label: string; Icon: LucideIcon; tone: string }> = {
  ok: { label: "動く", Icon: CheckCircle2, tone: "text-emerald-700 dark:text-emerald-300" },
  notice: { label: "知らせが出る", Icon: AlertTriangle, tone: "text-amber-800 dark:text-amber-300" },
  changed: { label: "結果が変わる", Icon: Shuffle, tone: "text-amber-800 dark:text-amber-300" },
  broken: { label: "動かない", Icon: XCircle, tone: "text-red-700 dark:text-red-300" },
};

const NONE: Fixed = new Set();

/** 同じプロジェクトを14・15・16で動かしたつもりで、どこに手を入れるかを見る図 */
export default function VersionBoard() {
  const name = useId();
  const [version, setVersion] = useState<Version>(14);
  const [fixed, setFixed] = useState<Fixed>(NONE);
  const achieved = useAchieved(metMissions(fixed, version));
  const count = countOk(fixed, version);

  return (
    <LabFrame
      title="同じコードを、14・15・16で動かしたら"
      hint="バージョンを切り替えると、6か所の動きの印が変わります。「書き直す」を押すと、新しい書き方に替わります。"
    >
      <Missions missions={MISSIONS} achieved={achieved} />
      <div className="sticky top-16 z-10 space-y-2 rounded-xl border border-border bg-card p-3">
        <fieldset>
          <legend className="mb-2 text-xs font-bold text-foreground">動かすNext.jsのバージョン</legend>
          <div className="grid grid-cols-3 gap-2">
            {VERSIONS.map((item) => (
              <label key={item} className={CHOICE_ROW}>
                <input
                  type="radio"
                  name={name}
                  checked={item === version}
                  onChange={() => setVersion(item)}
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                {item}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <p role="status" className="text-sm font-bold text-foreground">
            Next.js {version}で、{CHANGES.length}か所のうち{count}か所がそのまま動く
          </p>
          <button type="button" aria-disabled={fixed.size === 0} onClick={() => setFixed(NONE)} className={TEXT_BUTTON}>
            <RotateCcw size={14} aria-hidden="true" />
            書き直す前に戻す
          </button>
        </div>
      </div>
      <ul className="grid gap-3 lg:grid-cols-2">
        {CHANGES.map((change) => {
          const { outcome, text } = behaviorOf(change, fixed, version);
          const { label, Icon, tone } = LOOKS[outcome];
          const isFixed = fixed.has(change.id);
          return (
            <li key={change.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="min-w-0 text-sm font-bold text-foreground">{change.place}</h4>
                <button
                  type="button"
                  onClick={() => setFixed((current) => toggle(current, change.id))}
                  aria-label={`${change.place}を${isFixed ? "元に戻す" : "書き直す"}`}
                  className={`${SECONDARY_BUTTON} shrink-0`}
                >
                  {isFixed ? <Undo2 size={16} aria-hidden="true" /> : <PencilLine size={16} aria-hidden="true" />}
                  {isFixed ? "元に戻す" : "書き直す"}
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-words rounded-md bg-muted p-2 font-mono text-xs leading-relaxed text-foreground">
                {formOf(change, fixed).code}
              </pre>
              <p className="min-h-[4.5rem] text-sm leading-relaxed text-foreground">
                <span className={`mr-2 inline-flex items-center gap-1 align-bottom font-bold ${tone}`}>
                  <Icon size={16} aria-hidden="true" className="shrink-0" />
                  {label}
                </span>
                {text}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Next.jsを動かした結果ではなく、公式の移行の手引きと、14.2・15.5・16.0の配布物で確かめた内容を並べた表です。
      </p>
    </LabFrame>
  );
}
