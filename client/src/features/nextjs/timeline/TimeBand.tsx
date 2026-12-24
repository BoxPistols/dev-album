import {
  Hammer,
  Hourglass,
  Eye,
  Monitor,
  MousePointerClick,
  Pause,
  Play,
  Send,
  Server,
  SkipBack,
  SkipForward,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { CHOICE_ROW, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import Missions from "../ui/Missions";
import { formatTime, milestonesOf, momentAt, newlySeen, spansOf, stageAt, stepTo } from "./core";
import type { BandPart, BandSample, Stage } from "./types";
import { usePlayer } from "./usePlayer";

type Drawn = Exclude<Stage, "idle">;

/** 色だけに頼らず、アイコン・線の種類・言葉でも見分ける */
const LOOKS: Record<Drawn, { label: string; Icon: LucideIcon; style: string }> = {
  build: { label: "前もって作ってある", Icon: Hammer, style: "border border-foreground bg-background text-foreground" },
  server: { label: "サーバーで作る", Icon: Server, style: "bg-foreground text-background" },
  send: { label: "届く途中", Icon: Send, style: "border border-dotted border-foreground bg-card text-foreground" },
  browser: { label: "ブラウザで作る", Icon: Monitor, style: "border-2 border-double border-foreground bg-card text-foreground" },
  fallback: { label: "読み込み中の表示", Icon: Hourglass, style: "border border-dashed border-primary bg-card text-foreground" },
  shown: { label: "見える", Icon: Eye, style: "border border-primary bg-primary/10 text-primary" },
  ready: { label: "押せる", Icon: MousePointerClick, style: "bg-primary text-primary-foreground" },
};

const ORDER = Object.keys(LOOKS) as Drawn[];

function Band({ part, length }: { part: BandPart; length: number }) {
  return (
    <div className="relative h-7 rounded bg-muted">
      {spansOf(part, length).map(({ stage, from, to }) => {
        const { Icon, style } = LOOKS[stage as Drawn];
        return (
          <span
            key={from}
            className={`absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-sm ${style}`}
            style={{ left: `${(from / length) * 100}%`, width: `${((to - from) / length) * 100}%` }}
          >
            {to - from >= length * 0.05 && <Icon size={14} aria-hidden="true" className="shrink-0" />}
          </span>
        );
      })}
    </div>
  );
}

/** その時刻の画面。部分ごとに、見えているか・反応するかを言葉でも出す */
function Screen({ parts, time }: { parts: readonly BandPart[]; time: number }) {
  return (
    <ul className="space-y-2 rounded-lg border border-border bg-background p-3">
      {parts.map((part) => {
        const stage = stageAt(part, time);
        const seen = stage === "shown" || stage === "ready" || stage === "fallback";
        const look = seen ? LOOKS[stage] : null;
        return (
          <li
            key={part.label}
            className={`flex min-h-11 flex-wrap items-center gap-x-2 rounded-md px-3 text-sm ${
              look ? look.style : "border border-dashed border-border text-muted-foreground"
            }`}
          >
            <span className="font-bold">{part.label}</span>
            <span className="ml-auto inline-flex items-center gap-1 text-xs">
              {look && <look.Icon size={12} aria-hidden="true" />}
              {look ? look.label : "まだ何も出ていない"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** いつサーバーで作られ、いつブラウザに届き、いつ操作できるようになるかを、時間に沿って見せる図 */
export default function TimeBand({ sample }: { sample: BandSample }) {
  const { title, lead, length, plans, missions, note } = sample;
  const [planId, setPlanId] = useState(plans[0].id);
  const plan = plans.find(({ id }) => id === planId) ?? plans[0];
  const name = useId();
  const next = useCallback((time: number) => stepTo(plan, time, 1), [plan]);
  const { time, isPlaying, toggle, jump } = usePlayer(length, next);
  const used = new Set(plans.flatMap(({ parts }) => parts.flatMap(({ stages }) => stages.map(([, stage]) => stage))));
  const { seen, complete } = milestonesOf(plan);
  const isLast = next(time) === time;

  const [achieved, setAchieved] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    if (!missions) return;
    setAchieved((current) => {
      const added = newlySeen(missions, current, { plan: plan.id, time });
      return added.length > 0 ? new Set([...current, ...added]) : current;
    });
  }, [missions, plan.id, time]);

  return (
    <LabFrame title={title} hint={lead}>
      {missions && <Missions missions={missions} achieved={achieved} />}
      {plans.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-xs font-bold text-foreground">作り方</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {plans.map(({ id, label }) => (
              <label key={id} className={CHOICE_ROW}>
                <input
                  type="radio"
                  name={name}
                  checked={id === planId}
                  onChange={() => setPlanId(id)}
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid gap-3 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-3">
          <div className="flex justify-between font-mono text-xs text-muted-foreground">
            <span>URLを開く</span>
            <span>{formatTime(length)}</span>
          </div>
          <div className="relative space-y-2">
            {plan.parts.map((part) => (
              <div key={part.label}>
                <p className="mb-0.5 text-xs text-foreground">{part.label}</p>
                <Band part={part} length={length} />
              </div>
            ))}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-y-1 w-0.5 rounded bg-foreground outline outline-1 outline-background"
              style={{ left: `clamp(0px, ${(time / length) * 100}%, calc(100% - 2px))` }}
            />
          </div>
          <ul className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
            {ORDER.filter((stage) => used.has(stage)).map((stage) => {
              const { label, Icon, style } = LOOKS[stage];
              return (
                <li key={stage} className="inline-flex items-center gap-1.5 text-xs text-foreground">
                  <span className={`inline-flex h-5 w-6 items-center justify-center rounded-sm ${style}`}>
                    <Icon size={12} aria-hidden="true" />
                  </span>
                  {label}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-3">
          <p className="text-xs font-bold text-foreground">このときの画面（{formatTime(time)}）</p>
          <Screen parts={plan.parts} time={time} />
          <p className="text-xs leading-relaxed text-foreground">
            何かが見える: <strong className="font-mono">{formatTime(seen)}</strong> ／ すべてそろう:{" "}
            <strong className="font-mono">{formatTime(complete)}</strong>
          </p>
        </div>
      </div>
      <p role="status" className="min-h-12 text-sm leading-relaxed text-foreground">
        {momentAt(plan, time).text}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={toggle} className={PRIMARY_BUTTON}>
          {isPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {isPlaying ? "止める" : "再生する"}
        </button>
        <button type="button" aria-disabled={time === 0} onClick={() => jump(stepTo(plan, time, -1))} className={SECONDARY_BUTTON}>
          <SkipBack size={16} aria-hidden="true" />
          前の変化
        </button>
        <button type="button" aria-disabled={isLast} onClick={() => jump(next(time))} className={SECONDARY_BUTTON}>
          次の変化
          <SkipForward size={16} aria-hidden="true" />
        </button>
      </div>
      {note && <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>}
    </LabFrame>
  );
}
