import { getHeader } from "../engine/http";
import { json, problem } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { hasSent, sent } from "../engine/match";
import { exchangesOf, passTime } from "../engine/session";
import type { BaseState, Lab, Reply } from "../engine/types";
import { API_HOST, START } from "./users";

/** 1つのAPIキーの、いまの枠で受け付けた数 */
interface Usage {
  windowStart: number;
  used: number;
}

interface State extends BaseState {
  usage: Record<string, Usage>;
}

export const LIMIT = 5;
export const WINDOW = 60;

/** 時計を60秒ずつに区切った、いまの枠の始まり（固定ウィンドウ） */
export const windowStartOf = (now: number) => now - (now % WINDOW);

const search = ({ request, state }: Context<State>): Reply<State> => {
  const key = getHeader(request, "x-api-key");
  if (!key) {
    return {
      response: problem(400, "X-API-Keyが必要です"),
      state,
      note: "誰の回数として数えればよいか分からないので断った",
    };
  }
  const start = windowStartOf(state.now);
  const current = state.usage[key];
  const used = current?.windowStart === start ? current.used : 0;
  const reset = start + WINDOW;
  const headers = (remaining: number): [string, string][] => [
    ["X-RateLimit-Limit", String(LIMIT)],
    ["X-RateLimit-Remaining", String(remaining)],
    ["X-RateLimit-Reset", String(reset)],
  ];
  if (used >= LIMIT) {
    const wait = reset - state.now;
    return {
      response: problem(429, `${wait}秒待つと、また送れます`, {
        headers: [["Retry-After", String(wait)], ...headers(0)],
      }),
      state,
      note: `${key}は、この枠の${LIMIT}回を使い切っているので断った`,
    };
  }
  return {
    response: json(
      200,
      { results: ["ノート", "ボールペン"] },
      headers(LIMIT - used - 1),
    ),
    state: {
      ...state,
      usage: { ...state.usage, [key]: { windowStart: start, used: used + 1 } },
    },
    note: `${key}の、この枠で${used + 1}回目。検索の結果を返した`,
  };
};

const draft = (key: string) => ({
  method: "GET" as const,
  target: "/v1/search?q=note",
  headers: `X-API-Key: ${key}`,
  body: "",
});

/** 429を受け取ったあと、Retry-Afterの秒数以上が過ぎてから送れたか */
const waited = (entries: Parameters<typeof exchangesOf<State>>[0]) =>
  sent(entries, { status: 429 }).some((blocked) => {
    const until =
      blocked.before.now + Number(getHeader(blocked.response, "retry-after"));
    return sent(entries, { status: 200 }).some(
      (e) =>
        e.id > blocked.id &&
        e.before.now >= until &&
        getHeader(e.request, "x-api-key") ===
          getHeader(blocked.request, "x-api-key"),
    );
  });

/** レート制限: 上限まで送って429を受け取り、待ってから送り直す */
export const rateLimitLab: Lab<State> = {
  id: "rate-limiting",
  title: "上限まで送って、待ってから送り直す",
  hint: `このサーバーは、キーごとに1分あたり${LIMIT}回まで受け付けます。残りの回数は、X-RateLimit-Remainingに出ます。`,
  host: API_HOST,
  omits: [
    "数え方は固定ウィンドウです。時計の00秒ごとに、回数が0に戻ります。",
    "時計は実際の時間では動きません。1回送ると1秒進み、ボタンでまとめて進められます。",
  ],
  initial: { now: START, usage: {} },
  handle: createHandler([{ path: "/v1/search", on: { GET: search } }]),
  tables: (state) => [
    {
      title: "サーバーが数えている回数（いまの1分間）",
      columns: ["キー", "使った回数", "残り"],
      rows: Object.entries(state.usage)
        .filter(([, u]) => u.windowStart === windowStartOf(state.now))
        .map(([key, u]) => ({
          key,
          cells: [key, String(u.used), String(LIMIT - u.used)],
        })),
      empty: "この1分間は、まだ誰も送っていない",
    },
  ],
  examples: [
    { id: "a", label: "キーkey-aで検索", draft: draft("key-a") },
    { id: "b", label: "キーkey-bで検索", draft: draft("key-b") },
  ],
  events: [passTime("ten", "10秒", 10), passTime("thirty", "30秒", 30)],
  repeat: LIMIT,
  showClock: true,
  missions: [
    {
      id: "limit",
      title: "同じキーで上限を超えて送り、429を受け取る",
      hint: `「${LIMIT}回続けて送る」のあとに、もう1回送る`,
      done: (entries) => hasSent(entries, { status: 429 }),
    },
    {
      id: "wait",
      title: "Retry-Afterの秒数だけ時計を進めて、200に戻す",
      done: waited,
    },
    {
      id: "other-key",
      title: "429のあいだに別のキーで送り、数え方が別なのを見る",
      done: (entries) =>
        sent(entries, { status: 429 }).some((blocked) =>
          sent(entries, { status: 200 }).some(
            (e) =>
              e.id > blocked.id &&
              windowStartOf(e.before.now) ===
                windowStartOf(blocked.before.now) &&
              getHeader(e.request, "x-api-key") !==
                getHeader(blocked.request, "x-api-key"),
          ),
        ),
    },
    {
      id: "edge",
      title: `枠の境目をまたいで、20秒以内に${LIMIT}回より多く通す`,
      hint: `時計が50秒台のうちに${LIMIT}回送り、00秒を過ぎてからもう一度送る`,
      done: (entries) => {
        const passed = sent(entries, { status: 200 });
        const keyOf = (e: (typeof passed)[number]) =>
          getHeader(e.request, "x-api-key");
        return passed.some((first) => {
          const later = passed.filter(
            (e) => e.id >= first.id && keyOf(e) === keyOf(first),
          );
          const last = later[LIMIT];
          return last !== undefined && last.before.now - first.before.now <= 20;
        });
      },
    },
  ],
};
