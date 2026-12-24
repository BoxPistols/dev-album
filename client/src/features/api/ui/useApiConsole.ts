import { useState } from "react";
import { buildRequest, type RequestDraft } from "../engine/http";
import {
  achievedMissions,
  exchangesOf,
  happen,
  isExchange,
  resetData,
  send,
  startSession,
  type Session,
} from "../engine/session";
import type {
  BaseState,
  Example,
  Exchange,
  Lab,
  RequestTool,
  ServerEvent,
} from "../engine/types";
import { achievedText } from "./AchievedNote";
import { useAchievements } from "./useAchievements";

/** 送信画面1つぶんの状態。処理はengineの純関数に任せ、ここでは画面の入力と選択だけを持つ */
export function useApiConsole<S extends BaseState>(lab: Lab<S>) {
  const [session, setSession] = useState<Session<S>>(() => startSession(lab));
  const [exampleId, setExampleId] = useState(lab.examples[0].id);
  const [draft, setDraft] = useState<RequestDraft>(lab.examples[0].draft);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [lose, setLose] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const { achieved, add, clear } = useAchievements(lab.id);

  const commit = (next: Session<S>) => {
    setSession(next);
    setSelectedId(null);
    const fresh = add(achievedMissions(lab, next.entries));
    setMessage(achievedText(lab.missions, fresh));
  };

  const latest = session.entries.at(-1);
  const viewed =
    session.entries.find((entry) => entry.id === selectedId) ?? latest;
  const until = viewed ? session.entries.indexOf(viewed) + 1 : 0;
  const shown = session.entries.slice(0, until);
  // 時間が進むなどの出来事を見ているあいだも、直前のやり取りを出したままにする
  const exchange: Exchange<S> | undefined = exchangesOf(shown).at(-1);

  return {
    session,
    draft,
    exampleId,
    lose,
    error,
    message,
    achieved,
    /** いま表示しているやり取り */
    exchange,
    /** いま表示している時点の、最後の出来事 */
    viewed,
    isLatest: viewed === latest,
    tables: {
      before: viewed
        ? lab.tables(viewed.before, shown.slice(0, -1))
        : lab.tables(lab.initial, []),
      after: lab.tables(viewed?.after ?? lab.initial, shown),
    },
    edit(change: Partial<RequestDraft>) {
      setDraft({ ...draft, ...change });
      setError(null);
    },
    pickExample(id: string) {
      const example = lab.examples.find((e) => e.id === id);
      if (!example) return;
      setExampleId(id);
      setDraft(example.draft);
      setError(null);
    },
    send(times = 1) {
      const built = buildRequest(draft, lab.host);
      if (!built.ok) {
        setError(built.error);
        return;
      }
      setError(null);
      let next = session;
      for (let i = 0; i < times; i++) {
        next = send(lab, next, built.request, { lost: lose, exampleId });
      }
      setLose(false);
      commit(next);
    },
    runEvent: (event: ServerEvent<S>) => commit(happen(session, event)),
    applyTool(tool: RequestTool<S>) {
      const next = tool.apply(draft, session.entries, session.state);
      setError(null);
      setMessage(next ? "リクエストに入れました" : tool.unavailable);
      if (!next) return;
      setDraft(next);
      // 道具が別のリクエストに替えたときは、選んだ例の印も合わせる
      const matches = ({ draft: d }: Example) =>
        d.method === next.method && d.target === next.target;
      const picked = lab.examples.find((e) => e.id === exampleId);
      if (picked && matches(picked)) return;
      setExampleId(lab.examples.find(matches)?.id ?? exampleId);
    },
    select: setSelectedId,
    setLose,
    reset: () => commit(resetData(lab, session)),
    clearAll() {
      setSession(startSession(lab));
      setSelectedId(null);
      setMessage("");
      clear();
    },
    hasEntries: session.entries.some(isExchange),
  };
}

export type ApiConsoleApi<S extends BaseState> = ReturnType<
  typeof useApiConsole<S>
>;
