import { getHeader, type HttpRequest } from "../engine/http";
import { empty, json, problem, readBody } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { exchangesOf } from "../engine/session";
import type { Lab, Reply } from "../engine/types";
import {
  API_HOST,
  JSON_HEADERS,
  checkUser,
  findUser,
  listUsers,
  getUser,
  notFound,
  usersState,
  usersTable,
  validationProblem,
  createUser,
  type UsersState,
} from "./users";

interface State extends UsersState {
  /** メンテナンス中 */
  paused: boolean;
}

type Ctx = Context<State>;

const TOKENS = new Map<string, "admin" | "member">([
  ["admin-token", "admin"],
  ["member-token", "member"],
]);

const refuse = (
  state: State,
  status: 401 | 403,
  detail: string,
  note: string,
): Reply<State> => ({
  response: problem(status, detail, {
    headers:
      status === 401 ? [["WWW-Authenticate", 'Bearer realm="example"']] : [],
  }),
  state,
  note,
});

/** 本人確認（401）と権限（403）を、この順に見る */
function guard(request: HttpRequest, state: State): Reply<State> | null {
  const token = /^Bearer (.+)$/i.exec(
    getHeader(request, "authorization") ?? "",
  )?.[1];
  const role = token ? TOKENS.get(token) : undefined;
  if (!role) {
    return refuse(
      state,
      401,
      "有効なトークンが必要です",
      "誰からのリクエストか確かめられなかったので断った",
    );
  }
  if (role !== "admin") {
    return refuse(
      state,
      403,
      "この操作には管理者の権限が必要です",
      "誰かは分かったが、この操作をする権限が無いので断った",
    );
  }
  return null;
}

const create = (context: Ctx): Reply<State> => {
  const { request, state } = context;
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const refused = guard(request, state);
  if (refused) return refused;
  const errors = checkUser(body.value);
  if (errors.length > 0) {
    return {
      response: validationProblem(errors),
      state,
      note: "本文は読めたが、値の決まりに合わない項目があったので断った",
    };
  }
  if (state.users.some((u) => u.email === body.value.email)) {
    return {
      response: problem(409, "このメールアドレスは、もう登録されています"),
      state,
      note: "値は正しいが、いまあるデータとぶつかるので断った",
    };
  }
  const reply = createUser(context);
  return { ...reply, state: { ...state, ...reply.state } };
};

const remove = ({ request, state, params }: Ctx): Reply<State> => {
  const refused = guard(request, state);
  if (refused) return refused;
  const user = findUser(state, params.id);
  if (!user) return notFound(state, request);
  return {
    response: empty(204),
    state: { ...state, users: state.users.filter((u) => u !== user) },
    note: `${user.id}番のユーザーを消した。返す本文は無い`,
  };
};

const report = ({ state }: Ctx): Reply<State> => ({
  response: problem(500, "サーバーの中で問題が起きました", {
    extra: { traceId: "a1b2c3d4" },
  }),
  state,
  note: "集計の途中で、想定していないエラーが起きた。詳しい内容はサーバーのログにだけ残した",
});

const read =
  (run: (context: Context<UsersState>) => Reply<UsersState>) =>
  (context: Ctx): Reply<State> => ({
    ...run(context),
    state: context.state,
  });

const ADMIN = `${JSON_HEADERS}\nAuthorization: Bearer admin-token`;

const COLLECTED = [200, 201, 204, 400, 401, 403, 404, 409, 422, 500, 503];

const NAMES: Record<number, string> = {
  200: "取得できた",
  201: "作成した",
  204: "本文なしの成功",
  400: "読めない",
  401: "未認証",
  403: "権限なし",
  404: "無い",
  409: "ぶつかる",
  422: "値の誤り",
  500: "中の故障",
  503: "一時停止",
};

const collected = (entries: Parameters<typeof exchangesOf>[0]) =>
  new Set(exchangesOf(entries).map((e) => e.response.status));

const got = (entries: Parameters<typeof exchangesOf>[0], codes: number[]) => {
  const set = collected(entries);
  return codes.every((code) => set.has(code));
};

/** ステータスコード: 自分でリクエストを直して、コードを集める */
export const statusCodesLab: Lab<State> = {
  id: "status-codes",
  title: "ステータスコードを集める",
  hint: "例を読み込んで、ヘッダーや本文を書き換えて送ります。返ってきたコードは、下の一覧に印が付きます。",
  host: API_HOST,
  omits: [
    "このサーバーは、構文・本人確認・権限・対象の有無・値・競合の順に調べます。本物のサーバーは、本文を読む前に本人確認をするものもあります。",
    "トークンは、admin-tokenとmember-tokenの2つだけを知っています。",
  ],
  initial: { ...usersState(), paused: false },
  handle: createHandler<State>(
    [
      { path: "/v1/users", on: { GET: read(listUsers), POST: create } },
      { path: "/v1/users/{id}", on: { GET: read(getUser), DELETE: remove } },
      { path: "/v1/reports", on: { GET: report } },
    ],
    (_request, state) =>
      state.paused
        ? {
            response: problem(503, "メンテナンス中です", {
              headers: [["Retry-After", "600"]],
            }),
            state,
            note: "メンテナンス中なので、どのリクエストも処理せずに断った",
          }
        : null,
  ),
  tables: (state) => [usersTable(state.users)],
  examples: [
    {
      id: "get",
      label: "ユーザーを取得",
      draft: { method: "GET", target: "/v1/users/42", headers: "", body: "" },
    },
    {
      id: "create",
      label: "ユーザーを作成",
      draft: {
        method: "POST",
        target: "/v1/users",
        headers: ADMIN,
        body: `{
  "name": "山田 一郎",
  "email": "ichiro@example.com"
}`,
      },
    },
    {
      id: "delete",
      label: "ユーザーを削除",
      draft: {
        method: "DELETE",
        target: "/v1/users/42",
        headers: "Authorization: Bearer admin-token",
        body: "",
      },
    },
    {
      id: "report",
      label: "集計を取得",
      draft: { method: "GET", target: "/v1/reports", headers: "", body: "" },
    },
  ],
  events: [
    {
      id: "pause",
      label: "メンテナンスを始める・終える",
      run: (state) => ({
        state: { ...state, paused: !state.paused },
        note: state.paused
          ? "メンテナンスが終わった"
          : "メンテナンスが始まった",
      }),
    },
  ],
  collection: {
    label: "集めたコード",
    items: COLLECTED.map((status) => ({ status, label: NAMES[status] })),
  },
  missions: [
    {
      id: "success",
      title: "成功の3つ（200・201・204）を集める",
      hint: "取得・作成・削除の例を、そのまま送る",
      done: (entries) => got(entries, [200, 201, 204]),
    },
    {
      id: "who",
      title: "作成の例のヘッダーを書き換えて、401と403を出す",
      hint: "Authorizationの行を消すと401。admin-tokenをmember-tokenに変えると403",
      done: (entries) => got(entries, [401, 403]),
    },
    {
      id: "body",
      title: "作成の例の本文を書き換えて、400と422を出す",
      hint: "カンマを1つ消すと400。emailを「abc」にすると422",
      done: (entries) => got(entries, [400, 422]),
    },
    {
      id: "server",
      title: "404・409・500・503のうち、2つを出す",
      hint: "409は、登録済みのメールアドレスで作成する。503は、メンテナンスを始めてから送る",
      done: (entries) => {
        const set = collected(entries);
        return [404, 409, 500, 503].filter((c) => set.has(c)).length >= 2;
      },
    },
  ],
};
