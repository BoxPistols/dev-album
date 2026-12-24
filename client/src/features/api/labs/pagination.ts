import { byteLength } from "../engine/http";
import { isObject, parseJson, type JsonObject } from "../engine/json";
import { json, problem } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { RESET_ID, exchangesOf } from "../engine/session";
import type {
  BaseState,
  DataTable,
  Entry,
  Exchange,
  Lab,
  Reply,
} from "../engine/types";
import { API_HOST, START } from "./users";

interface Row {
  id: number;
  name: string;
}

interface State extends BaseState {
  /** 新しい順（idの大きい順） */
  users: Row[];
  nextId: number;
}

const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 6;

const NAMES = [
  "あおい",
  "いつき",
  "うみ",
  "えま",
  "かい",
  "さくら",
  "そら",
  "なぎ",
  "はる",
  "ひなた",
  "みお",
  "ゆう",
];
const NEWCOMERS = ["りく", "れん", "わか", "のあ"];

const encodeCursor = (id: number) => btoa(JSON.stringify({ id }));

function decodeCursor(cursor: string): number | null {
  try {
    const value = parseJson(atob(cursor));
    return value.ok && isObject(value.value) && Number(value.value.id) > 0
      ? Number(value.value.id)
      : null;
  } catch {
    return null;
  }
}

const wholeNumber = (value: string | null, fallback: number) =>
  value === null ? fallback : /^\d+$/.test(value) ? Number(value) : null;

const list = ({ state, request }: Context<State>): Reply<State> => {
  const { query } = request;
  const bad = (detail: string): Reply<State> => ({
    response: problem(400, detail),
    state,
    note: "クエリの値を読めなかったので断った",
  });
  const asked = wholeNumber(query.get("limit"), DEFAULT_LIMIT);
  if (asked === null || asked < 1) return bad("limitは1以上の整数にします");
  const limit = Math.min(asked, MAX_LIMIT);
  const capped =
    asked > MAX_LIMIT ? `。頼まれた${asked}件は多すぎるので、上限にした` : "";

  if (query.has("offset")) {
    const offset = wholeNumber(query.get("offset"), 0);
    if (offset === null) return bad("offsetは0以上の整数にします");
    const data = state.users.slice(offset, offset + limit);
    return {
      response: json(200, {
        data,
        meta: { total: state.users.length, limit, offset },
      }),
      state,
      note: `いまの並びの先頭から${offset}人を飛ばして、${data.length}人を返した${capped}`,
    };
  }

  const cursor = query.get("cursor");
  const after = cursor === null ? Infinity : decodeCursor(cursor);
  if (after === null) return bad("cursorの値が正しくありません");
  const rest = state.users.filter((u) => u.id < after);
  const data = rest.slice(0, limit);
  const last = data.at(-1);
  const hasNextPage = rest.length > data.length;
  return {
    response: json(200, {
      data,
      pageInfo: {
        hasNextPage,
        nextCursor: hasNextPage && last ? encodeCursor(last.id) : null,
        limit,
      },
    }),
    state,
    note:
      cursor === null
        ? `新しい順の先頭から${data.length}人を返した${capped}`
        : `idが${after}より小さい人から、${data.length}人を返した${capped}`,
  };
};

const bodyOf = (exchange: Exchange<State>): JsonObject => {
  const parsed = parseJson(exchange.response.body);
  return parsed.ok && isObject(parsed.value) ? parsed.value : {};
};

const rowsOf = (exchange: Exchange<State>): Row[] => {
  const { data } = bodyOf(exchange);
  return Array.isArray(data) ? (data as unknown as Row[]) : [];
};

type Style = "offset" | "cursor";

const styleOf = (exchange: Exchange<State>): Style =>
  exchange.request.query.has("offset") ? "offset" : "cursor";

const isFirstPage = ({ request }: Exchange<State>) =>
  request.query.has("offset")
    ? Number(request.query.get("offset")) === 0
    : !request.query.has("cursor");

/** いちばん最近の1ページ目から後に受け取ったページ。画面に並んでいるものにあたる */
export function currentScroll(entries: Entry<State>[]): Exchange<State>[] {
  const pages = exchangesOf(entries).filter((e) => e.response.status === 200);
  const start = pages.findLastIndex(isFirstPage);
  return start === -1 ? [] : pages.slice(start);
}

interface Scroll {
  style: Style;
  pages: number;
  /** 2回以上届いた人のid */
  repeated: number[];
  /** ずっといたのに、1回も届かないまま通り過ぎた人のid */
  skipped: number[];
}

/** 画面に並んだ人を、サーバーにずっといた人と突き合わせる */
export function inspectScroll(entries: Entry<State>[]): Scroll | null {
  const pages = currentScroll(entries);
  if (pages.length === 0) return null;
  const ids = pages.flatMap((page) => rowsOf(page).map((row) => row.id));
  const repeated = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  const lowest = Math.min(...ids);
  const stayed = pages[0].before.users.filter((user) =>
    pages.at(-1)!.after.users.some((u) => u.id === user.id),
  );
  return {
    style: styleOf(pages[0]),
    pages: pages.length,
    repeated,
    skipped: stayed
      .map((user) => user.id)
      .filter((id) => id > lowest && !ids.includes(id)),
  };
}

const screenTable = (state: State, entries: Entry<State>[]): DataTable => {
  const pages = currentScroll(entries);
  const seen = new Map<number, number>();
  const rows = pages.flatMap((page, p) =>
    rowsOf(page).map((row, i) => {
      const count = (seen.get(row.id) ?? 0) + 1;
      seen.set(row.id, count);
      return {
        key: `${page.id}-${i}`,
        cells: [
          String(row.id),
          row.name,
          count > 1 ? `${count}回目（重複）` : "",
          `${p + 1}ページ目`,
        ],
      };
    }),
  );
  // 届かなかった人は、並びの中で、本当なら出ていた場所に入れる
  for (const id of inspectScroll(entries)?.skipped ?? []) {
    const place = rows.findIndex((row) => Number(row.cells[0]) < id);
    rows.splice(place === -1 ? rows.length : place, 0, {
      key: `skipped-${id}`,
      cells: [
        String(id),
        state.users.find((u) => u.id === id)?.name ?? "",
        "届いていない（抜け）",
        "",
      ],
    });
  }
  return {
    title: "画面に並んだ人（1ページ目から順に）",
    columns: ["id", "名前", "気づいたこと", "届いた所"],
    rows,
    empty: "まだ何も受け取っていない",
    replaced: true,
    tall: true,
  };
};

const get = (target: string) => ({
  method: "GET" as const,
  target,
  headers: "Accept: application/json",
  body: "",
});

const changedBetweenPages = (
  entries: Entry<State>[],
  style: Style,
): boolean => {
  const pages = currentScroll(entries);
  return (
    pages.length > 1 &&
    pages.every((page) => styleOf(page) === style) &&
    entries.some(
      (e) =>
        e.kind === "event" &&
        e.eventId !== RESET_ID &&
        e.id > pages[0].id &&
        e.id < pages[pages.length - 1].id,
    )
  );
};

/** ミッションは途中の状態でも判定できるように、履歴の途中までを順に見る */
const atSomePoint = (
  entries: Entry<State>[],
  check: (entries: Entry<State>[]) => boolean,
) => entries.some((_, i) => check(entries.slice(0, i + 1)));

/** ページネーション: ページをめくる途中で、データが増えたり減ったりしたら */
export const paginationLab: Lab<State> = {
  id: "pagination",
  title: "ページをめくる途中で、人が増えたり減ったりしたら",
  hint: "1ページ目を送り、「新しい人が登録する」を押してから2ページ目を送ります。下の「画面に並んだ人」に、同じ人が2回出ていないかを見ます。",
  host: API_HOST,
  omits: [
    `1ページは${DEFAULT_LIMIT}人、頼める上限は${MAX_LIMIT}人です。結果を見やすくするため、本物でよく使う数より小さくしています。`,
    "深いページほど遅くなる様子は、この人数では再現していません。",
  ],
  initial: {
    now: START,
    users: NAMES.map((name, i) => ({ id: 101 + i, name })).toReversed(),
    nextId: 101 + NAMES.length,
  },
  handle: createHandler([{ path: "/v1/users", on: { GET: list } }]),
  tables: (state, entries) => [
    {
      title: "サーバーの並び（新しい順）",
      columns: ["id", "名前"],
      rows: state.users.map((u) => ({
        key: String(u.id),
        cells: [String(u.id), u.name],
      })),
      empty: "1人もいない",
      tall: true,
    },
    screenTable(state, entries),
  ],
  examples: [
    {
      id: "offset-1",
      label: "オフセット: 1ページ目",
      draft: get("/v1/users?limit=4&offset=0"),
    },
    {
      id: "offset-2",
      label: "オフセット: 2ページ目",
      draft: get("/v1/users?limit=4&offset=4"),
    },
    {
      id: "cursor-1",
      label: "カーソル: 1ページ目",
      draft: get("/v1/users?limit=4"),
    },
  ],
  tools: [
    {
      id: "next",
      label: "受け取ったnextCursorで続きを頼む",
      apply: (draft, entries) => {
        const last = exchangesOf(entries).at(-1);
        const info = last ? bodyOf(last).pageInfo : undefined;
        const cursor = isObject(info) ? info.nextCursor : undefined;
        const limit = isObject(info) ? info.limit : undefined;
        return typeof cursor === "string"
          ? {
              ...draft,
              ...get(
                `/v1/users?limit=${limit ?? DEFAULT_LIMIT}&cursor=${cursor}`,
              ),
            }
          : null;
      },
      unavailable:
        "カーソルの1ページ目を送ると、続きを頼むためのnextCursorが届きます",
    },
  ],
  events: [
    {
      id: "join",
      label: "新しい人が登録する",
      run: (state) => {
        const name = NEWCOMERS[state.nextId % NEWCOMERS.length];
        return {
          state: {
            ...state,
            users: [{ id: state.nextId, name }, ...state.users],
            nextId: state.nextId + 1,
          },
          note: `${name}さん（${state.nextId}）が登録し、並びの先頭に入った`,
        };
      },
    },
    {
      id: "leave",
      label: "先頭の人が退会する",
      run: (state) => {
        const [first, ...users] = state.users;
        return first
          ? {
              state: { ...state, users },
              note: `${first.name}さん（${first.id}）が退会し、ほかの人が1つずつ前にずれた`,
            }
          : { state, note: "もう誰もいない" };
      },
    },
  ],
  missions: [
    {
      id: "repeat",
      title: "オフセットでめくる途中に1人登録させ、同じ人が2回届くのを見る",
      done: (entries) =>
        atSomePoint(
          entries,
          (e) =>
            changedBetweenPages(e, "offset") &&
            (inspectScroll(e)?.repeated.length ?? 0) > 0,
        ),
    },
    {
      id: "skip",
      title: "オフセットでめくる途中に1人退会させ、届かない人が出るのを見る",
      hint: "もう一度1ページ目から始めて、「先頭の人が退会する」を押す",
      done: (entries) =>
        atSomePoint(
          entries,
          (e) =>
            changedBetweenPages(e, "offset") &&
            (inspectScroll(e)?.skipped.length ?? 0) > 0,
        ),
    },
    {
      id: "cursor",
      title: "カーソルで同じことをして、重複も抜けも出ないのを見る",
      hint: "1ページ目のあとに登録か退会を起こし、「受け取ったnextCursorで続きを頼む」を押して送る",
      done: (entries) =>
        atSomePoint(entries, (e) => {
          const scroll = inspectScroll(e);
          return (
            changedBetweenPages(e, "cursor") &&
            scroll?.repeated.length === 0 &&
            scroll.skipped.length === 0
          );
        }),
    },
    {
      id: "limit",
      title: "limitを1000にして送り、返る人数が上限で止まるのを見る",
      done: (entries) =>
        exchangesOf(entries).some(
          (e) =>
            Number(e.request.query.get("limit")) >= 1000 &&
            byteLength(e.response.body) > 0 &&
            e.response.status === 200,
        ),
    },
  ],
};
