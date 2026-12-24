import { json, problem } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { hasSent, sent } from "../engine/match";
import { exchangesOf } from "../engine/session";
import type { BaseState, Lab, Reply } from "../engine/types";
import {
  API_HOST,
  JSON_HEADERS,
  START,
  createUser,
  deleteUser,
  getUser,
  listUsers,
  notFound,
  patchUser,
  replaceUser,
  usersState,
  usersTable,
  type UsersState,
} from "./users";

/** RESTの設計思想: URLは同じまま、メソッドだけで操作を変える */
export const uniformLab: Lab<UsersState> = {
  id: "rest-uniform",
  title: "同じURLに、違うメソッドを送る",
  hint: "/users/41というURLは変えずに、メソッドだけを変えて送ります。下の表で、データがどう変わったかを見比べます。",
  host: API_HOST,
  omits: [
    "本物のサーバーは、書き換えや削除の前に、送った人の権限を確かめます。",
  ],
  initial: usersState(),
  handle: createHandler([
    { path: "/users", on: { GET: listUsers, POST: createUser } },
    {
      path: "/users/{id}",
      on: {
        GET: getUser,
        PUT: replaceUser,
        PATCH: patchUser,
        DELETE: deleteUser,
      },
    },
  ]),
  tables: (state) => [usersTable(state.users)],
  examples: [
    {
      id: "get",
      label: "GETで取得",
      draft: { method: "GET", target: "/users/41", headers: "", body: "" },
    },
    {
      id: "put",
      label: "PUTで更新",
      draft: {
        method: "PUT",
        target: "/users/41",
        headers: JSON_HEADERS,
        body: `{
  "name": "佐藤 太郎",
  "email": "taro.sato@example.com",
  "role": "admin"
}`,
      },
    },
    {
      id: "delete",
      label: "DELETEで削除",
      draft: { method: "DELETE", target: "/users/41", headers: "", body: "" },
    },
    {
      id: "rpc",
      label: "RPC風のURL",
      draft: {
        method: "GET",
        target: "/getUser?id=41",
        headers: "",
        body: "",
      },
    },
  ],
  missions: [
    {
      id: "three",
      title: "/users/41に、GET・PUT・DELETEの3つを送る",
      hint: "消したあとは「はじめの状態に戻す」で元に戻せる",
      done: (entries) =>
        (["GET", "PUT", "DELETE"] as const).every((method) =>
          hasSent(entries, { method, path: /^\/users\/41$/ }),
        ),
    },
    {
      id: "rpc",
      title: "RPC風のURLを送り、REST風のURLに書き直して200を受け取る",
      hint: "動詞のgetUserをやめて、/users/番号の形にする",
      done: (entries) => {
        const first = entries.findIndex(
          (e) =>
            e.kind === "exchange" &&
            /getuser/i.test(e.request.target) &&
            e.response.status === 404,
        );
        return (
          first !== -1 &&
          hasSent(entries.slice(first + 1), {
            method: "GET",
            path: /^\/users\/\d+$/,
            status: 200,
          })
        );
      },
    },
  ],
};

type OrderStatus = "pending" | "paid" | "cancelled";

interface OrderState extends BaseState {
  status: OrderStatus;
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "支払い待ち",
  paid: "支払い済み",
  cancelled: "キャンセル済み",
};

/** 注文の状態に合わせて、次にできる操作のリンクだけを載せる */
const orderBody = (status: OrderStatus) => ({
  id: 1001,
  status,
  total: 4800,
  _links: {
    self: { href: "/orders/1001" },
    ...(status === "pending"
      ? {
          cancel: { href: "/orders/1001/cancel", method: "POST" },
          pay: { href: "/orders/1001/payment", method: "POST" },
        }
      : {}),
    ...(status === "paid" ? { receipt: { href: "/orders/1001/receipt" } } : {}),
  },
});

const forOrder =
  (run: (state: OrderState) => Reply<OrderState>) =>
  ({ state, params, request }: Context<OrderState>) =>
    params.id === "1001" ? run(state) : notFound(state, request);

const conflict = (state: OrderState): Reply<OrderState> => ({
  response: problem(
    409,
    `この注文は${STATUS_LABEL[state.status]}なので、その操作はできません`,
  ),
  state,
  note: "いまの状態ではできない操作なので、注文を変えずに断った",
});

const moveTo =
  (next: OrderStatus) =>
  (state: OrderState): Reply<OrderState> =>
    state.status === "pending"
      ? {
          response: json(200, orderBody(next)),
          state: { ...state, status: next },
          note: `注文を「${STATUS_LABEL[next]}」に変えた`,
        }
      : conflict(state);

/** RESTの設計思想: 返ってきたリンクをたどる（HATEOAS） */
export const linksLab: Lab<OrderState> = {
  id: "rest-links",
  title: "返ってきたリンクをたどる",
  hint: "まず注文を取得して、本文の_linksを読みます。そこに書いてあるhrefとmethodを、そのまま次のリクエストに使います。",
  host: API_HOST,
  omits: ["支払いの金額やカードの確認は省いています。"],
  initial: { now: START, status: "pending" },
  handle: createHandler([
    {
      path: "/orders/{id}",
      on: {
        GET: forOrder((state) => ({
          response: json(200, orderBody(state.status)),
          state,
          note: `注文は「${STATUS_LABEL[state.status]}」なので、いまできる操作のリンクだけを載せた`,
        })),
      },
    },
    { path: "/orders/{id}/payment", on: { POST: forOrder(moveTo("paid")) } },
    {
      path: "/orders/{id}/cancel",
      on: { POST: forOrder(moveTo("cancelled")) },
    },
    {
      path: "/orders/{id}/receipt",
      on: {
        GET: forOrder((state) =>
          state.status === "paid"
            ? {
                response: json(200, {
                  orderId: 1001,
                  total: 4800,
                  _links: { order: { href: "/orders/1001" } },
                }),
                state,
                note: "支払い済みの注文の領収書を返した",
              }
            : conflict(state),
        ),
      },
    },
  ]),
  tables: (state) => [
    {
      title: "サーバーが持っている注文",
      columns: ["id", "status", "total"],
      rows: [{ key: "1001", cells: ["1001", state.status, "4800"] }],
      empty: "注文が無い",
    },
  ],
  examples: [
    {
      id: "get",
      label: "注文を取得",
      draft: { method: "GET", target: "/orders/1001", headers: "", body: "" },
    },
  ],
  missions: [
    {
      id: "links",
      title: "注文を取得して、_linksにcancelとpayがあるのを見る",
      done: (entries) =>
        sent(entries, { method: "GET", path: /^\/orders\/1001$/ }).some((e) =>
          e.response.body.includes('"pay"'),
        ),
    },
    {
      id: "pay",
      title: "payのhrefとmethodを使って、支払いを済ませる",
      hint: "メソッドをPOSTに、パスをpayのhrefの値に書き換える",
      done: (entries) =>
        hasSent(entries, { method: "POST", path: /payment$/, status: 200 }),
    },
    {
      id: "changed",
      title: "もう一度注文を取得して、リンクが入れ替わったのを見る",
      hint: "「前との違い」のタブを開くと、変わった行に印が付く",
      done: (entries) =>
        exchangesOf(entries).some(
          (e) =>
            e.request.method === "GET" &&
            e.request.path === "/orders/1001" &&
            e.response.body.includes('"receipt"'),
        ),
    },
  ],
};
