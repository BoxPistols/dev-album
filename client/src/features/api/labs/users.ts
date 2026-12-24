// ユーザーの集まり（/v1/users）を扱う処理。いくつかの演習で使い回す

import { toIso, type HttpRequest } from "../engine/http";
import type { JsonObject } from "../engine/json";
import { empty, json, problem, readBody } from "../engine/reply";
import type { Context, Route } from "../engine/router";
import type { BaseState, DataTable, Reply } from "../engine/types";

export const API_HOST = "api.example.com";

/** 教材の例と同じ日時から始める */
export const START = Date.parse("2026-06-20T09:00:00Z") / 1000;

export interface User {
  id: number;
  name: string | null;
  email: string | null;
  role: string | null;
  createdAt: string;
}

export interface UsersState extends BaseState {
  users: User[];
  nextId: number;
}

const SEED: [id: number, name: string, email: string, role: string][] = [
  [41, "佐藤 太郎", "taro@example.com", "admin"],
  [42, "田中 花子", "hanako@example.com", "member"],
];

export const usersState = (): UsersState => ({
  now: START,
  users: SEED.map(([id, name, email, role]) => ({
    id,
    name,
    email,
    role,
    createdAt: "2026-06-01T09:00:00Z",
  })),
  nextId: 43,
});

const shown = (value: string | null) => value ?? "（なし）";

export const usersTable = (users: User[]): DataTable => ({
  title: "サーバーが持っているユーザー",
  columns: ["id", "name", "email", "role"],
  rows: users.map((user) => ({
    key: String(user.id),
    cells: [
      String(user.id),
      shown(user.name),
      shown(user.email),
      shown(user.role),
    ],
  })),
  empty: "1人もいない",
});

export interface FieldError {
  field: string;
  code: string;
  message: string;
}

/** 入力の誤りを、項目ごとにまとめて返す422 */
export const validationProblem = (errors: FieldError[]) =>
  problem(422, `${errors.length}つの項目を直すと送れます`, {
    type: "https://api.example.com/problems/validation-error",
    title: "入力内容に誤りがあります",
    extra: { errors },
  });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: unknown): value is string =>
  typeof value === "string" && EMAIL.test(value);

export function checkUser(body: JsonObject): FieldError[] {
  const errors: FieldError[] = [];
  if (typeof body.name !== "string" || body.name.trim() === "") {
    errors.push({
      field: "name",
      code: "required",
      message: "名前は必須です",
    });
  }
  if (body.email === undefined || body.email === null) {
    errors.push({
      field: "email",
      code: "required",
      message: "メールアドレスは必須です",
    });
  } else if (!isEmail(body.email)) {
    errors.push({
      field: "email",
      code: "invalid_format",
      message: "メールアドレスの形式が正しくありません",
    });
  }
  return errors;
}

const text = (value: unknown): string | null =>
  value === undefined || value === null ? null : String(value);

export const findUser = (state: UsersState, id: string) =>
  state.users.find((user) => String(user.id) === id);

export const notFound = <S extends BaseState>(
  state: S,
  request: HttpRequest,
): Reply<S> => ({
  response: problem(404, `${request.path}のデータはありません`),
  state,
  note: "この番号のデータを探したが、見つからなかった",
});

type Ctx = Context<UsersState>;

export const listUsers = ({ state }: Ctx): Reply<UsersState> => ({
  response: json(200, state.users),
  state,
  note: `ユーザーの一覧（${state.users.length}人）を返した。データは変えていない`,
});

export const getUser = ({ state, params, request }: Ctx): Reply<UsersState> => {
  const user = findUser(state, params.id);
  if (!user) return notFound(state, request);
  return {
    response: json(200, user),
    state,
    note: `${user.id}番のユーザーを返した。データは変えていない`,
  };
};

export const createUser = ({ state, request }: Ctx): Reply<UsersState> => {
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const errors = checkUser(body.value);
  if (errors.length > 0) {
    return {
      response: validationProblem(errors),
      state,
      note: "本文は読めたが、値の決まりに合わない項目があったので、保存しなかった",
    };
  }
  const user: User = {
    id: state.nextId,
    name: text(body.value.name),
    email: text(body.value.email),
    role: text(body.value.role) ?? "member",
    createdAt: toIso(state.now),
  };
  return {
    response: json(201, user, [["Location", `/v1/users/${user.id}`]]),
    state: { ...state, users: [...state.users, user], nextId: user.id + 1 },
    note: `${user.id}番のユーザーを新しく作った`,
  };
};

/** 送られた本文で丸ごと置き換える。無い番号なら、その番号で作る */
export const replaceUser = ({
  state,
  request,
  params,
}: Ctx): Reply<UsersState> => {
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const id = Number(params.id);
  // 「042」や「1e2」は番号の書き方として受け取らない
  if (!/^[1-9]\d{0,8}$/.test(params.id)) return notFound(state, request);
  const old = findUser(state, params.id);
  const user: User = {
    id,
    name: text(body.value.name),
    email: text(body.value.email),
    role: text(body.value.role),
    createdAt: old?.createdAt ?? toIso(state.now),
  };
  const users = old
    ? state.users.map((u) => (u.id === id ? user : u))
    : [...state.users, user];
  return {
    response: old
      ? json(200, user)
      : json(201, user, [["Location", `/v1/users/${id}`]]),
    state: { ...state, users, nextId: Math.max(state.nextId, id + 1) },
    note: old
      ? `${id}番を、送られた本文で丸ごと置き換えた。本文に無い項目は「なし」になる`
      : `${id}番はまだ無かったので、その番号で作った`,
  };
};

const EDITABLE = ["name", "email", "role"] as const;

/** 送られた項目だけを変える。nullを送ると、その項目を消す（RFC 7396の決まり） */
export const patchUser = ({
  state,
  request,
  params,
}: Ctx): Reply<UsersState> => {
  const body = readBody(request, [
    "application/json",
    "application/merge-patch+json",
  ]);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const old = findUser(state, params.id);
  if (!old) return notFound(state, request);
  const changed = EDITABLE.filter((key) => key in body.value);
  const user = { ...old };
  for (const key of changed) user[key] = text(body.value[key]);
  return {
    response: json(200, user),
    state: {
      ...state,
      users: state.users.map((u) => (u.id === old.id ? user : u)),
    },
    note:
      changed.length > 0
        ? `${old.id}番の${changed.join("・")}だけを書き換えた。ほかの項目はそのまま`
        : `${old.id}番に変える項目が無かったので、何も書き換えなかった`,
  };
};

export const deleteUser = ({
  state,
  request,
  params,
}: Ctx): Reply<UsersState> => {
  const user = findUser(state, params.id);
  if (!user) {
    return {
      ...notFound(state, request),
      note: "この番号のユーザーはもう無い。データは変わらない",
    };
  }
  return {
    response: empty(204),
    state: { ...state, users: state.users.filter((u) => u.id !== user.id) },
    note: `${user.id}番のユーザーを消した。返す本文は無い`,
  };
};

export const USER_ROUTES: Route<UsersState>[] = [
  { path: "/v1/users", on: { GET: listUsers, POST: createUser } },
  {
    path: "/v1/users/{id}",
    on: {
      GET: getUser,
      PUT: replaceUser,
      PATCH: patchUser,
      DELETE: deleteUser,
    },
  },
];

export const JSON_HEADERS = "Content-Type: application/json";
export const ACCEPT_JSON = "Accept: application/json";

export const NEW_USER = `{
  "name": "山田 一郎",
  "email": "ichiro@example.com"
}`;
