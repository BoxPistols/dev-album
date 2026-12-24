import {
  getHeader,
  withHeader,
  type HttpRequest,
  type RequestDraft,
} from "../engine/http";
import { isObject, parseJson } from "../engine/json";
import { json, problem, readBody } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { hasSent, sent } from "../engine/match";
import { exchangesOf, passTime } from "../engine/session";
import type { BaseState, Lab, Reply } from "../engine/types";
import { API_HOST, JSON_HEADERS, START } from "./users";

interface Account {
  id: number;
  name: string;
  email: string;
  password: string;
  role: "member" | "admin";
}

interface Token {
  value: string;
  userId: number;
  expiresAt: number;
}

interface State extends BaseState {
  tokens: Token[];
}

type Ctx = Context<State>;

const MINUTE = 60;
const LIFETIME = 15 * MINUTE;

const ACCOUNTS: Account[] = [
  {
    id: 42,
    name: "田中 花子",
    email: "hanako@example.com",
    password: "sakura-2026",
    role: "member",
  },
  {
    id: 41,
    name: "佐藤 太郎",
    email: "taro@example.com",
    password: "momiji-2026",
    role: "admin",
  },
];

const REALM = 'Bearer realm="example"';

const deny = (
  state: State,
  status: 401 | 403,
  detail: string,
  challenge: string,
  note: string,
): Reply<State> => ({
  response: problem(status, detail, {
    headers: [["WWW-Authenticate", challenge]],
  }),
  state,
  note,
});

const login = ({ state, request }: Ctx): Reply<State> => {
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const account = ACCOUNTS.find(
    (a) => a.email === body.value.email && a.password === body.value.password,
  );
  if (!account) {
    return deny(
      state,
      401,
      "メールアドレスかパスワードが違います",
      REALM,
      "本人だと確かめられなかった。どちらが違うかは、外に伝えていない",
    );
  }
  const token: Token = {
    value: `tok_${account.role}_${state.tokens.length + 1}`,
    userId: account.id,
    expiresAt: state.now + LIFETIME,
  };
  return {
    response: json(
      200,
      {
        access_token: token.value,
        token_type: "Bearer",
        expires_in: LIFETIME,
      },
      [["Cache-Control", "no-store"]],
    ),
    state: { ...state, tokens: [...state.tokens, token] },
    note: `${account.name}さん本人だと確かめて、15分間使えるトークンを渡した`,
  };
};

type Who = { ok: true; account: Account } | { ok: false; reply: Reply<State> };

/** 認証: 誰からのリクエストかを、トークンから確かめる */
function authenticate(request: HttpRequest, state: State): Who {
  const refuse = (detail: string, challenge: string, note: string): Who => ({
    ok: false,
    reply: deny(state, 401, detail, challenge, note),
  });
  const header = getHeader(request, "authorization");
  if (!header) {
    return refuse(
      "トークンがありません",
      REALM,
      "Authorizationヘッダーが無いので、誰か分からない",
    );
  }
  const value = /^Bearer +(\S+)$/i.exec(header)?.[1];
  const token = state.tokens.find((t) => t.value === value);
  if (!token) {
    return refuse(
      "トークンが正しくありません",
      `${REALM}, error="invalid_token"`,
      "渡した覚えの無いトークンなので、誰か分からない",
    );
  }
  if (token.expiresAt <= state.now) {
    return refuse(
      "トークンの期限が切れています",
      `${REALM}, error="invalid_token", error_description="The access token expired"`,
      "トークンは本物だが、15分の期限を過ぎていた",
    );
  }
  return {
    ok: true,
    account: ACCOUNTS.find((a) => a.id === token.userId)!,
  };
}

const me = ({ state, request }: Ctx): Reply<State> => {
  const who = authenticate(request, state);
  if (!who.ok) return who.reply;
  const { id, name, role } = who.account;
  return {
    response: json(200, { id, name, role }),
    state,
    note: `トークンから${name}さんだと分かったので、本人の情報を返した`,
  };
};

const adminReport = ({ state, request }: Ctx): Reply<State> => {
  const who = authenticate(request, state);
  if (!who.ok) return who.reply;
  const { name, role } = who.account;
  if (role !== "admin") {
    return deny(
      state,
      403,
      "この情報を見るには、管理者の権限が必要です",
      `${REALM}, error="insufficient_scope"`,
      `${name}さんだとは分かったが、管理者ではないので断った`,
    );
  }
  return {
    response: json(200, { month: "2026-06", newUsers: 128 }),
    state,
    note: `${name}さんは管理者なので、集計を返した`,
  };
};

const tokenOf = (body: string): string | null => {
  const parsed = parseJson(body);
  return parsed.ok &&
    isObject(parsed.value) &&
    typeof parsed.value.access_token === "string"
    ? parsed.value.access_token
    : null;
};

const loginAs = ({ email, password }: Account) =>
  JSON.stringify({ email, password }, null, 2);

const ME: RequestDraft = {
  method: "GET",
  target: "/v1/me",
  headers: "",
  body: "",
};

const WAITS = [passTime<State>("minutes", "15分", LIFETIME)];

/** 認証と認可: トークンの有無・期限・権限で、返事がどう変わるか */
export const authLab: Lab<State> = {
  id: "auth",
  title: "トークンをもらって、付けて送る",
  hint: "ログインの例を送るとトークンが届きます。「届いたトークンを付ける」で「自分の情報」のリクエストに付け、付けないとき・期限切れ・権限が足りないときと見比べます。",
  host: API_HOST,
  omits: [
    "トークンは、中身を読めるJWTではなく、サーバーの控えと照らし合わせるだけの短い文字列です。",
    "パスワードを何度も間違えたときの制限は省いています。",
  ],
  initial: { now: START, tokens: [] },
  handle: createHandler([
    { path: "/v1/login", on: { POST: login } },
    { path: "/v1/me", on: { GET: me } },
    { path: "/v1/admin/report", on: { GET: adminReport } },
  ]),
  tables: (state) => [
    {
      title: "サーバーが渡したトークン",
      columns: ["トークン", "誰のものか", "権限", "状態"],
      rows: state.tokens.map((token) => {
        const account = ACCOUNTS.find((a) => a.id === token.userId)!;
        const left = token.expiresAt - state.now;
        return {
          key: token.value,
          cells: [
            token.value,
            account.name,
            account.role,
            left > 0 ? "使える" : "期限切れ",
          ],
        };
      }),
      empty: "まだ誰にも渡していない",
    },
  ],
  examples: [
    {
      id: "me",
      label: "自分の情報",
      draft: ME,
    },
    {
      id: "login",
      label: "花子（一般）でログイン",
      draft: {
        method: "POST",
        target: "/v1/login",
        headers: JSON_HEADERS,
        body: loginAs(ACCOUNTS[0]),
      },
    },
    {
      id: "login-admin",
      label: "太郎（管理者）でログイン",
      draft: {
        method: "POST",
        target: "/v1/login",
        headers: JSON_HEADERS,
        body: loginAs(ACCOUNTS[1]),
      },
    },
    {
      id: "admin",
      label: "管理者だけの集計",
      draft: {
        method: "GET",
        target: "/v1/admin/report",
        headers: "",
        body: "",
      },
    },
  ],
  tools: [
    {
      id: "attach",
      label: "届いたトークンを付ける",
      apply: (draft, entries) => {
        const token = exchangesOf(entries)
          .toReversed()
          .map((e) => tokenOf(e.response.body))
          .find((value) => value !== null);
        if (!token) return null;
        // ログインを送ったすぐあとなら、次に送る「自分の情報」に替えてから付ける
        const next = draft.target.startsWith("/v1/login") ? ME : draft;
        return {
          ...next,
          headers: withHeader(next.headers, "Authorization", `Bearer ${token}`),
        };
      },
      unavailable: "先にログインの例を送ると、トークンが届きます",
    },
  ],
  events: WAITS,
  showClock: true,
  missions: [
    {
      id: "none",
      title: "トークン無しで「自分の情報」を送り、401を受け取る",
      done: (entries) =>
        sent(entries, { path: /^\/v1\/me$/, status: 401 }).some(
          (e) => !getHeader(e.request, "authorization"),
        ),
    },
    {
      id: "login",
      title: "ログインして、届いたトークンを付けて200を受け取る",
      hint: "ログインを送ったあと「届いたトークンを付ける」を押すと、「自分の情報」のリクエストにトークンが付く。それを送る",
      done: (entries) => hasSent(entries, { path: /^\/v1\/me$/, status: 200 }),
    },
    {
      id: "expired",
      title: "時計を15分進めて、同じトークンが期限切れになるのを見る",
      done: (entries) =>
        sent(entries, { status: 401 }).some((e) =>
          getHeader(e.response, "www-authenticate")?.includes("expired"),
        ),
    },
    {
      id: "forbidden",
      title: "花子のトークンで「管理者だけの集計」を送り、403を受け取る",
      hint: "「管理者だけの集計」の例を読み込んでから「届いたトークンを付ける」を押す。期限が切れていたら、もう一度ログインする",
      done: (entries) =>
        hasSent(entries, { path: /^\/v1\/admin\/report$/, status: 403 }),
    },
  ],
};
