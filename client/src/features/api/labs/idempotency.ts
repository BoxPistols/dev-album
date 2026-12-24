import { getHeader, withHeader, type HttpResponse } from "../engine/http";
import { toJson } from "../engine/json";
import { json, problem, readBody } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { repeated, sent } from "../engine/match";
import { exchangesOf, passTime } from "../engine/session";
import type { BaseState, Lab, Reply } from "../engine/types";
import { API_HOST, JSON_HEADERS, START } from "./users";

interface Order {
  id: number;
  itemId: number;
  quantity: number;
}

interface SavedReply {
  /** 本文。同じキーで違う内容が来たことを見分けるのに使う */
  body: string;
  response: HttpResponse;
  orderId: number;
  expiresAt: number;
}

interface State extends BaseState {
  orders: Order[];
  nextId: number;
  keys: Record<string, SavedReply>;
}

const DAY = 24 * 60 * 60;

/** 値を二重引用符で囲む書き方（IETFのドラフトの形）と、囲まない書き方の両方を受け取る */
const readKey = (value: string | undefined) =>
  value?.trim().replace(/^"(.*)"$/, "$1") || null;

const place = ({ request, state }: Context<State>): Reply<State> => {
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const { item_id: itemId, quantity } = body.value;
  if (
    typeof itemId !== "number" ||
    typeof quantity !== "number" ||
    quantity < 1
  ) {
    return {
      response: problem(422, "item_idと、1以上のquantityを数値で送ります"),
      state,
      note: "値の決まりに合わないので、注文を作らなかった",
    };
  }

  const key = readKey(getHeader(request, "idempotency-key"));
  const saved = key ? state.keys[key] : undefined;
  if (saved && saved.expiresAt > state.now) {
    if (saved.body !== toJson(body.value)) {
      return {
        response: problem(
          422,
          "このIdempotency-Keyは、違う内容の注文で使われています",
        ),
        state,
        note: "キーは覚えていたが、本文が前と違うので、どちらが正しいか決めずに断った",
      };
    }
    return {
      response: saved.response,
      state,
      note: `キーを覚えていたので、注文は作らず、保存しておいた返事（注文${saved.orderId}）をもう一度返した`,
    };
  }

  const order: Order = { id: state.nextId, itemId, quantity };
  const response = json(201, { id: order.id, item_id: itemId, quantity }, [
    ["Location", `/v1/orders/${order.id}`],
  ]);
  const next: State = {
    ...state,
    orders: [...state.orders, order],
    nextId: order.id + 1,
  };
  if (!key) {
    return {
      response,
      state: next,
      note: `注文${order.id}を作った。キーが無いので、同じ注文の再送かどうかは見分けていない`,
    };
  }
  return {
    response,
    state: {
      ...next,
      keys: {
        ...state.keys,
        [key]: {
          body: toJson(body.value),
          response,
          orderId: order.id,
          expiresAt: state.now + DAY,
        },
      },
    },
    note: `注文${order.id}を作り、キーと返事を24時間保存した`,
  };
};

const ORDER = `{
  "item_id": 42,
  "quantity": 1
}`;

const KEY = "9f1c2a7e-order-1";

const orderCount = (state: State) => state.orders.length;

/** 冪等性: 返事が届かなかった注文を、もう一度送る */
export const idempotencyLab: Lab<State> = {
  id: "idempotency",
  title: "返事が届かなかった注文を、もう一度送る",
  hint: "「次の返事を途中で失わせる」に印を付けて送ると、注文は作られたのに、返事だけが届かない状態になります。そのあと同じ注文をもう一度送ります。",
  host: API_HOST,
  omits: [
    "処理の途中に同じキーが届いたときの409は、このサーバーでは起きません。1つずつ順に処理するためです。",
    "注文に使うキーは、本物ではUUIDのような、ほかと重ならない値にします。",
  ],
  initial: { now: START, orders: [], nextId: 1, keys: {} },
  handle: createHandler([
    {
      path: "/v1/orders",
      on: {
        GET: ({ state }) => ({
          response: json(200, state.orders),
          state,
          note: `注文の一覧（${state.orders.length}件）を返した`,
        }),
        POST: place,
      },
    },
  ]),
  tables: (state) => [
    {
      title: "サーバーが持っている注文",
      columns: ["id", "item_id", "quantity"],
      rows: state.orders.map((o) => ({
        key: String(o.id),
        cells: [String(o.id), String(o.itemId), String(o.quantity)],
      })),
      empty: "まだ注文は無い",
    },
    {
      title: "覚えているキー",
      columns: ["キー", "返す注文", "残り時間"],
      rows: Object.entries(state.keys)
        .filter(([, saved]) => saved.expiresAt > state.now)
        .map(([key, saved]) => ({
          key,
          cells: [
            key,
            String(saved.orderId),
            `${Math.ceil((saved.expiresAt - state.now) / 3600)}時間`,
          ],
        })),
      empty: "まだキーは無い",
    },
  ],
  examples: [
    {
      id: "no-key",
      label: "キー無しで注文",
      draft: {
        method: "POST",
        target: "/v1/orders",
        headers: JSON_HEADERS,
        body: ORDER,
      },
    },
    {
      id: "with-key",
      label: "キー付きで注文",
      draft: {
        method: "POST",
        target: "/v1/orders",
        headers: `${JSON_HEADERS}\nIdempotency-Key: ${KEY}`,
        body: ORDER,
      },
    },
  ],
  tools: [
    {
      id: "new-key",
      label: "新しいキーに替える",
      apply: (draft, entries) => ({
        ...draft,
        headers: withHeader(
          draft.headers,
          "Idempotency-Key",
          `9f1c2a7e-order-${exchangesOf(entries).length + 2}`,
        ),
      }),
      unavailable: "",
    },
  ],
  events: [passTime("day", "24時間", DAY)],
  canLose: true,
  showClock: true,
  missions: [
    {
      id: "double",
      title: "キー無しの注文の返事を失わせ、もう一度送って、2件になるのを見る",
      done: (entries) =>
        repeated(entries, { method: "POST" }).some(
          ([first, second]) =>
            first.lost &&
            !getHeader(first.request, "idempotency-key") &&
            orderCount(second.after) > orderCount(first.after),
        ),
    },
    {
      id: "safe",
      title: "キー付きで同じことをして、1件のままなのを見る",
      hint: "「はじめの状態に戻す」を押してから、キー付きの例で試すと見やすい",
      done: (entries) =>
        repeated(entries, { method: "POST" }).some(
          ([first, second]) =>
            first.lost &&
            getHeader(first.request, "idempotency-key") !== undefined &&
            second.response.status === 201 &&
            orderCount(second.after) === orderCount(second.before),
        ),
    },
    {
      id: "mismatch",
      title: "同じキーのまま数量を変えて送り、422で断られるのを見る",
      done: (entries) =>
        sent(entries, { method: "POST", status: 422 }).some((e) => {
          const key = readKey(getHeader(e.request, "idempotency-key"));
          return key !== null && key in e.before.keys;
        }),
    },
  ],
};
