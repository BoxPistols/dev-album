import { useState } from "react";
import { NeutralToneMapping } from "three";
import R3fDemo from "../../R3fDemo";
import HarborScene from "./HarborScene";
import PoseSliders from "./PoseSliders";
import { START, grab, inHold, move, nextTarget, release } from "./cargo";
import { hookAt } from "./pose";

const BUTTON = "rounded-md border px-3 py-1.5 text-sm transition-colors duration-150";
const place = (turn: number, reach: number, height: number) => `旋回 ${Math.round(turn)}度・中心から ${reach.toFixed(1)}m・高さ ${height.toFixed(1)}m`;

/** クレーンで荷物をつかみ、船倉に積む操作画面 */
export default function LoadShip({ files }: { files: readonly { name: string; code: string }[] }) {
  const [harbor, setHarbor] = useState(START);
  const { pose, held, cargos, message } = harbor;
  const hook = hookAt(pose), target = nextTarget(harbor), loaded = cargos.filter(inHold).length;

  return (
    <section aria-label="荷物を船に積む操作" className="mb-8">
      <R3fDemo
        title="港のクレーン"
        height={520}
        still
        camera={{ position: [-19, 25, 33], fov: 40 }}
        target={[4.5, 4, 2]}
        distance={[14, 80]}
        gl={{ toneMapping: NeutralToneMapping }}
        files={files}
        controls={
          <>
            <PoseSliders pose={pose} onChange={(change) => setHarbor((now) => move(now, change))} />
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setHarbor(held === null ? grab : release)} className={`${BUTTON} border-primary bg-primary/10 font-semibold text-foreground`}>
                {held === null ? "つかむ" : "放す"}
              </button>
              <button type="button" onClick={() => setHarbor(START)} className={`${BUTTON} border-border text-muted-foreground hover:text-foreground`}>最初から</button>
              <p className="text-sm text-muted-foreground">{cargos.length}つのうち{loaded}つを積んだ</p>
            </div>
            <dl className="grid gap-x-4 gap-y-1 text-sm text-foreground sm:grid-cols-[auto_1fr]">
              <dt className="text-muted-foreground">フック</dt>
              <dd>{place(pose.turn, hook.reach, hook.y)}</dd>
              {target && loaded < cargos.length && (
                <>
                  <dt className="text-muted-foreground">{held === null ? "次の荷物" : "置く場所"}</dt>
                  <dd>{place(target.turn, target.reach, target.height)}</dd>
                </>
              )}
            </dl>
            <p role="status" className="min-h-10 text-sm font-semibold leading-relaxed text-foreground">{message}</p>
          </>
        }
      >
        {() => <HarborScene harbor={harbor} />}
      </R3fDemo>
    </section>
  );
}
