import { Pencil, UserRound } from "lucide-react";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import { SCENARIOS, type ScenarioId } from "../scenarios";
import type { Scenario } from "../core/scenario";
import Missions from "./Missions";
import StatePane from "./StatePane";
import TerminalPane from "./TerminalPane";
import { useGitSession } from "./useGitSession";

/** ファイルを指すパス。いまいるフォルダの中なら、短く書く */
const pathFrom = (cwd: string, path: string) =>
  path.startsWith(`${cwd}/`) ? path.slice(cwd.length + 1) : path;

/** 打つと本物と同じ形の出力が返り、横の図がすぐ変わる端末 */
export default function GitTerminal({
  id,
  isSmall = false,
}: {
  id: ScenarioId;
  /** 入口のページで、枠の高さを抑える */
  isSmall?: boolean;
}) {
  const scenario: Scenario = SCENARIOS[id];
  const { session, view, run, press, reset } = useGitSession(scenario);
  return (
    <LabFrame title={scenario.title} hint={scenario.hint}>
      <Missions missions={scenario.missions} done={session.done} />
      <div role="group" aria-label="コマンドを使わない操作">
        <p className="text-xs text-muted-foreground">
          ファイルの編集（コマンドを使わず、押すだけでできます）
        </p>
        <div className="mt-1 flex flex-wrap gap-2">
          {scenario.actions.map((action) => {
            const Icon = action.where === "github" ? UserRound : Pencil;
            return (
              <button
                key={action.id}
                type="button"
                aria-disabled={action.step(session.world) === null}
                onClick={() => press(action)}
                className={`${SECONDARY_BUTTON} text-left`}
              >
                <Icon size={14} aria-hidden="true" className="shrink-0" />
                {action.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="@container">
        <div className="grid gap-4 @2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <TerminalPane
            isSmall={isSmall}
            world={session.world}
            entries={session.entries}
            typed={session.typed}
            note={session.note}
            progress={
              session.achieved > 0
                ? `ミッションを達成（${session.done.length} / ${scenario.missions.length}）`
                : null
            }
            finish={
              scenario.missions.every(({ id }) => session.done.includes(id))
                ? scenario.finish
                : null
            }
            commands={scenario.commands}
            onRun={run}
            onReset={reset}
          />
          <StatePane
            isSmall={isSmall}
            view={view}
            changed={session.changed}
            onOpen={(path) =>
              run([
                `cat ${pathFrom(session.world.cwd, `${view.root}/${path}`)}`,
              ])
            }
          />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        出力はgit
        2.43に合わせています。本物との違いは、通信の途中経過、メッセージを書くエディタ、1画面ずつ送る表示を省いていることと、使えるコマンドを絞っていることです。
      </p>
    </LabFrame>
  );
}
