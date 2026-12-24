import {
  getHeader,
  toHttpDate,
  type HttpRequest,
  type HttpResponse,
} from "../engine/http";
import { isObject, parseJson } from "../engine/json";
import { json, problem } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { hasSent, sent } from "../engine/match";
import { exchangesOf, passTime } from "../engine/session";
import type { BaseState, Lab, Reply } from "../engine/types";
import { API_HOST } from "./users";

type State = BaseState;
type Ctx = Context<State>;

const DAY = 24 * 60 * 60;
const START = Date.parse("2026-01-30T09:00:00Z") / 1000;
/** v1を非推奨にした日時と、止める日時 */
const DEPRECATED_AT = Date.parse("2025-07-01T00:00:00Z") / 1000;
const SUNSET_AT = Date.parse("2026-01-31T23:59:59Z") / 1000;

const V1_NOTICE: [string, string][] = [
  ["Deprecation", `@${DEPRECATED_AT}`],
  ["Sunset", toHttpDate(SUNSET_AT)],
  ["Link", '<https://api.example.com/v2/users/42>; rel="successor-version"'],
];

const v1 = (state: State): Reply<State> =>
  state.now > SUNSET_AT
    ? {
        response: problem(
          410,
          "v1は終了しました。/v2/users/42を使ってください",
        ),
        state,
        note: "Sunsetに書いた日時を過ぎたので、v1はもう応じない",
      }
    : {
        response: json(200, { id: 42, name: "田中 花子" }, V1_NOTICE),
        state,
        note: "v1の形で返した。止める日時を、Sunsetヘッダーで知らせている",
      };

const v2 = (state: State): Reply<State> => ({
  response: json(200, {
    id: "usr_42",
    familyName: "田中",
    givenName: "花子",
  }),
  state,
  note: "v2の形で返した。nameが2つに分かれ、idは文字列になっている",
});

const notUser = (state: State, request: HttpRequest): Reply<State> => ({
  response: problem(404, `${request.path}のデータはありません`),
  state,
  note: "この番号のユーザーはいない",
});

const forUser =
  (run: (context: Ctx) => Reply<State>) =>
  (context: Ctx): Reply<State> =>
    context.params.id === "42"
      ? run(context)
      : notUser(context.state, context.request);

/** URLにバージョンが無いときは、Acceptヘッダーから決める */
const byAccept = ({ state, request }: Ctx): Reply<State> => {
  const accept = getHeader(request, "accept") ?? "";
  const version = /application\/vnd\.example\.v(\d+)\+json/.exec(accept)?.[1];
  if (version === "2") return v2(state);
  if (version === undefined || version === "1") {
    const reply = v1(state);
    return {
      ...reply,
      note: version
        ? reply.note
        : `バージョンの指定が無いので、v1として扱った。${reply.note}`,
    };
  }
  return {
    response: problem(406, `バージョン${version}はありません`),
    state,
    note: "知らないバージョンを頼まれたので断った",
  };
};

function readV1(response: HttpResponse): { ok: boolean; text: string } {
  const parsed = parseJson(response.body);
  const user = parsed.ok && isObject(parsed.value) ? parsed.value : {};
  return user.name === undefined
    ? { ok: false, text: "ようこそ、undefinedさん" }
    : { ok: true, text: `ようこそ、${String(user.name)}さん` };
}

const get = (target: string, headers = "Accept: application/json") => ({
  method: "GET" as const,
  target,
  headers,
  body: "",
});

/** バージョニング: 新旧の形と、古いバージョンを止める流れ */
export const versioningLab: Lab<State> = {
  id: "versioning",
  title: "v1用の画面に、v2の返事を渡してみる",
  hint: "画面の側のコードは、v1の形に合わせて書いてあります。v1とv2を送り比べて、画面の表示がどうなるかを見ます。",
  host: API_HOST,
  omits: [
    "v1を止めた日時を過ぎると、このサーバーは410を返します。実際にどう応じるかは、APIごとに違います。",
  ],
  initial: { now: START },
  handle: createHandler([
    { path: "/v1/users/{id}", on: { GET: forUser(({ state }) => v1(state)) } },
    { path: "/v2/users/{id}", on: { GET: forUser(({ state }) => v2(state)) } },
    { path: "/users/{id}", on: { GET: forUser(byAccept) } },
  ]),
  tables: (state) => [
    {
      title: "提供しているバージョン",
      columns: ["バージョン", "状態", "ユーザーの項目"],
      rows: [
        {
          key: "v1",
          cells: [
            "v1",
            state.now > SUNSET_AT
              ? "終了"
              : `非推奨（${toHttpDate(SUNSET_AT).slice(5, 16)}まで）`,
            "id（数値）・name",
          ],
        },
        {
          key: "v2",
          cells: ["v2", "提供中", "id（文字列）・familyName・givenName"],
        },
      ],
      empty: "",
    },
  ],
  examples: [
    { id: "v1", label: "v1で取得", draft: get("/v1/users/42") },
    { id: "v2", label: "v2で取得", draft: get("/v2/users/42") },
    {
      id: "accept",
      label: "ヘッダーでv2を指定",
      draft: get("/users/42", "Accept: application/vnd.example.v2+json"),
    },
  ],
  events: [passTime("days", "2日", 2 * DAY)],
  showClock: true,
  reader: {
    title: "v1に合わせて書いた画面のコード",
    code: `const user = await res.json();
show(\`ようこそ、\${user.name}さん\`);`,
    read: readV1,
  },
  missions: [
    {
      id: "both",
      title: "v1とv2を送り、v2では画面の名前が出なくなるのを見る",
      done: (entries) => {
        const texts = exchangesOf(entries)
          .filter((e) => e.response.status === 200)
          .map((e) => readV1(e.response).ok);
        return texts.includes(true) && texts.includes(false);
      },
    },
    {
      id: "header",
      title: "URLは/users/42のまま、Acceptの数字を変えてv1とv2を切り替える",
      hint: "例の「ヘッダーでv2を指定」を送り、v2をv1に書き換えてもう一度送る",
      done: (entries) => {
        const bodies = sent(entries, {
          path: /^\/users\/42$/,
          status: 200,
        }).map((e) => readV1(e.response).ok);
        return bodies.includes(true) && bodies.includes(false);
      },
    },
    {
      id: "sunset",
      title: "v1のSunsetの日時まで時計を進めて、410を受け取る",
      done: (entries) => hasSent(entries, { status: 410 }),
    },
  ],
};
