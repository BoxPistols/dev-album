import { getHeader, withHeader } from "../engine/http";
import { empty, json, readBody } from "../engine/reply";
import { createHandler, type Context } from "../engine/router";
import { sent } from "../engine/match";
import type { BaseState, Lab, Reply } from "../engine/types";
import { API_HOST, JSON_HEADERS, START, notFound } from "./users";

export interface Article {
  id: number;
  title: string;
  body: string;
  /** 書き換えるたびに1つ増える */
  revision: number;
}

interface State extends BaseState {
  article: Article;
}

const TEXT =
  "一覧や詳細の取得は、同じ内容を何度も送ることになりがちです。変わっていないことを確かめられれば、本文を送らずに済みます。".repeat(
    3,
  );

export const ARTICLE: Article = {
  id: 42,
  title: "API設計入門",
  body: TEXT,
  revision: 1,
};

/** 中身が変わったら別の値になる印。ここでは書き換えた回数から作る */
export const etagOf = (article: Article) =>
  `"r${article.revision}-${(article.title.length * 31 + article.revision * 7).toString(16)}"`;

const opaque = (tag: string) => tag.trim().replace(/^W\//, "");

/** If-None-Matchのどれかに合うか。弱い比較（W/の有無を見ない）で比べる */
export function noneMatch(header: string | undefined, etag: string): boolean {
  if (header === undefined) return true;
  if (header.trim() === "*") return false;
  return !header.split(",").some((tag) => opaque(tag) === opaque(etag));
}

type Ctx = Context<State>;

const view = ({ id, title, body }: Article) => ({ id, title, body });

const only42 =
  (run: (context: Ctx) => Reply<State>) =>
  (context: Ctx): Reply<State> =>
    context.params.id === "42"
      ? run(context)
      : notFound(context.state, context.request);

const read = ({ state, request }: Ctx): Reply<State> => {
  const etag = etagOf(state.article);
  const headers: [string, string][] = [
    ["ETag", etag],
    ["Cache-Control", "no-cache"],
  ];
  const condition = getHeader(request, "if-none-match");
  if (!noneMatch(condition, etag)) {
    return {
      response: empty(304, headers),
      state,
      note: "送られてきたETagが今のものと同じなので、本文を付けずに「変わっていない」とだけ答えた",
    };
  }
  return {
    response: json(200, view(state.article), headers),
    state,
    note:
      condition === undefined
        ? "記事の全文と、今のETagを返した"
        : "送られてきたETagが今のものと違うので、新しい全文を返した",
  };
};

const update = ({ state, request }: Ctx): Reply<State> => {
  const body = readBody(request);
  if (!body.ok) return { response: body.response, state, note: body.note };
  const title =
    typeof body.value.title === "string"
      ? body.value.title
      : state.article.title;
  const article: Article = {
    ...state.article,
    title,
    revision: state.article.revision + 1,
  };
  return {
    response: json(200, view(article), [["ETag", etagOf(article)]]),
    state: { ...state, article },
    note: "記事を書き換えたので、ETagも新しい値になった",
  };
};

/** キャッシュ: ETagを付けて聞き直し、304を受け取る */
export const cachingLab: Lab<State> = {
  id: "caching",
  title: "ETagを付けて聞き直す",
  hint: "記事を取得すると、ETagという印が返ります。次の取得でその印を送り返すと、変わっていなければ本文は届きません。",
  host: API_HOST,
  omits: [
    "この送信画面は、ブラウザと違って控え（キャッシュ）を使いません。押すたびに必ずサーバーへ届きます。",
    "ETagの値の作り方は、サーバーが決めます。ここでは書き換えた回数から作っています。",
  ],
  initial: { now: START, article: ARTICLE },
  handle: createHandler([
    {
      path: "/v1/articles/{id}",
      on: { GET: only42(read), PATCH: only42(update) },
    },
  ]),
  tables: (state) => [
    {
      title: "サーバーが持っている記事",
      columns: ["id", "title", "今のETag"],
      rows: [
        {
          key: "42",
          cells: ["42", state.article.title, etagOf(state.article)],
        },
      ],
      empty: "",
    },
  ],
  examples: [
    {
      id: "get",
      label: "記事を取得",
      draft: {
        method: "GET",
        target: "/v1/articles/42",
        headers: "Accept: application/json",
        body: "",
      },
    },
    {
      id: "edit",
      label: "題を書き換える",
      draft: {
        method: "PATCH",
        target: "/v1/articles/42",
        headers: JSON_HEADERS,
        body: `{ "title": "API設計入門（改訂）" }`,
      },
    },
  ],
  tools: [
    {
      id: "etag",
      label: "前に取得したときのETagを付ける",
      apply: (draft, entries) => {
        // 書き換えの返事のETagは使わない。手元に本文があるのは、取得したときのものだけ
        const got = sent(entries, { method: "GET", status: 200 }).at(-1);
        const etag = got && getHeader(got.response, "etag");
        return etag
          ? {
              ...draft,
              method: "GET",
              headers: withHeader(
                draft.headers
                  .split("\n")
                  .filter((l) => !/^content-type:/i.test(l.trim()))
                  .join("\n"),
                "If-None-Match",
                etag,
              ),
              body: "",
            }
          : null;
      },
      unavailable: "先に記事を取得すると、ETagが手に入ります",
    },
  ],
  missions: [
    {
      id: "not-modified",
      title: "ETagを付けて聞き直し、本文の無い304を受け取る",
      hint: "記事を取得したあと「前に取得したときのETagを付ける」を押して送る。返事の見出しの横で、本文の大きさも見比べる",
      done: (entries) =>
        sent(entries, { method: "GET", status: 304 }).length > 0,
    },
    {
      id: "modified",
      title: "題を書き換えてから古いETagで聞き、200で新しい全文を受け取る",
      hint: "取得し、「題を書き換える」を送り、「前に取得したときのETagを付ける」を押して送る",
      done: (entries) =>
        sent(entries, { method: "GET", status: 200 }).some(
          (e) =>
            getHeader(e.request, "if-none-match") !== undefined &&
            e.before.article.revision > 1,
        ),
    },
  ],
};
