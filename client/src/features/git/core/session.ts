// 端末の1回分の記録。打った行・編集・ミッションの達成を、純関数で進める。
import { applyStep, replay } from "../engine/replay";
import { run, HOME } from "../engine/shell";
import type { Note, Result, Stamp, World } from "../engine/types";
import type { EditAction, Scenario } from "./scenario";
import { changedPanels, viewOf, type Panel } from "./view";

export interface Entry {
  id: number;
  kind: "command" | "edit";
  /** 打った行か、編集の内容 */
  text: string;
  /** 打ったときにいたフォルダ */
  place: string;
  output: string;
}

export interface Session {
  world: World;
  entries: readonly Entry[];
  /** 直前の操作で起きたことか、直し方 */
  note: Note | null;
  /** 上下キーでたどる、打った行。古い順 */
  typed: readonly string[];
  /** 達成したミッションのid。達成した順 */
  done: readonly string[];
  /** doneのうち、直前の操作で達成した数 */
  achieved: number;
  /** 直前の操作で中身が変わった図 */
  changed: readonly Panel[];
  nextId: number;
}

export function startSession(scenario: Scenario): Session {
  return {
    world: replay(scenario.setup).world,
    entries: [],
    note: null,
    typed: [],
    done: [],
    achieved: 0,
    changed: [],
    nextId: 1,
  };
}

/** 最初の状態からやり直す。達成したミッションの印は残す */
export const restart = (session: Session, scenario: Scenario): Session => ({
  ...startSession(scenario),
  done: session.done,
  note: { kind: "done", text: "最初の状態に戻しました。" },
  nextId: session.nextId,
});

/** 「~/my-first-project」の形の、いまいるフォルダ */
export const placeOf = (world: World) =>
  world.cwd.startsWith(HOME) ? `~${world.cwd.slice(HOME.length)}` : world.cwd;

interface Step {
  kind: Entry["kind"];
  text: string;
  result: Result;
  line: string | null;
}

function advance(
  session: Session,
  scenario: Scenario,
  { kind, text, result, line }: Step,
): Session {
  const { world: before } = session;
  const check = { before, after: result.world, line, result };
  const achieved = scenario.missions.filter(
    ({ id, done }) => !session.done.includes(id) && done(check),
  );
  return {
    world: result.world,
    entries: [
      ...session.entries,
      {
        id: session.nextId,
        kind,
        text,
        place: placeOf(before),
        output: result.output,
      },
    ],
    note: result.note ?? { kind: "done", text: `${text}。` },
    typed:
      line !== null && line !== session.typed.at(-1)
        ? [...session.typed, line]
        : session.typed,
    done: [...session.done, ...achieved.map(({ id }) => id)],
    achieved: achieved.length,
    changed: changedPanels(viewOf(before), viewOf(result.world)),
    nextId: session.nextId + 1,
  };
}

/** 1行を実行する */
export function submit(
  session: Session,
  scenario: Scenario,
  line: string,
  now: Stamp,
): Session {
  const text = line.trim();
  if (text === "") return session;
  if (text === "clear") {
    const typed =
      session.typed.at(-1) === text ? session.typed : [...session.typed, text];
    return {
      ...session,
      entries: [],
      note: {
        kind: "done",
        text: "画面を消しました。ファイルや履歴は、そのままです。",
      },
      typed,
      achieved: 0,
      changed: [],
    };
  }
  return advance(session, scenario, {
    kind: "command",
    text,
    result: run(session.world, line, now),
    line: text,
  });
}

/** 貼り付けた何行かを、上から順に実行する */
export function submitAll(
  session: Session,
  scenario: Scenario,
  lines: readonly string[],
  now: Stamp,
): Session {
  const next = lines.reduce(
    (state, line) => submit(state, scenario, line, now),
    session,
  );
  return { ...next, achieved: next.done.length - session.done.length };
}

/** コマンドを使わない編集をする。いまできないときは、理由だけを残す */
export function edit(
  session: Session,
  scenario: Scenario,
  action: EditAction,
  now: Stamp,
): Session {
  const step = action.step(session.world);
  if (!step)
    return {
      ...session,
      note: { kind: "help", text: `${action.blocked ?? "いまは押せません"}。` },
      achieved: 0,
      changed: [],
    };
  return advance(session, scenario, {
    kind: "edit",
    text: action.said,
    result: applyStep(session.world, step, now),
    line: null,
  });
}
