import { matchesPath } from "../../core/matcher";
import { makeProblem } from "../../core/problems";
import type { Params, RouteMatch } from "../../core/routes";
import type { CompiledModule, Problem } from "../../core/types";
import { digestOf, readRedirect } from "../errors";
import { fromWire } from "../libs";
import type { Layer } from "../modules";
import { runIn, track, type Recorder, type RequestState, type Scope } from "./context";
import { LabResponse, NextRequest, NextResponse } from "./web";

/** route.tsの関数と、proxy.tsを動かす */

interface Deps {
  layer: Layer;
  recorder: Recorder;
  onProblem: (problem: Problem) => void;
}

const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

// 書き換えたあとのroute.tsにも、本物と同じく、開かれたときのURLを渡す
const requestOf = ({ source, headers, cookies }: RequestState) =>
  new NextRequest({
    url: source.url,
    method: source.method,
    headers,
    cookies,
    body: source.body === undefined ? undefined : fromWire(source.body),
  });

export async function runHandler(
  { route, params }: RouteMatch,
  scope: Scope,
  { layer, recorder, onProblem }: Deps,
  wrapParams: (params: Params) => Promise<Params>,
): Promise<Response> {
  const { method } = scope.request.source;
  const exports = layer.load(route.file);
  const allowed = METHODS.filter((name) => typeof exports[name] === "function");
  const fn = exports[method] ?? (method === "HEAD" ? exports.GET : undefined);
  if (typeof fn !== "function") {
    if (allowed.length === 0 && exports.default)
      onProblem(makeProblem("handler-default", route.file, { file: route.file }));
    if (method !== "OPTIONS") return new LabResponse(null, { status: 405 });
    // GETがあれば、HEADも自動で使える
    const usable = new Set([...allowed, "OPTIONS", ...(allowed.includes("GET") ? ["HEAD"] : [])]);
    return new LabResponse(null, { status: 204, headers: { Allow: [...usable].sort().join(", ") } });
  }
  const named: Scope = { ...scope, name: method };
  const end = recorder.here(named, { kind: "handler", method, url: scope.request.source.url });
  try {
    const response: unknown = await track(
      runIn(named, () => Promise.resolve(fn(requestOf(scope.request), { params: wrapParams(params) }))),
      named,
    );
    if (response instanceof Response) {
      end({ status: response.status });
      return response;
    }
    end({ status: 500 });
    onProblem(makeProblem("handler-no-response", route.file, { file: route.file }));
    return new LabResponse(null, { status: 500 });
  } catch (error) {
    end({ status: 500 });
    throw error;
  }
}

export type ProxyOutcome =
  | { type: "redirect"; url: string; status: number }
  | { type: "response"; response: Response }
  | null;

const PROXY_FILE = /^(?:src\/)?(proxy|middleware)\.(?:ts|js)$/;

/** ページやroute.tsより先に動く。書き換えがあれば、requestに反映する */
export async function runProxy(
  request: RequestState,
  scope: Scope,
  { layer, recorder }: Deps,
  files: ReadonlyMap<string, CompiledModule>,
): Promise<ProxyOutcome> {
  const file = [...files.keys()].find((path) => PROXY_FILE.test(path));
  if (!file) return null;
  const exports = layer.load(file);
  const name = PROXY_FILE.exec(file)?.[1] ?? "proxy";
  const fn = exports[name] ?? exports.default;
  const matcher = (exports.config as { matcher?: string | string[] } | undefined)?.matcher;
  if (typeof fn !== "function" || !matchesPath(matcher, request.pathname)) return null;

  const named: Scope = { ...scope, file, name };
  const end = recorder.here(named, { kind: "proxy", url: request.source.url });
  let response: unknown;
  try {
    response = await track(runIn(named, () => Promise.resolve(fn(requestOf(request)))), named);
  } catch (error) {
    const target = readRedirect(digestOf(error));
    if (!target) {
      end({ text: "error" });
      throw error;
    }
    response = NextResponse.redirect(target.url, target.status);
  }
  if (!(response instanceof Response)) {
    end({ text: "next" });
    return null;
  }
  if (response instanceof LabResponse)
    for (const change of response.setCookies) {
      request.cookieChanges.push(change);
      if (change.value === null) request.cookies.delete(change.name);
      else request.cookies.set(change.name, change.value);
    }
  const proxy = response instanceof NextResponse ? response.proxy : undefined;
  if (proxy) {
    if (proxy.requestHeaders) request.headers = proxy.requestHeaders;
    if (proxy.type === "rewrite" && proxy.url) {
      const url = new URL(proxy.url);
      request.pathname = url.pathname;
      request.search = url.search;
      request.route = url.pathname;
      end({ text: "rewrite", url: `${url.pathname}${url.search}` });
    } else end({ text: "next" });
    return null;
  }
  const location = response.headers.get("location");
  if (location && response.status >= 300 && response.status < 400) {
    end({ text: "redirect", url: location.replace("http://localhost:3000", "") || "/", status: response.status });
    return { type: "redirect", url: location, status: response.status };
  }
  end({ text: "response", status: response.status });
  return { type: "response", response };
}
