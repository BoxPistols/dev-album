import type { HttpResponse } from "../engine/http";
import { isObject, parseJson } from "../engine/json";
import { json, problem, readBody } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { hasSent, sent } from "../engine/match";
import { exchangesOf } from "../engine/session";
import type { BaseState, Lab, Reply } from "../engine/types";
import {
  API_HOST,
  JSON_HEADERS,
  START,
  isEmail,
  type FieldError,
} from "./users";

interface State extends BaseState {
  /** エラーの形を、すべてproblem+jsonに揃えてある */
  unified: boolean;
}

type Ctx = Context<State>;

const PROBLEMS = "https://api.example.com/problems";

const html = (status: number, body: string): HttpResponse => ({
  status,
  headers: [{ name: "Content-Type", value: "text/html; charset=utf-8" }],
  body,
});

function check(body: Record<string, unknown>): FieldError[] {
  const errors: FieldError[] = [];
  if (typeof body.name !== "string" || body.name === "") {
    errors.push({
      field: "name",
      code: "REQUIRED",
      message: "名前は必須です。",
    });
  }
  if (!isEmail(body.email)) {
    errors.push({
      field: "email",
      code: "INVALID_FORMAT",
      message: "メールアドレスの形式が正しくありません。",
    });
  }
  if (typeof body.password !== "string" || body.password.length < 8) {
    errors.push({
      field: "password",
      code: "TOO_SHORT",
      message: "パスワードは8文字以上で入力してください。",
    });
  }
  return errors;
}

const createUser = ({ state, request }: Ctx): Reply<State> => {
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const errors = check(body.value);
  if (errors.length === 0) {
    return {
      response: json(201, { id: 43, name: body.value.name }, [
        ["Location", "/v1/users/43"],
      ]),
      state,
      note: "3つの項目が決まりに合っていた（この演習では、データは保存しない）",
    };
  }
  return state.unified
    ? {
        response: problem(422, `${errors.length}つの項目を直すと送れます`, {
          type: `${PROBLEMS}/validation-error`,
          title: "入力内容に誤りがあります",
          extra: { code: "VALIDATION_ERROR", errors },
        }),
        state,
        note: `誤りのある${errors.length}項目を、まとめて返した`,
      }
    : {
        response: json(400, { error: errors[0].message }),
        state,
        note: "最初に見つけた誤りだけを、errorというキーで返した",
      };
};

const getOrder = ({ state, params }: Ctx): Reply<State> =>
  state.unified
    ? {
        response: problem(404, `注文${params.id}は存在しません`, {
          type: `${PROBLEMS}/order-not-found`,
          title: "注文が見つかりません",
          extra: { instance: `/v1/orders/${params.id}` },
        }),
        state,
        note: "無い注文だったことを、ほかのエラーと同じ形で返した",
      }
    : {
        response: json(404, { msg: "not found" }),
        state,
        note: "無い注文だったことを、msgというキーで返した",
      };

const getReport = ({ state }: Ctx): Reply<State> =>
  state.unified
    ? {
        response: problem(
          500,
          "時間を置いても続くときは、traceIdを添えて問い合わせてください",
          { extra: { code: "INTERNAL_ERROR", traceId: "a1b2c3d4-5e6f" } },
        ),
        state,
        note: "詳しい原因はログにだけ残し、外には調べるための番号だけを返した",
      }
    : {
        response: html(
          500,
          `<h1>Internal Server Error</h1>
<pre>DatabaseError: relation "monthly_report" does not exist
    at /srv/app/src/report.js:42:11</pre>`,
        ),
        state,
        note: "表の名前やファイルの場所が、そのまま外に出てしまった",
      };

/** 画面の側の、problem+jsonを前提にした共通のエラー処理 */
function readError(response: HttpResponse): { ok: boolean; text: string } {
  if (response.status < 400) {
    return { ok: true, text: "成功したので、エラーは表示しない" };
  }
  const parsed = parseJson(response.body);
  if (!parsed.ok) {
    return { ok: false, text: "JSONとして読めない（SyntaxErrorになる）" };
  }
  const body = isObject(parsed.value) ? parsed.value : {};
  return typeof body.title === "string"
    ? { ok: true, text: body.title }
    : { ok: false, text: "undefined" };
}

const NG_BODY = `{
  "name": "",
  "email": "hanako",
  "password": "abc"
}`;

/** エラーレスポンス: 形が揃っているかどうかで、受け取る画面がどう変わるか */
export const errorsLab: Lab<State> = {
  id: "error-handling",
  title: "3種類の失敗を送って、エラーの形を見比べる",
  hint: "例の3つを順に送り、「画面の側のコード」がエラーを表示できるかを見ます。次に「エラーの形を揃える」を押して、同じ3つを送ります。",
  host: API_HOST,
  omits: ["この演習のサーバーは、送られたユーザーを保存しません。"],
  initial: { now: START, unified: false },
  handle: createHandler([
    { path: "/v1/users", on: { POST: createUser } },
    { path: "/v1/orders/{id}", on: { GET: getOrder } },
    { path: "/v1/reports", on: { GET: getReport } },
  ]),
  tables: (state) => [
    {
      title: "サーバーの設定",
      columns: ["設定", "いまの値"],
      rows: [
        {
          key: "shape",
          cells: [
            "エラーの形",
            state.unified ? "problem+jsonに揃えた" : "処理ごとにばらばら",
          ],
        },
      ],
      empty: "",
    },
  ],
  examples: [
    {
      id: "invalid",
      label: "3項目とも誤り",
      draft: {
        method: "POST",
        target: "/v1/users",
        headers: JSON_HEADERS,
        body: NG_BODY,
      },
    },
    {
      id: "missing",
      label: "無い注文",
      draft: { method: "GET", target: "/v1/orders/9", headers: "", body: "" },
    },
    {
      id: "crash",
      label: "サーバーの故障",
      draft: { method: "GET", target: "/v1/reports", headers: "", body: "" },
    },
  ],
  events: [
    {
      id: "unify",
      label: "エラーの形を揃える・戻す",
      run: (state) => ({
        state: { ...state, unified: !state.unified },
        note: state.unified
          ? "処理ごとにばらばらの形へ戻した"
          : "すべての処理が、problem+jsonの形で返すようにした",
      }),
    },
  ],
  reader: {
    title: "画面の側のコード",
    code: `if (!res.ok) {
  const problem = await res.json();
  showMessage(problem.title);
}`,
    read: readError,
  },
  missions: [
    {
      id: "scattered",
      title: "揃える前に、例の3つを全部送る",
      done: (entries) =>
        ["invalid", "missing", "crash"].every((id) =>
          exchangesOf(entries).some(
            (e) => e.exampleId === id && !e.before.unified,
          ),
        ),
    },
    {
      id: "unified",
      title: "形を揃えて同じ3つを送り、画面に題が出るのを見る",
      done: (entries) =>
        ["invalid", "missing", "crash"].every((id) =>
          exchangesOf(entries).some(
            (e) =>
              e.exampleId === id &&
              e.before.unified &&
              e.response.status >= 400 &&
              readError(e.response).ok,
          ),
        ),
    },
    {
      id: "fix",
      title: "errorsに出た項目を直して、201を受け取る",
      hint: "本文の3つの値を、messageのとおりに書き換える",
      done: (entries) =>
        sent(entries, { method: "POST", status: 422 }).length > 0 &&
        hasSent(entries, { method: "POST", status: 201 }),
    },
  ],
};
