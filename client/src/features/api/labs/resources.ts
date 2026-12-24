import { json, problem } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { hasSent } from "../engine/match";
import type { BaseState, Lab, Reply } from "../engine/types";
import { API_HOST, START, notFound } from "./users";

interface Member {
  id: number;
  name: string;
  status: "active" | "suspended";
}

interface Order {
  id: number;
  userId: number;
  item: string;
}

interface ShopState extends BaseState {
  users: Member[];
  orders: Order[];
}

const initial: ShopState = {
  now: START,
  users: [
    { id: 41, name: "佐藤 太郎", status: "suspended" },
    { id: 42, name: "田中 花子", status: "active" },
    { id: 43, name: "山田 一郎", status: "active" },
  ],
  orders: [
    { id: 98, userId: 42, item: "ノート" },
    { id: 99, userId: 42, item: "ボールペン" },
    { id: 100, userId: 43, item: "付箋" },
  ],
};

type Ctx = Context<ShopState>;

const listUsers = ({ state, request }: Ctx): Reply<ShopState> => {
  const unknown = [...request.query.keys()].filter((key) => key !== "status");
  if (unknown.length > 0) {
    return {
      response: problem(
        400,
        `「${unknown[0]}」では絞り込めません。使えるのはstatusだけです`,
      ),
      state,
      note: "受け付ける絞り込みの一覧に無い名前だったので、断った",
    };
  }
  const status = request.query.get("status");
  const users = state.users.filter((u) => !status || u.status === status);
  return {
    response: json(200, users),
    state,
    note: status
      ? `一覧を、statusが${status}の人だけに絞った（${users.length}人）`
      : `一覧（${users.length}人）を返した`,
  };
};

const withUser =
  (run: (context: Ctx, user: Member) => Reply<ShopState>) =>
  (context: Ctx): Reply<ShopState> => {
    const user = context.state.users.find(
      (u) => String(u.id) === context.params.id,
    );
    return user ? run(context, user) : notFound(context.state, context.request);
  };

/** リソース指向: 住所を推測して当てる */
export const resourcesLab: Lab<ShopState> = {
  id: "resources",
  title: "住所（URL）を推測して当てる",
  hint: "左上の欄のパスを書き換えて送り、下の表のデータを取り出します。このサーバーのURLは、名詞・複数形・番号・ネストの決まりどおりに付いています。",
  host: API_HOST,
  omits: ["読み取り（GET）だけを受け付ける、小さなサーバーです。"],
  initial,
  handle: createHandler([
    { path: "/users", on: { GET: listUsers } },
    {
      path: "/users/{id}",
      on: {
        GET: withUser(({ state }, user) => ({
          response: json(200, user),
          state,
          note: `${user.id}番のユーザーを返した`,
        })),
      },
    },
    {
      path: "/users/{id}/orders",
      on: {
        GET: withUser(({ state }, user) => {
          const orders = state.orders.filter((o) => o.userId === user.id);
          return {
            response: json(200, orders),
            state,
            note: `${user.id}番のユーザーの注文だけ（${orders.length}件）を返した`,
          };
        }),
      },
    },
    {
      path: "/users/{id}/orders/{orderId}",
      on: {
        GET: withUser(({ state, params, request }, user) => {
          const order = state.orders.find(
            (o) => o.userId === user.id && String(o.id) === params.orderId,
          );
          if (!order) return notFound(state, request);
          return {
            response: json(200, order),
            state,
            note: `${user.id}番のユーザーの、注文${order.id}を返した`,
          };
        }),
      },
    },
  ]),
  tables: (state) => [
    {
      title: "ユーザー",
      columns: ["id", "name", "status"],
      rows: state.users.map((u) => ({
        key: String(u.id),
        cells: [String(u.id), u.name, u.status],
      })),
      empty: "1人もいない",
    },
    {
      title: "注文",
      columns: ["id", "userId", "item"],
      rows: state.orders.map((o) => ({
        key: String(o.id),
        cells: [String(o.id), String(o.userId), o.item],
      })),
      empty: "1件も無い",
    },
  ],
  examples: [
    {
      id: "list",
      label: "ユーザーの一覧",
      draft: { method: "GET", target: "/users", headers: "", body: "" },
    },
    {
      id: "verb",
      label: "動詞の入ったURL",
      draft: { method: "GET", target: "/getUserList", headers: "", body: "" },
    },
    {
      id: "query-id",
      label: "クエリで1人を指す",
      draft: { method: "GET", target: "/users?id=42", headers: "", body: "" },
    },
  ],
  missions: [
    {
      id: "one",
      title: "ユーザー42を、1人だけ取り出す",
      hint: "一覧の住所のあとに「/番号」を足す",
      done: (entries) =>
        hasSent(entries, { path: /^\/users\/42$/, status: 200 }),
    },
    {
      id: "nested",
      title: "ユーザー42の注文だけを取り出す",
      hint: "ユーザー42の住所のあとに、注文の複数形を足す",
      done: (entries) =>
        hasSent(entries, { path: /^\/users\/42\/orders$/, status: 200 }),
    },
    {
      id: "filter",
      title: "一覧を、statusがactiveの人だけに絞る",
      hint: "一覧の住所のあとに「?名前=値」を足す",
      done: (entries) =>
        hasSent(entries, { path: /^\/users\?status=active$/, status: 200 }),
    },
  ],
};
