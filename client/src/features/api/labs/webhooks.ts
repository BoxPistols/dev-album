import { hmacSha256Hex } from "@/features/security/engine/sha256";
import { getHeader, withHeader, type RequestDraft } from "../engine/http";
import { isObject } from "../engine/json";
import { json, problem, readBody } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { sent } from "../engine/match";
import { passTime } from "../engine/session";
import type { BaseState, Lab, Reply } from "../engine/types";
import { JSON_HEADERS } from "./users";

interface State extends BaseState {
  /** 処理したイベントのid */
  seen: string[];
  payments: { eventId: string; orderId: string; amount: number }[];
}

/** 送信側と受信側だけが知っている鍵。演習用の架空の値 */
const SECRET = "whsec_example";
const TOLERANCE = 300;
const START = Date.parse("2026-06-20T09:15:30Z") / 1000;

/** 時刻と本文をつないだ文字列に、鍵を使って付ける印 */
export const sign = (timestamp: string, body: string) =>
  `sha256=${hmacSha256Hex(SECRET, `${timestamp}.${body}`)}`;

const receive = ({ request, state }: Context<State>): Reply<State> => {
  const refuse = (detail: string, note: string): Reply<State> => ({
    response: problem(401, detail),
    state,
    note,
  });
  const timestamp = getHeader(request, "x-webhook-timestamp");
  const signature = getHeader(request, "x-webhook-signature");
  if (!timestamp || !signature) {
    return refuse(
      "署名がありません",
      "署名が無いので、誰が送ったか確かめられず、中身を読まずに断った",
    );
  }
  const age = Math.abs(state.now - Number(timestamp));
  if (!(age <= TOLERANCE)) {
    return refuse(
      "時刻が古すぎます",
      `署名した時刻から${Number.isFinite(age) ? Math.round(age / 60) : "?"}分ずれている。盗んだリクエストの使い回しかもしれないので断った`,
    );
  }
  if (sign(timestamp, request.body) !== signature) {
    return refuse(
      "署名が合いません",
      "同じ鍵で計算し直した署名と違った。鍵を知らない人が送ったか、途中で中身が変わっている",
    );
  }
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const eventId = String(body.value.id ?? "");
  if (state.seen.includes(eventId)) {
    return {
      response: json(200, { received: true }),
      state,
      note: `${eventId}は処理済み。もう一度は処理せず、受け取ったことだけを200で伝えた`,
    };
  }
  const data = isObject(body.value.data) ? body.value.data : {};
  return {
    response: json(200, { received: true }),
    state: {
      ...state,
      seen: [...state.seen, eventId],
      payments: [
        ...state.payments,
        {
          eventId,
          orderId: String(data.order_id ?? ""),
          amount: Number(data.amount ?? 0),
        },
      ],
    },
    note: `署名も時刻も正しいので、${eventId}を処理した`,
  };
};

/** 送信側の操作。いまの時刻と本文から署名を作って、ヘッダーに入れる */
function signDraft(draft: RequestDraft, state: State): RequestDraft {
  const timestamp = String(state.now);
  return {
    ...draft,
    headers: withHeader(
      withHeader(draft.headers, "X-Webhook-Timestamp", timestamp),
      "X-Webhook-Signature",
      sign(timestamp, draft.body.trim()),
    ),
  };
}

const EVENT = `{
  "id": "evt_01HZX8QK3M9P2T",
  "type": "payment.succeeded",
  "data": {
    "order_id": "order_2291",
    "amount": 4800
  }
}`;

/** Webhook: 送信側になって、署名を付けたり、書き換えたりする */
export const webhooksLab: Lab<State> = {
  id: "webhooks",
  title: "決済サービスになったつもりで、通知を送る",
  hint: "あなたは送信側、サーバーは受信側です。「鍵で署名する」を押すと、いまの時刻と本文から作った署名がヘッダーに入ります。署名したあとで中身を変えるとどうなるかを確かめます。",
  host: "app.example.com",
  omits: [
    "署名は、本文と同じHMAC-SHA256で実際に計算しています。鍵は演習用の値で、本物では送信側と受信側のほかには見せません。",
    "2xxが返らなかったときの、送信側の自動の再送は省いています。RFC 9110が401に付けると定めているWWW-Authenticateも省いています。",
  ],
  initial: { now: START, seen: [], payments: [] },
  handle: createHandler([{ path: "/webhooks/payment", on: { POST: receive } }]),
  tables: (state) => [
    {
      title: "受信側が記録した入金",
      columns: ["注文", "金額", "イベントのid"],
      rows: state.payments.map((p) => ({
        key: p.eventId,
        cells: [p.orderId, `${p.amount.toLocaleString("ja-JP")}円`, p.eventId],
      })),
      empty: "まだ入金の記録は無い",
    },
  ],
  examples: [
    {
      id: "plain",
      label: "署名の無い通知",
      draft: {
        method: "POST",
        target: "/webhooks/payment",
        headers: JSON_HEADERS,
        body: EVENT,
      },
    },
  ],
  tools: [
    {
      id: "sign",
      label: "鍵で署名する",
      apply: (draft, _entries, state) => signDraft(draft, state),
      unavailable: "",
    },
  ],
  events: [passTime("ten-minutes", "10分", 600)],
  showClock: true,
  missions: [
    {
      id: "refused",
      title: "署名の無い通知を送り、断られるのを見る",
      done: (entries) =>
        sent(entries, { method: "POST", status: 401 }).some(
          (e) => !getHeader(e.request, "x-webhook-signature"),
        ),
    },
    {
      id: "accepted",
      title: "鍵で署名して送り、入金が1件記録されるのを見る",
      done: (entries) =>
        sent(entries, { method: "POST", status: 200 }).some(
          (e) => e.after.payments.length > e.before.payments.length,
        ),
    },
    {
      id: "tampered",
      title: "署名したあとで金額を書き換えて送り、断られるのを見る",
      hint: "amountの数字だけを変えて、署名し直さずに送る",
      done: (entries) =>
        sent(entries, { method: "POST", status: 401 }).some((e) => {
          const timestamp = getHeader(e.request, "x-webhook-timestamp");
          const signature = getHeader(e.request, "x-webhook-signature");
          return (
            timestamp !== undefined &&
            signature !== undefined &&
            Math.abs(e.before.now - Number(timestamp)) <= TOLERANCE &&
            sign(timestamp, e.request.body) !== signature
          );
        }),
    },
    {
      id: "twice",
      title: "同じ通知を2回送っても、入金が1件のままなのを見る",
      hint: "断られるときは「鍵で署名する」を押し直す",
      done: (entries) =>
        sent(entries, { method: "POST", status: 200 }).some(
          (e) =>
            e.before.payments.length > 0 &&
            e.after.payments.length === e.before.payments.length,
        ),
    },
  ],
};
