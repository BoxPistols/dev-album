import type { JsonObject, JsonValue } from "../engine/json";
import { json, readBody } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { hasSent, sent } from "../engine/match";
import type { BaseState, Lab, Reply } from "../engine/types";
import {
  API_HOST,
  JSON_HEADERS,
  START,
  isEmail,
  validationProblem,
  type FieldError,
} from "./users";

interface Profile {
  name: string;
  email: string;
  role: string;
}

interface State extends BaseState {
  /** trueなら、スキーマにある項目だけを取り出してから保存する */
  allowList: boolean;
  profile: Profile;
  /** 作成できたユーザーの数。検証を通ったかどうかを表で見せる */
  created: { id: number; email: string; role: string }[];
}

type Ctx = Context<State>;

type Rule = (
  value: JsonValue | undefined,
) => { code: string; message: string } | null;

const length = (value: string) => [...value].length;

/** 本文のZodのスキーマと同じ決まりを、項目ごとの関数で書いたもの */
const RULES: Record<string, Rule> = {
  email: (value) =>
    value === undefined
      ? { code: "required", message: "メールアドレスは必須です" }
      : isEmail(value)
        ? null
        : {
            code: "invalid_format",
            message: "メールアドレスの形式が正しくありません",
          },
  password: (value) =>
    value === undefined
      ? { code: "required", message: "パスワードは必須です" }
      : typeof value !== "string"
        ? { code: "invalid_type", message: "パスワードは文字列で送ります" }
        : length(value) < 8
          ? {
              code: "too_short",
              message: "パスワードは8文字以上で入力してください",
            }
          : length(value) > 72
            ? {
                code: "too_long",
                message: "パスワードは72文字以下で入力してください",
              }
            : null,
  name: (value) =>
    value === undefined
      ? { code: "required", message: "名前は必須です" }
      : typeof value !== "string"
        ? { code: "invalid_type", message: "名前は文字列で送ります" }
        : length(value) < 1 || length(value) > 50
          ? { code: "invalid_length", message: "名前は1〜50文字にします" }
          : null,
  role: (value) =>
    value === undefined || value === "member" || value === "admin"
      ? null
      : {
          code: "invalid_enum",
          message: "roleはmemberまたはadminのいずれかです",
        },
  age: (value) =>
    value === undefined
      ? null
      : typeof value !== "number" || !Number.isInteger(value)
        ? { code: "invalid_type", message: "ageは整数で送ります" }
        : value < 0 || value > 120
          ? { code: "out_of_range", message: "ageは0〜120の範囲にします" }
          : null,
};

export const validateNewUser = (body: JsonObject): FieldError[] =>
  Object.entries(RULES).flatMap(([field, rule]) => {
    const problem = rule(body[field]);
    return problem ? [{ field, ...problem }] : [];
  });

const create = ({ state, request }: Ctx): Reply<State> => {
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const errors = validateNewUser(body.value);
  if (errors.length > 0) {
    return {
      response: validationProblem(errors),
      state,
      note: `検証で${errors.length}項目が引っかかったので、保存の処理には渡さなかった`,
    };
  }
  const user = {
    id: 43 + state.created.length,
    email: String(body.value.email),
    role: String(body.value.role ?? "member"),
  };
  return {
    response: json(201, user, [["Location", `/v1/users/${user.id}`]]),
    state: { ...state, created: [...state.created, user] },
    note: "すべての項目が決まりに合っていたので、保存した。パスワードは応答に含めない",
  };
};

const updateMe = ({ state, request }: Ctx): Reply<State> => {
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const allowed = state.allowList ? ["name", "email"] : Object.keys(body.value);
  const profile: Profile = { ...state.profile };
  for (const key of allowed) {
    const value = body.value[key];
    if (Object.hasOwn(profile, key) && typeof value === "string") {
      profile[key as keyof Profile] = value;
    }
  }
  const ignored = Object.keys(body.value).filter((k) => !allowed.includes(k));
  return {
    response: json(200, profile),
    state: { ...state, profile },
    note: state.allowList
      ? ignored.length > 0
        ? `許可した項目だけを取り出し、${ignored.join("・")}は使わなかった`
        : "許可した項目だけを取り出して保存した"
      : "届いた本文を、そのまま保存した",
  };
};

/** バリデーション: 検証を通す・送ってはいけない項目を紛れ込ませる */
export const validationLab: Lab<State> = {
  id: "validation",
  title: "検証に引っかかる本文を直して、通す",
  hint: "errorsに並んだ項目を1つずつ直して送ります。次の例では、画面には無い項目（role）を本文に足して送り、サーバーの作りで結果がどう変わるかを見ます。",
  host: API_HOST,
  omits: [
    "検証の決まりは、下のZodのスキーマと同じ内容を、この演習用に書き直したものです。メールアドレスは「@」と「.」の位置だけを見ます。",
    "プロフィールの更新では、文字列かどうかだけを確かめています。",
  ],
  initial: {
    now: START,
    allowList: false,
    profile: { name: "田中 花子", email: "hanako@example.com", role: "member" },
    created: [],
  },
  handle: createHandler([
    { path: "/v1/users", on: { POST: create } },
    {
      path: "/v1/me",
      on: {
        GET: ({ state }) => ({
          response: json(200, state.profile),
          state,
          note: "自分のプロフィールを返した",
        }),
        PATCH: updateMe,
      },
    },
  ]),
  tables: (state) => [
    {
      title: "保存されているデータ",
      columns: ["誰", "email", "role"],
      rows: [
        {
          key: "me",
          cells: ["自分（42番）", state.profile.email, state.profile.role],
        },
        ...state.created.map((u) => ({
          key: String(u.id),
          cells: [`${u.id}番`, u.email, u.role],
        })),
      ],
      empty: "",
    },
    {
      title: "サーバーの作り",
      columns: ["プロフィールの保存のしかた"],
      rows: [
        {
          key: "mode",
          cells: [
            state.allowList
              ? "許可した項目（name・email）だけを保存する"
              : "届いた本文をそのまま保存する",
          ],
        },
      ],
      empty: "",
    },
  ],
  examples: [
    {
      id: "broken",
      label: "誤りの多い新規登録",
      draft: {
        method: "POST",
        target: "/v1/users",
        headers: JSON_HEADERS,
        body: `{
  "email": "hanako",
  "password": "abc",
  "name": "田中 花子",
  "role": "superuser",
  "age": -5
}`,
      },
    },
    {
      id: "mass",
      label: "roleを紛れ込ませた更新",
      draft: {
        method: "PATCH",
        target: "/v1/me",
        headers: JSON_HEADERS,
        body: `{
  "name": "田中 花子",
  "role": "admin"
}`,
      },
    },
  ],
  events: [
    {
      id: "allow",
      label: "保存のしかたを切り替える",
      run: (state) => ({
        state: { ...state, allowList: !state.allowList },
        note: state.allowList
          ? "届いた本文を、そのまま保存する作りに戻した"
          : "許可した項目だけを保存する作りに変えた",
      }),
    },
  ],
  missions: [
    {
      id: "errors",
      title: "誤りの多い例を送り、errorsに4項目がまとめて並ぶのを見る",
      done: (entries) =>
        sent(entries, { method: "POST", status: 422 }).some(
          (e) => (e.response.body.match(/"field"/g) ?? []).length >= 4,
        ),
    },
    {
      id: "pass",
      title: "errorsのmessageを読みながら直して、201を受け取る",
      done: (entries) => hasSent(entries, { method: "POST", status: 201 }),
    },
    {
      id: "mass",
      title: "更新の例を送り、自分のroleがadminに変わってしまうのを見る",
      done: (entries) =>
        sent(entries, { method: "PATCH", status: 200 }).some(
          (e) =>
            e.before.profile.role === "member" &&
            e.after.profile.role === "admin",
        ),
    },
    {
      id: "allow",
      title: "保存のしかたを切り替えて、同じ本文でもroleが変わらないのを見る",
      hint: "「はじめの状態に戻す」でroleを戻し、「保存のしかたを切り替える」を押してから送る",
      done: (entries) =>
        sent(entries, { method: "PATCH", status: 200 }).some(
          (e) =>
            e.before.allowList &&
            e.request.body.includes('"role"') &&
            e.before.profile.role === e.after.profile.role,
        ),
    },
  ],
};
