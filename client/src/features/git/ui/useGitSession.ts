import { useMemo, useState } from "react";
import type { Stamp } from "../engine/types";
import type { EditAction, Scenario } from "../core/scenario";
import { edit, restart, startSession, submit } from "../core/session";
import { viewOf } from "../core/view";

/** コミットに残す、いまの日時 */
const now = (): Stamp => {
  const date = new Date();
  return {
    seconds: Math.floor(date.getTime() / 1000),
    offset: -date.getTimezoneOffset(),
  };
};

/** 端末の1回分の状態 */
export function useGitSession(scenario: Scenario) {
  const [session, setSession] = useState(() => startSession(scenario));
  const view = useMemo(() => viewOf(session.world), [session.world]);
  return {
    session,
    view,
    /** 何行かをまとめて貼り付けたときは、上から順に実行する */
    run: (lines: readonly string[]) => {
      const at = now();
      setSession((old) =>
        lines.reduce((state, line) => submit(state, scenario, line, at), old),
      );
    },
    press: (action: EditAction) => {
      const at = now();
      setSession((old) => edit(old, scenario, action, at));
    },
    reset: () => setSession((old) => restart(old, scenario)),
  };
}
