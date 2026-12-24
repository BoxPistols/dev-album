import { FastForward, Hammer } from "lucide-react";
import { useId, useState } from "react";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import type { ApiControl, MockApi, NextSample } from "../core/types";
import type { Lab } from "./useLab";

const DELAYS = [0, 300, 1000, 3000];

function ApiRow({ api, onChange }: { api: MockApi; onChange: (control: ApiControl) => void }) {
  const id = useId();
  const [control, setControl] = useState<ApiControl>({ delay: api.delay, fail: false });
  const change = (patch: Partial<ApiControl>) => {
    const next = { ...control, ...patch };
    setControl(next);
    onChange(next);
  };
  const delays = [...new Set([...DELAYS, api.delay])].sort((a, b) => a - b);
  return (
    <div role="group" aria-label={api.label} className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <p className="min-w-0 text-xs text-foreground">
        <strong>{api.label}</strong>
        <span className="block break-all font-mono text-muted-foreground">{api.url}</span>
      </p>
      <label htmlFor={id} className="ml-auto flex min-h-11 items-center gap-2 text-xs text-foreground">
        返事まで
        <select
          id={id}
          value={control.delay}
          onChange={(event) => change({ delay: Number(event.target.value) })}
          className="min-h-9 rounded-md border border-border bg-background px-2 text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-xs"
        >
          {delays.map((delay) => (
            <option key={delay} value={delay}>
              {delay === 0 ? "すぐ" : `${delay / 1000}秒`}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-h-11 items-center gap-2 text-xs text-foreground">
        <input
          type="checkbox"
          checked={control.fail}
          onChange={(event) => change({ fail: event.target.checked })}
          className="h-4 w-4 accent-primary"
        />
        失敗（500）を返す
      </label>
    </div>
  );
}

const clockLabel = (seconds: number) => (seconds >= 3600 ? `${seconds / 3600}時間` : seconds >= 60 ? `${seconds / 60}分` : `${seconds}秒`);

export const hasControls = ({ apis = [], clock = [], mode }: NextSample): boolean =>
  apis.length > 0 || clock.length > 0 || mode === "production";

/** 外のAPIの様子を変える・時間を進める・ビルドする */
export default function Controls({ sample, lab: { state, act }, needsBuild }: { sample: NextSample; lab: Lab; needsBuild: boolean }) {
  const { apis = [], clock = [], mode } = sample;
  return (
    <section aria-label="サーバーの外の条件" className="space-y-2 rounded-xl border border-border bg-card p-3">
      {mode === "production" && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <button type="button" onClick={() => act((session) => session.build())} className={SECONDARY_BUTTON}>
            <Hammer size={16} aria-hidden="true" />
            ビルドする
          </button>
          <p role="status" className="min-w-0 flex-1 text-xs leading-relaxed text-foreground">
            {needsBuild
              ? "コードが変わりました。ビルドすると、画面に反映されます"
              : "next buildとnext startのまね。書き換えは、ビルドしたときに反映されます"}
          </p>
        </div>
      )}
      {apis.map((api) => (
        <ApiRow key={api.url} api={api} onChange={(control) => act((session) => session.setControl(api.url, control))} />
      ))}
      {clock.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {clock.map((seconds) => (
            <button key={seconds} type="button" onClick={() => act((session) => session.advance(seconds))} className={SECONDARY_BUTTON}>
              <FastForward size={16} aria-hidden="true" />
              {clockLabel(seconds)}進める
            </button>
          ))}
          <p role="status" className="text-xs text-muted-foreground">
            サーバーの時計: +{clockLabel(state.clock)}
          </p>
        </div>
      )}
    </section>
  );
}
