// OpenAPIの文書から、試し打ちの画面（Swagger UIにあたるもの）の部品を作る純関数

import { buildRequest, getHeader, type Method } from "../engine/http";
import { isObject, toJson, type JsonValue } from "../engine/json";
import { problem } from "../engine/reply";
import { createHandler } from "../engine/router";
import { send, startSession, type Session } from "../engine/session";
import type { Lab } from "../engine/types";
import { USER_ROUTES, usersState, usersTable } from "../labs/users";
import type { UsersState } from "../labs/users";
import {
  OPERATIONS,
  checkDocument,
  resolveRef,
  type Finding,
} from "./document";
import { parseYaml } from "./yaml";

export const TRYOUT_DOCUMENT = `openapi: 3.1.0
info:
  title: ユーザーAPI
  version: 1.0.0
servers:
  - url: https://api.example.com/v1
    description: 本番
  - url: https://staging.example.com/v1
    description: 検証用
paths:
  /users/{id}:
    get:
      summary: 1人を取得する
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: integer, example: 42 }
      responses:
        "200": { description: 見つかった }
        "404": { description: この番号の人はいない }
    delete:
      summary: 1人を消す
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: integer, example: 42 }
      responses:
        "204": { description: 消した }
        "401": { description: トークンが無い }
  /users:
    post:
      summary: ユーザーを作成する
      security:
        - bearerAuth: []
      requestBody:
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/NewUser"
      responses:
        "201": { description: 作成した }
        "401": { description: トークンが無い }
components:
  securitySchemes:
    bearerAuth: { type: http, scheme: bearer }
  schemas:
    NewUser:
      type: object
      required: [name, email]
      properties:
        name: { type: string, example: 山田 一郎 }
        email: { type: string, example: ichiro@example.com }
`;

export interface Server {
  url: string;
  description: string;
}

export interface FormField {
  name: string;
  place: "path" | "query" | "header" | "cookie";
  required: boolean;
  type: string;
  example: string;
}

export interface OperationForm {
  key: string;
  method: Method;
  path: string;
  summary: string;
  fields: FormField[];
  /** 本文の例。本文を送らない操作はnull */
  body: string | null;
  /** Authorizeで入れた値を付ける操作か */
  secured: boolean;
  responses: { code: string; description: string }[];
}

export interface TryoutView {
  title: string;
  servers: Server[];
  operations: OperationForm[];
}

const text = (value: JsonValue | undefined, fallback = "") =>
  value === undefined || value === null || typeof value === "object"
    ? fallback
    : String(value);

/** スキーマに合う見本。exampleがあればそれを使う */
export function sampleOf(
  schema: JsonValue | undefined,
  root: JsonValue,
  depth = 0,
): JsonValue {
  if (!isObject(schema) || depth > 8) return null;
  if (typeof schema.$ref === "string") {
    return sampleOf(resolveRef(root, schema.$ref), root, depth + 1);
  }
  if (schema.example !== undefined) return schema.example;
  if (schema.default !== undefined) return schema.default;
  if (Array.isArray(schema.enum) && schema.enum.length > 0) {
    return schema.enum[0];
  }
  const type = Array.isArray(schema.type) ? schema.type[0] : schema.type;
  switch (type) {
    case "object":
      return Object.fromEntries(
        Object.entries(
          isObject(schema.properties) ? schema.properties : {},
        ).map(([key, inner]) => [key, sampleOf(inner, root, depth + 1)]),
      );
    case "array":
      return [sampleOf(schema.items, root, depth + 1)];
    case "integer":
    case "number":
      return 0;
    case "boolean":
      return true;
    case "string":
      return "string";
    default:
      return null;
  }
}

const PLACES = ["path", "query", "header", "cookie"] as const;

export function readView(root: JsonValue): TryoutView {
  const document = isObject(root) ? root : {};
  const follow = (value: JsonValue | undefined): JsonValue | undefined =>
    isObject(value) && typeof value.$ref === "string"
      ? resolveRef(root, value.$ref)
      : value;
  const listFields = (value: JsonValue | undefined): FormField[] =>
    (Array.isArray(value) ? value : []).flatMap((item) => {
      const parameter = follow(item);
      if (!isObject(parameter)) return [];
      const place = PLACES.find((p) => p === parameter.in);
      if (!place || typeof parameter.name !== "string") return [];
      const schema = follow(parameter.schema);
      return [
        {
          name: parameter.name,
          place,
          required: parameter.required === true,
          type: isObject(schema) ? text(schema.type, "any") : "any",
          example:
            text(parameter.example) ||
            (isObject(schema) ? text(schema.example ?? schema.default) : ""),
        },
      ];
    });
  const bodyOf = (value: JsonValue | undefined): string | null => {
    const body = follow(value);
    if (!isObject(body) || !isObject(body.content)) return null;
    const media = body.content["application/json"];
    if (!isObject(media)) return null;
    return toJson(media.example ?? sampleOf(media.schema, root));
  };

  const operations = Object.entries(
    isObject(document.paths) ? document.paths : {},
  ).flatMap(([path, item]): OperationForm[] =>
    isObject(item)
      ? OPERATIONS.flatMap((name): OperationForm[] => {
          const operation = item[name];
          // traceは、この画面の送信欄が扱うメソッドに無い
          if (name === "trace" || !isObject(operation)) return [];
          const security = operation.security ?? document.security;
          return [
            {
              key: `${name} ${path}`,
              method: name.toUpperCase() as Method,
              path,
              summary: text(operation.summary),
              fields: [
                ...listFields(item.parameters),
                ...listFields(operation.parameters),
              ],
              body: bodyOf(operation.requestBody),
              secured: Array.isArray(security) && security.length > 0,
              responses: Object.entries(
                isObject(operation.responses) ? operation.responses : {},
              ).map(([code, response]) => {
                const resolved = follow(response);
                return {
                  code,
                  description: isObject(resolved)
                    ? text(resolved.description)
                    : "",
                };
              }),
            },
          ];
        })
      : [],
  );
  return {
    title: isObject(document.info) ? text(document.info.title) : "",
    servers: (Array.isArray(document.servers) ? document.servers : []).flatMap(
      (server) =>
        isObject(server) && typeof server.url === "string"
          ? [{ url: server.url, description: text(server.description) }]
          : [],
    ),
    operations,
  };
}

export type TryoutReading =
  | { ok: true; view: TryoutView; findings: Finding[] }
  | { ok: false; line: number; reason: string };

export function readTryout(source: string): TryoutReading {
  const parsed = parseYaml(source);
  if (!parsed.ok) return parsed;
  return {
    ok: true,
    view: readView(parsed.value),
    findings: checkDocument(parsed.value, parsed.lines),
  };
}

export const TOKEN = "demo-token";

const HOSTS = {
  "api.example.com": "本番",
  "staging.example.com": "検証用",
} as const;

export type Host = keyof typeof HOSTS;

const isHost = (host: string): host is Host => Object.hasOwn(HOSTS, host);

/** 送信先ごとに、別々のデータを持つサーバー */
const backend = (host: Host): Lab<UsersState> => ({
  id: host,
  title: HOSTS[host],
  hint: "",
  host,
  omits: [],
  initial: usersState(),
  handle: createHandler(USER_ROUTES, (request, state) => {
    if (request.method === "GET" || request.method === "HEAD") return null;
    if (getHeader(request, "authorization") === `Bearer ${TOKEN}`) return null;
    return {
      response: problem(401, "作成と削除には、有効なトークンが要ります", {
        headers: [["WWW-Authenticate", 'Bearer realm="example"']],
      }),
      state,
      note: "データを変える操作なのに、有効なトークンが無かったので断った",
    };
  }),
  tables: (state) => [
    { ...usersTable(state.users), title: `${HOSTS[host]}（${host}）のデータ` },
  ],
  examples: [],
  missions: [],
});

export const BACKENDS: Record<Host, Lab<UsersState>> = {
  "api.example.com": backend("api.example.com"),
  "staging.example.com": backend("staging.example.com"),
};

export type Sessions = Record<Host, Session<UsersState>>;

export const startSessions = (): Sessions => ({
  "api.example.com": startSession(BACKENDS["api.example.com"]),
  "staging.example.com": startSession(BACKENDS["staging.example.com"]),
});

export interface Execution {
  server: string;
  operation: OperationForm;
  /** 欄に入れた値。欄の名前から値へ */
  values: Record<string, string>;
  body: string;
  /** Authorizeで入れた値 */
  token: string;
}

/** Executeを押したとき。欄の内容からリクエストを組み立て、送信先のサーバーへ渡す */
export function execute(
  sessions: Sessions,
  { server, operation, values, body, token }: Execution,
): { ok: true; host: Host; sessions: Sessions } | { ok: false; error: string } {
  const missing = operation.fields.find(
    (field) => field.required && !values[field.name]?.trim(),
  );
  if (missing) return { ok: false, error: `${missing.name}を入れます` };
  const match = /^https:\/\/([^/]+)(.*)$/.exec(server.replace(/\/$/, ""));
  if (!match || !isHost(match[1])) {
    return {
      ok: false,
      error: `「${server || "（空）"}」は、このページの中に用意していない送信先です`,
    };
  }
  const [, host, base] = match;
  const value = (field: FormField) => values[field.name]?.trim() ?? "";
  const path = operation.fields
    .filter((f) => f.place === "path")
    .reduce(
      (p, f) => p.replace(`{${f.name}}`, encodeURIComponent(value(f))),
      operation.path,
    );
  const query = new URLSearchParams(
    operation.fields
      .filter((f) => f.place === "query" && value(f))
      .map((f): [string, string] => [f.name, value(f)]),
  ).toString();
  const headers = [
    "Accept: application/json",
    ...(operation.body === null ? [] : ["Content-Type: application/json"]),
    ...(operation.secured && token ? [`Authorization: Bearer ${token}`] : []),
    ...operation.fields
      .filter((f) => f.place === "header" && value(f))
      .map((f) => `${f.name}: ${value(f)}`),
  ].join("\n");
  const built = buildRequest(
    {
      method: operation.method,
      target: `${base}${path}${query ? `?${query}` : ""}`,
      headers,
      body: operation.body === null ? "" : body,
    },
    host,
  );
  if (!built.ok) return built;
  return {
    ok: true,
    host,
    sessions: {
      ...sessions,
      [host]: send(BACKENDS[host], sessions[host], built.request),
    },
  };
}

/** やってみること。達成の判定は、画面の操作に合わせてOpenApiTryoutが行う */
export const TRYOUT_MISSIONS = [
  {
    id: "get",
    title: "GETを開いてTry it out、Executeの順に押し、200を受け取る",
  },
  {
    id: "authorize",
    title: "作成を送って401を見てから、Authorizeして201を受け取る",
    hint: `Authorizeの欄に${TOKEN}と入れる`,
  },
  {
    id: "staging",
    title: "送信先を検証用に変えて1人を消し、本番の表が変わらないのを見る",
    hint: "Serversの選択を変えてから、DELETEを開く。先にAuthorizeしておく",
  },
  {
    id: "edit",
    title: "YAMLのsummaryを書き換えて、画面の見出しが変わるのを見る",
  },
];
