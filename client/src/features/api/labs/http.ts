import { createHandler } from "../engine/router";
import { hasSent } from "../engine/match";
import type { Lab } from "../engine/types";
import {
  ACCEPT_JSON,
  API_HOST,
  JSON_HEADERS,
  NEW_USER,
  USER_ROUTES,
  usersState,
  usersTable,
  type UsersState,
} from "./users";

/** HTTPの基礎: 1往復を送って、生のメッセージを読む */
export const httpLab: Lab<UsersState> = {
  id: "http",
  title: "リクエストを1つ送って、返事を読む",
  hint: "「例を読み込む」から1つ選んで「送信」を押すと、模擬サーバーの返事が出ます。パスやヘッダーを書き換えて送ると、返事が変わります。",
  host: API_HOST,
  omits: [
    "Hostヘッダーは、送る側のソフトが自動で付けるものとして足しています。",
  ],
  initial: usersState(),
  handle: createHandler(USER_ROUTES),
  tables: (state) => [usersTable(state.users)],
  examples: [
    {
      id: "get-one",
      label: "ユーザー42を取得",
      draft: {
        method: "GET",
        target: "/v1/users/42",
        headers: ACCEPT_JSON,
        body: "",
      },
    },
    {
      id: "create",
      label: "ユーザーを作成",
      draft: {
        method: "POST",
        target: "/v1/users",
        headers: `${JSON_HEADERS}\n${ACCEPT_JSON}`,
        body: NEW_USER,
      },
    },
    {
      id: "missing",
      label: "いないユーザー",
      draft: {
        method: "GET",
        target: "/v1/users/999",
        headers: ACCEPT_JSON,
        body: "",
      },
    },
  ],
  missions: [
    {
      id: "read",
      title: "ユーザー42を取得して、1行目に200が返るのを見る",
      done: (entries) =>
        hasSent(entries, {
          method: "GET",
          path: /^\/v1\/users\/42$/,
          status: 200,
        }),
    },
    {
      id: "create",
      title: "ユーザーを作成して、Locationに新しい番号が入るのを見る",
      hint: "例の「ユーザーを作成」を送る",
      done: (entries) => hasSent(entries, { method: "POST", status: 201 }),
    },
    {
      id: "no-type",
      title: "作成の例からContent-Typeの行を消して送り、断られるのを見る",
      hint: "ヘッダーの欄の1行目を消して「送信」を押す",
      done: (entries) => hasSent(entries, { method: "POST", status: 415 }),
    },
    {
      id: "find-id",
      title: "パスの番号を書き換えて、404を200にする",
      hint: "例の「いないユーザー」を送ったあと、下の表にある番号に変える",
      done: (entries) => {
        const missing = entries.findIndex(
          (e) => e.kind === "exchange" && e.response.status === 404,
        );
        return (
          missing !== -1 &&
          hasSent(entries.slice(missing + 1), {
            method: "GET",
            path: /^\/v1\/users\/\d+$/,
            status: 200,
          })
        );
      },
    },
  ],
};
