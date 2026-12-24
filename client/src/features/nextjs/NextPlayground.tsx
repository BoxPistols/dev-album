import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import { useNearViewport } from "@/hooks/useNearViewport";
import { newlyDone } from "./core/missions";
import type { LabState, NextSample } from "./core/types";
import InlineCode from "./ui/InlineCode";
import Missions from "./ui/Missions";

// 変換の道具とReactの準備は大きいので、枠が画面に近づいてから読み込む
const Workbench = lazy(() => import("./ui/Workbench"));

function Preparing() {
  return (
    <p className="flex min-h-[100rem] items-start gap-2 p-3 text-sm text-muted-foreground lg:min-h-[58rem]">
      <Loader2 size={16} aria-hidden="true" className="mt-0.5 shrink-0 motion-safe:animate-spin" />
      模擬環境を準備しています
    </p>
  );
}

/** Next.jsのファイルを書き換えて、サーバーとブラウザで何が動くかを見る枠。見本の書き方はREADME.mdにある */
export default function NextPlayground({ sample }: { sample: NextSample }) {
  const holder = useRef<HTMLDivElement>(null);
  const near = useNearViewport(holder);
  const [achieved, setAchieved] = useState<ReadonlySet<string>>(new Set());

  const judge = useCallback(
    (state: LabState) =>
      setAchieved((current) => {
        const added = newlyDone(sample.missions, current, state);
        return added.length > 0 ? new Set([...current, ...added]) : current;
      }),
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
        <p className="text-xs leading-relaxed text-muted-foreground">
          {sample.note && <InlineCode text={sample.note} />}
          {sample.note && " "}
          サーバーの役も、このブラウザの中の、画面とは別の作業場で動かしています。外への通信は起こさず、APIの返事も用意した物です。
        </p>
      </LabFrame>
    </div>
  );
}
