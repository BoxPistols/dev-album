import { getHeader, type HttpRequest } from "../engine/http";
import { empty, json, problem, readBody } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { exchangesOf } from "../engine/session";
import type { BaseState, Example, Lab, Mission, Reply } from "../engine/types";
import { API_HOST, JSON_HEADERS, START, notFound } from "./users";

interface Article {
  id: number;
  title: string;
}

interface State extends BaseState {
  articles: Article[];
  nextId: number;
}

type Ctx = Context<State>;

const ROLES = new Map<string, "editor" | "admin">([
  ["editor-token", "editor"],
  ["admin-token", "admin"],
]);

const roleOf = (request: HttpRequest) => {
  const token = /^Bearer +(\S+)$/i.exec(
    getHeader(request, "authorization") ?? "",
  )?.[1];
  return token ? ROLES.get(token) : undefined;
};

const unauthorized = (state: State): Reply<State> => ({
  response: problem(401, "有効なトークンが必要です", {
    headers: [["WWW-Authenticate", 'Bearer realm="example"']],
  }),
  state,
  note: "Authorizationヘッダーから、誰なのかを確かめられなかった",
});

const create = ({ state, request }: Ctx): Reply<State> => {
  if (!roleOf(request)) return unauthorized(state);
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const { title } = body.value;
  if (typeof title !== "string" || title === "") {
    return {
      response: problem(422, "titleがありません", {
        type: "https://api.example.com/problems/validation-error",
        title: "入力内容に誤りがあります",
        extra: {
          errors: [
            { field: "title", code: "required", message: "titleは必須です" },
          ],
        },
      }),
      state,
      note: "本文は読めたが、titleという項目が見つからなかった",
    };
  }
  const article: Article = { id: state.nextId, title };
  return {
    response: json(201, article, [["Location", `/v1/articles/${article.id}`]]),
    state: {
      ...state,
      articles: [...state.articles, article],
      nextId: article.id + 1,
    },
    note: `記事${article.id}を作った`,
  };
};

const withArticle =
  (run: (context: Ctx, article: Article) => Reply<State>) =>
  (context: Ctx): Reply<State> => {
    const article = context.state.articles.find(
      (a) => String(a.id) === context.params.id,
    );
    return article
      ? run(context, article)
      : notFound(context.state, context.request);
  };

const remove = withArticle(({ state, request }, article) => {
  const role = roleOf(request);
  if (!role) return unauthorized(state);
  if (role !== "admin") {
    return {
      response: problem(403, "記事を消せるのは管理者だけです"),
      state,
      note: "編集者だとは分かったが、削除の権限が無いので断った",
    };
  }
  return {
    response: empty(204),
    state: {
      ...state,
      articles: state.articles.filter((a) => a.id !== article.id),
    },
    note: `記事${article.id}を消した`,
  };
});

const CAUSES = ["URL", "メソッド", "ヘッダー", "本文", "権限"];

const CASES: (Example & {
  mission: string;
  hint: string;
  /** 直したリクエストに返るステータスコード */
  goal: number;
})[] = [
  {
    id: "prefix",
    label: "症状1: 記事が開けない",
    mission: "症状1のリクエストを直して、200を受け取る",
    goal: 200,
    hint: "ほかの症状のパスと見比べる",
    draft: {
      method: "GET",
      target: "/articles/42",
      headers: "Accept: application/json",
      body: "",
    },
    diagnosis: {
      answer: "URL",
      why: "このAPIのパスは/v1で始まります。/v1が抜けると、担当する処理が見つからず404になります。",
    },
  },
  {
    id: "content-type",
    label: "症状2: 下書きを保存できない",
    mission: "症状2のリクエストを直して、201を受け取る",
    goal: 201,
    hint: "本文の形と、Content-Typeに書いてある形式が合っているかを見る",
    draft: {
      method: "POST",
      target: "/v1/articles",
      headers:
        "Content-Type: application/x-www-form-urlencoded\nAuthorization: Bearer editor-token",
      body: `{ "title": "API設計の下書き" }`,
    },
    diagnosis: {
      answer: "ヘッダー",
      why: "本文はJSONなのに、Content-Typeはフォームの形式だと伝えています。application/jsonにすると読まれます。",
    },
  },
  {
    id: "typo",
    label: "症状3: 題が無いと言われる",
    mission: "症状3のリクエストを直して、201を受け取る",
    goal: 201,
    hint: "返事のerrorsにあるfieldの名前と、本文の項目の名前を見比べる",
    draft: {
      method: "POST",
      target: "/v1/articles",
      headers: `${JSON_HEADERS}\nAuthorization: Bearer editor-token`,
      body: `{ "titel": "API設計の下書き" }`,
    },
    diagnosis: {
      answer: "本文",
      why: "項目の名前がtitelになっています。JSONとしては読めるので400ではなく、必須のtitleが無いという422になります。",
    },
  },
  {
    id: "forbidden",
    label: "症状4: 記事を消せない",
    mission: "症状4のリクエストを直して、204を受け取る",
    goal: 204,
    hint: "直すには、admin-tokenを使う",
    draft: {
      method: "DELETE",
      // 症状1が取り出す42番とは別にする。先に消しても、症状1を直せるように残す
      target: "/v1/articles/41",
      headers: "Authorization: Bearer editor-token",
      body: "",
    },
    diagnosis: {
      answer: "権限",
      why: "403は、誰かは分かったうえで断るときのコードです。トークンの付け忘れや期限切れなら401になります。",
    },
  },
];

const missionOf = ({
  id,
  mission,
  hint,
  goal,
}: (typeof CASES)[number]): Mission<State> => ({
  id,
  title: mission,
  hint,
  done: (entries) =>
    exchangesOf(entries).some(
      (e) => e.exampleId === id && e.response.status === goal,
    ),
});

/** デバッグ: 壊れた要求の原因を当てて、直して送る */
export const debuggingLab: Lab<State> = {
  id: "debugging",
  title: "うまくいかないリクエストの、原因を当てる",
  hint: "症状を1つ読み込んで、そのまま送ります。返事を読んで「原因はどれか」に答えてから、リクエストを直してもう一度送ります。",
  host: API_HOST,
  omits: [
    "トークンは、editor-token（編集者）とadmin-token（管理者）の2つだけを知っています。",
    "CORSや通信の切断のように、ブラウザや経路で起きる失敗は、この画面では再現していません。",
  ],
  initial: {
    now: START,
    articles: [
      { id: 41, title: "HTTPの読み方" },
      { id: 42, title: "API設計入門" },
    ],
    nextId: 43,
  },
  handle: createHandler([
    {
      path: "/v1/articles",
      on: {
        GET: ({ state }) => ({
          response: json(200, state.articles),
          state,
          note: "記事の一覧を返した",
        }),
        POST: create,
      },
    },
    {
      path: "/v1/articles/{id}",
      on: {
        GET: withArticle(({ state }, article) => ({
          response: json(200, article),
          state,
          note: `記事${article.id}を返した`,
        })),
        DELETE: remove,
      },
    },
  ]),
  tables: (state) => [
    {
      title: "サーバーが持っている記事",
      columns: ["id", "title"],
      rows: state.articles.map((a) => ({
        key: String(a.id),
        cells: [String(a.id), a.title],
      })),
      empty: "1件も無い",
    },
  ],
  examples: CASES.map(({ id, label, draft, diagnosis }) => ({
    id,
    label,
    draft,
    diagnosis,
  })),
  causes: CAUSES,
  hideNote: true,
  missions: CASES.map(missionOf),
};
