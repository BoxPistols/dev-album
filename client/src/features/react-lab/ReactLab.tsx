import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import InlineCode from "@/features/nextjs/ui/InlineCode";
import Missions from "@/features/nextjs/ui/Missions";
import { useAchieved } from "@/features/nextjs/ui/useAchieved";
import { useNearViewport } from "@/hooks/useNearViewport";
import { metMissions } from "./core/status";
import type { ReactLabState, ReactSample } from "./types";

// 変換の道具とReactの準備は大きいので、枠が画面に近づいてから読み込む
const Workbench = lazy(() => import("./ui/Workbench"));

function Preparing() {
  return (
    <p className="flex min-h-[78rem] items-start gap-2 p-3 text-sm text-muted-foreground lg:min-h-[46rem]">
      <Loader2 size={16} aria-hidden="true" className="mt-0.5 shrink-0 motion-safe:animate-spin" />
      動かす準備をしています
    </p>
  );
}

/** Vite＋Reactの小さなプロジェクトを書き換えて、すぐに画面で確かめる枠。見本の書き方はsamples/にある */
export default function ReactLab({ sample }: { sample: ReactSample }) {
  const holder = useRef<HTMLDivElement>(null);
  const near = useNearViewport(holder);
  const [met, setMet] = useState<readonly string[]>([]);
  const achieved = useAchieved(met);
  const judge = useCallback(
    (state: ReactLabState) => {
      const now = metMissions(sample.missions, state);
      setMet((before) => (before.join() === now.join() ? before : now));
    },
    [sample],
  );

  return (
    <div ref={holder}>
      <LabFrame title={sample.title} hint={<InlineCode text={sample.lead} />}>
        <Missions missions={sample.missions} achieved={achieved} />
        {near ? (
          <Suspense fallback={<Preparing />}>
            <Workbench sample={sample} onState={judge} />
          </Suspense>
        ) : (
          <Preparing />
        )}
        {sample.note && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            <InlineCode text={sample.note} />
          </p>
        )}
      </LabFrame>
    </div>
  );
}
