import appSource from "@tutorials/go/step-15-notify/app.go?raw";
import { goItem } from "../core/go-source";

export const WATCH_SOURCE = goItem(appSource, "func (a *App) watch");

const lineOf = (part: string) => {
  const at = WATCH_SOURCE.split("\n").findIndex((l) => l.includes(part));
  if (at < 0) throw new Error(`「${part}」の行が無い`);
  return at + 1;
};

export interface Watching {
  /** いま待っている行（1始まり） */
  line: number;
  text: string;
  /** ターミナルに出た行 */
  output: string[];
  /** 次に確かめる時刻（始めてからの分） */
  minutes: number;
  stopped: boolean;
}

const WAITING = "selectで、時間が来るか、止める合図が来るかを待っている";
const clock = (minutes: number) =>
  `${9 + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

export const START: Watching = {
  line: lineOf("select {"),
  text: `始めてすぐに1回確かめた。${WAITING}`,
  output: [`${clock(0)} 新しい記事0件`],
  minutes: 0,
  stopped: false,
};

/** 30分たったとき。もう一度確かめて、また待つ */
export function tick(state: Watching): Watching {
  if (state.stopped) return state;
  const minutes = state.minutes + 30;
  const fresh = minutes % 60 === 0 ? 1 : 0;
  return {
    ...state,
    line: lineOf("case <-ticker.C"),
    text: "30分たったので、forの先頭に戻って確かめた。また、次の時間を待つ",
    output: [...state.output, `${clock(minutes)} 新しい記事${fresh}件`].slice(
      -5,
    ),
    minutes,
  };
}

/** Ctrl+Cを押したとき。待つのをやめて終わる */
export function interrupt(state: Watching): Watching {
  if (state.stopped) return state;
  return {
    ...state,
    line: lineOf("case <-ctx.Done()"),
    text: "止める合図が届いたので、watchが終わる。サーバーも、返している途中のものを返し終えてから止まる",
    output: [...state.output, "止めました"],
    stopped: true,
  };
}
