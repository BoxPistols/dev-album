// 演習1つぶんの、これまでのやり取りと達成状況を進める純関数

import type { HttpRequest } from "./http";
import type { BaseState, Entry, Exchange, Lab, ServerEvent } from "./types";

export interface Session<S extends BaseState> {
  state: S;
  /** 古い順 */
  entries: Entry<S>[];
  nextId: number;
}

/** 残しておくやり取りの数。これより古いものから捨てる */
export const HISTORY_LIMIT = 30;

export const startSession = <S extends BaseState>(lab: Lab<S>): Session<S> => ({
  state: lab.initial,
  entries: [],
  nextId: 1,
});

const push = <S extends BaseState>(
  session: Session<S>,
  entry: Entry<S>,
): Session<S> => ({
  state: entry.after,
  entries: [...session.entries, entry].slice(-HISTORY_LIMIT),
  nextId: session.nextId + 1,
});

/** 1回送る。処理が終わると、サーバーの時計が1秒進む */
export function send<S extends BaseState>(
  lab: Lab<S>,
  session: Session<S>,
  request: HttpRequest,
  options: { lost?: boolean; exampleId?: string } = {},
): Session<S> {
  const { response, state, note } = lab.handle(request, session.state);
  return push(session, {
    kind: "exchange",
    id: session.nextId,
    request,
    response,
    note,
    before: session.state,
    after: { ...state, now: state.now + 1 },
    lost: options.lost ?? false,
    exampleId: options.exampleId,
  });
}

export function happen<S extends BaseState>(
  session: Session<S>,
  event: ServerEvent<S>,
): Session<S> {
  const { state, note } = event.run(session.state);
  return push(session, {
    kind: "event",
    id: session.nextId,
    eventId: event.id,
    note,
    before: session.state,
    after: state,
  });
}

/** はじめのデータへ戻す出来事のid */
export const RESET_ID = "reset";

/** データを、はじめの状態に戻す。やり取りの履歴は、見比べられるように残す */
export const resetData = <S extends BaseState>(
  lab: Lab<S>,
  session: Session<S>,
): Session<S> =>
  happen(session, {
    id: RESET_ID,
    label: "はじめの状態に戻す",
    run: () => ({
      state: lab.initial,
      note: "サーバーのデータと時計を、はじめの状態に戻した",
    }),
  });

/** いま満たしているミッションのid */
export const achievedMissions = <S extends BaseState>(
  lab: Lab<S>,
  entries: Entry<S>[],
): string[] => lab.missions.filter((m) => m.done(entries)).map((m) => m.id);

export const isExchange = <S extends BaseState>(
  entry: Entry<S>,
): entry is Exchange<S> => entry.kind === "exchange";

export const exchangesOf = <S extends BaseState>(
  entries: Entry<S>[],
): Exchange<S>[] => entries.filter(isExchange);

/** 時計だけを進める出来事 */
export const passTime = <S extends BaseState>(
  id: string,
  label: string,
  seconds: number,
): ServerEvent<S> => ({
  id,
  label: `${label}進める`,
  run: (state) => ({
    state: { ...state, now: state.now + seconds },
    note: `サーバーの時計が${label}進んだ`,
  }),
});
