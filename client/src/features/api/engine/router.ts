// パスとメソッドの組から、担当する処理を選ぶ。無いパスは404、無いメソッドは405にする

import type { HttpRequest, Method } from "./http";
import { empty, problem } from "./reply";
import type { BaseState, Handler, Reply } from "./types";

export interface Context<S extends BaseState> {
  request: HttpRequest;
  state: S;
  /** パスの{ }の部分に入っていた値 */
  params: Record<string, string>;
}

export type RouteHandler<S extends BaseState> = (
  context: Context<S>,
) => Reply<S>;

export interface Route<S extends BaseState> {
  /** 例: /v1/users/{id} */
  path: string;
  on: Partial<Record<Method, RouteHandler<S>>>;
}

function matchPath(
  pattern: string,
  path: string,
): Record<string, string> | null {
  const want = pattern.split("/");
  const got = path.split("/");
  if (want.length !== got.length) return null;
  const params: Record<string, string> = {};
  for (const [i, part] of want.entries()) {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    if (name) {
      if (got[i] === "") return null;
      params[name] = got[i];
    } else if (part !== got[i]) return null;
  }
  return params;
}

/** GETがあればHEADを足し、どのパスでもOPTIONSに答える */
function allowedMethods<S extends BaseState>(route: Route<S>): string {
  const methods = Object.keys(route.on);
  if (methods.includes("GET")) methods.push("HEAD");
  return [...methods, "OPTIONS"].join(", ");
}

export function createHandler<S extends BaseState>(
  routes: Route<S>[],
  /** どの処理よりも先に見るもの。応答を返せば、そこで終わる */
  before?: (request: HttpRequest, state: S) => Reply<S> | null,
): Handler<S> {
  return (request, state) => {
    const early = before?.(request, state);
    if (early) return early;

    for (const route of routes) {
      const params = matchPath(route.path, request.path);
      if (!params) continue;
      const context = { request, state, params };
      const run = route.on[request.method];
      if (run) return run(context);
      if (request.method === "HEAD" && route.on.GET) {
        const reply = route.on.GET(context);
        return {
          ...reply,
          response: { ...reply.response, body: "" },
          note: `${reply.note}（HEADなので、本文は送らない）`,
        };
      }
      const allow = allowedMethods(route);
      if (request.method === "OPTIONS") {
        return {
          response: empty(204, [["Allow", allow]]),
          state,
          note: "このパスで使えるメソッドを、Allowヘッダーで答えた",
        };
      }
      return {
        response: problem(
          405,
          `${request.path}では${request.method}を使えません`,
          { headers: [["Allow", allow]] },
        ),
        state,
        note: "パスはあるが、このメソッドの処理は用意されていない",
      };
    }
    return {
      response: problem(404, `${request.path}は見つかりません`),
      state,
      note: "このパスを担当する処理が無い",
    };
  };
}
