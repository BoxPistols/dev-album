import { getHeader, type HttpResponse } from "../engine/http";
import { isObject, parseJson } from "../engine/json";
import { json, problem } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { hasSent, sent } from "../engine/match";
import { exchangesOf } from "../engine/session";
import type { BaseState, Lab, Reply } from "../engine/types";
import { API_HOST, START } from "./users";

interface Shape {
  /** キーの書き方 */
  naming: "camelCase" | "snake_case";
  /** dataとmetaで包む */
  envelope: boolean;
}

interface State extends BaseState, Shape {
  users: { id: number; userName: string; createdAt: string }[];
}

type Ctx = Context<State>;

const row = (user: State["users"][number], { naming }: Shape) =>
  naming === "camelCase"
    ? { id: user.id, userName: user.userName, createdAt: user.createdAt }
    : { id: user.id, user_name: user.userName, created_at: user.createdAt };

const CSV_HEAD: Record<Shape["naming"], string> = {
  camelCase: "id,userName,createdAt",
  snake_case: "id,user_name,created_at",
};

/** 受け取れる形式のうち、このサーバーが出せるものを選ぶ。qの大きい順に見る */
export function negotiate(accept: string | undefined): "json" | "csv" | null {
  if (!accept?.trim()) return "json";
  const wanted = accept
    .split(",")
    .map((part) => {
      const [type, ...params] = part.split(";").map((s) => s.trim());
      const q = params.find((p) => p.toLowerCase().startsWith("q="));
      return { type: type.toLowerCase(), q: q ? Number(q.slice(2)) : 1 };
    })
    .filter(({ q }) => q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { type } of wanted) {
    if (["application/json", "application/*", "*/*"].includes(type)) {
      return "json";
    }
    if (["text/csv", "text/*"].includes(type)) return "csv";
  }
  return null;
}

const list = ({ state, request }: Ctx): Reply<State> => {
  const accept = getHeader(request, "accept");
  const format = negotiate(accept);
  if (!format) {
    return {
      response: problem(
        406,
        `「${accept}」の形では返せません。application/jsonかtext/csvを選びます`,
      ),
      state,
      note: "Acceptに、このサーバーが出せる形式が1つも無かった",
    };
  }
  if (format === "csv") {
    const rows = state.users.map((u) =>
      [u.id, u.userName, u.createdAt].join(","),
    );
    return {
      response: {
        status: 200,
        headers: [{ name: "Content-Type", value: "text/csv; charset=utf-8" }],
        body: [CSV_HEAD[state.naming], ...rows].join("\n"),
      },
      state,
      note: "Acceptを見て、同じデータをCSVの形で返した",
    };
  }
  const rows = state.users.map((user) => row(user, state));
  return {
    response: json(
      200,
      state.envelope ? { data: rows, meta: { totalCount: rows.length } } : rows,
    ),
    state,
    note: `Acceptを見て、JSONの形で返した。キーは${state.naming}、${state.envelope ? "dataとmetaで包む形" : "包まない形"}`,
  };
};

/** 画面の側の、いまの形（包まない・camelCase）に合わせて書いたコード */
function readUsers(response: HttpResponse): { ok: boolean; text: string } {
  const parsed = parseJson(response.body);
  if (!parsed.ok) {
    return { ok: false, text: "JSONとして読めない（SyntaxErrorになる）" };
  }
  const users = parsed.value;
  if (!Array.isArray(users)) {
    return {
      ok: false,
      text: "users.mapが無い（TypeErrorになる）。配列ではなく、{ }で囲んだものが届いている",
    };
  }
  const names = users.map((user) =>
    isObject(user) && user.userName !== undefined
      ? String(user.userName)
      : "undefined",
  );
  return { ok: !names.includes("undefined"), text: names.join("、") };
}

/** リクエストとレスポンスの設計: 形を変えると、受け取る画面がどうなるか */
export const requestResponseLab: Lab<State> = {
  id: "request-response",
  title: "レスポンスの形を変えて、画面への影響を見る",
  hint: "同じGETを送り、下の「画面の側のコード」の結果を見ます。次に、サーバーの形を変えるボタンを押してから、もう一度送ります。",
  host: API_HOST,
  omits: [
    "Acceptは、形式の名前とq（優先度）だけを見ます。より細かい指定の優先は省いています。",
  ],
  initial: {
    now: START,
    naming: "camelCase",
    envelope: false,
    users: [
      { id: 1, userName: "田中 花子", createdAt: "2026-06-20T09:00:00Z" },
      { id: 2, userName: "佐藤 太郎", createdAt: "2026-06-19T12:30:00Z" },
    ],
  },
  handle: createHandler([{ path: "/v1/users", on: { GET: list } }]),
  tables: (state) => [
    {
      title: "サーバーの設定",
      columns: ["設定", "いまの値"],
      rows: [
        { key: "naming", cells: ["キーの書き方", state.naming] },
        {
          key: "envelope",
          cells: ["一覧の包み", state.envelope ? "data / meta" : "包まない"],
        },
      ],
      empty: "",
    },
  ],
  examples: [
    {
      id: "json",
      label: "JSONで一覧",
      draft: {
        method: "GET",
        target: "/v1/users",
        headers: "Accept: application/json",
        body: "",
      },
    },
    {
      id: "csv",
      label: "CSVで一覧",
      draft: {
        method: "GET",
        target: "/v1/users",
        headers: "Accept: text/csv",
        body: "",
      },
    },
  ],
  events: [
    {
      id: "naming",
      label: "キーの書き方を変える",
      run: (state) => {
        const naming =
          state.naming === "camelCase" ? "snake_case" : "camelCase";
        return {
          state: { ...state, naming },
          note: `キーの書き方を${naming}に変えた`,
        };
      },
    },
    {
      id: "envelope",
      label: "包む・包まないを変える",
      run: (state) => ({
        state: { ...state, envelope: !state.envelope },
        note: state.envelope
          ? "一覧を、包まずに返すようにした"
          : "一覧を、dataとmetaで包むようにした",
      }),
    },
  ],
  reader: {
    title: "画面の側のコード",
    code: `const users = await res.json();
users.map((user) => user.userName);`,
    read: readUsers,
  },
  missions: [
    {
      id: "json",
      title: "JSONで一覧を受け取り、画面に名前が並ぶのを見る",
      done: (entries) =>
        exchangesOf(entries).some((e) => readUsers(e.response).ok),
    },
    {
      id: "break",
      title: "サーバーの形を変えて同じGETを送り、名前が出なくなるのを見る",
      hint: "「キーの書き方を変える」か「包む・包まないを変える」を押してから送る",
      done: (entries) =>
        sent(entries, { method: "GET", status: 200 }).some(
          (e) =>
            getHeader(e.response, "content-type") === "application/json" &&
            !readUsers(e.response).ok,
        ),
    },
    {
      id: "accept",
      title: "Acceptを書き換えて、同じデータをCSVで受け取る",
      hint: "application/jsonをtext/csvに変える",
      done: (entries) =>
        sent(entries, { status: 200 }).some(
          (e) =>
            getHeader(e.response, "content-type")?.startsWith("text/csv") ??
            false,
        ),
    },
    {
      id: "not-acceptable",
      title: "サーバーが出せない形式を頼んで、406を受け取る",
      hint: "Acceptをimage/pngにする",
      done: (entries) => hasSent(entries, { status: 406 }),
    },
  ],
};
