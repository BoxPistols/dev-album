import { createHandler } from "../engine/router";
import { hasSent, repeated, sent } from "../engine/match";
import type { Lab } from "../engine/types";
import {
  API_HOST,
  JSON_HEADERS,
  NEW_USER,
  USER_ROUTES,
  findUser,
  usersState,
  usersTable,
  type UsersState,
} from "./users";

/** HTTPメソッド: 同じリクエストを2回送って、データの変わり方を比べる */
export const methodsLab: Lab<UsersState> = {
  id: "http-methods",
  title: "同じリクエストを2回送って比べる",
  hint: "例を読み込んで「送信」を2回押します。履歴の右側に、サーバーのデータが何行変わったかが出ます。",
  host: API_HOST,
  omits: [
    "本物のサーバーには、必須の項目が欠けたPUTを断るものもあります。ここでは、欠けた項目がどうなるかを見るために受け取ります。",
  ],
  initial: usersState(),
  handle: createHandler(USER_ROUTES),
  tables: (state) => [usersTable(state.users)],
  examples: [
    {
      id: "post",
      label: "POSTで作成",
      draft: {
        method: "POST",
        target: "/v1/users",
        headers: JSON_HEADERS,
        body: NEW_USER,
      },
    },
    {
      id: "put",
      label: "PUTで全項目",
      draft: {
        method: "PUT",
        target: "/v1/users/42",
        headers: JSON_HEADERS,
        body: `{
  "name": "田中 花子",
  "email": "new@example.com",
  "role": "admin"
}`,
      },
    },
    {
      id: "put-partial",
      label: "PUTでemailだけ",
      draft: {
        method: "PUT",
        target: "/v1/users/42",
        headers: JSON_HEADERS,
        body: `{ "email": "new@example.com" }`,
      },
    },
    {
      id: "patch",
      label: "PATCHでemailだけ",
      draft: {
        method: "PATCH",
        target: "/v1/users/42",
        headers: JSON_HEADERS,
        body: `{ "email": "new@example.com" }`,
      },
    },
    {
      id: "delete",
      label: "DELETEで削除",
      draft: {
        method: "DELETE",
        target: "/v1/users/42",
        headers: "",
        body: "",
      },
    },
  ],
  missions: [
    {
      id: "post-twice",
      title: "同じPOSTを2回送り、2人に増えるのを見る",
      done: (entries) =>
        repeated(entries, { method: "POST", status: 201 }).length > 0,
    },
    {
      id: "put-twice",
      title: "同じPUTを2回送り、2回目は「変化なし」になるのを見る",
      done: (entries) =>
        repeated(entries, { method: "PUT" }).some(
          ([, second]) =>
            second.response.status === 200 &&
            JSON.stringify(second.before.users) ===
              JSON.stringify(second.after.users),
        ),
    },
    {
      id: "lost-fields",
      title: "PUTとPATCHでemailだけを送り、nameの残り方を比べる",
      hint: "PUTのあとは「はじめの状態に戻す」を押してから、PATCHを送る",
      done: (entries) =>
        sent(entries, { method: "PUT", status: 200 }).some((e) => {
          const id = e.request.path.split("/").pop() ?? "";
          return (
            findUser(e.before, id)?.name !== null &&
            findUser(e.after, id)?.name === null
          );
        }) && hasSent(entries, { method: "PATCH", status: 200 }),
    },
    {
      id: "delete-twice",
      title: "同じDELETEを2回送り、番号が変わってもデータは同じなのを見る",
      hint: "1回目は204、2回目は404。データの行数は、どちらのあとも同じ",
      done: (entries) =>
        repeated(entries, { method: "DELETE" }).some(
          ([first, second]) =>
            first.response.status === 204 && second.response.status === 404,
        ),
    },
  ],
};
