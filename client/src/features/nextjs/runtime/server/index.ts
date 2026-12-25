import type { ImageConfig } from "../../core/image";
import { LabError, makeProblem } from "../../core/problems";
import {
  buildRoutes,
  matchRoute,
  type Params,
  type RouteMatch,
  type Segment,
} from "../../core/routes";
import type { CompiledModule, Problem } from "../../core/types";
import { createClientParts, stateOf } from "../client-parts";
import { publicEnv, readEnv } from "../env";
import {
  digestOf,
  isControlFlow,
  isSuspending,
  problemOf,
  readHttpStatus,
  readRedirect,
  SEARCH_BAILOUT,
  serverDigest,
} from "../errors";
import { inspect } from "../inspect";
import { fromWire, type JsxRuntime, type ServerLibs } from "../libs";
import { asModule, Layer, type Component, type ComponentInfo, type JsxSource, type ModuleExports } from "../modules";
import type {
  ActionPayload,
  Fallback,
  FromServer,
  ProjectConfig,
  ResponseHead,
  RoutePayload,
  ServerRequest,
  ToServer,
} from "../protocol";
import {
  awaiting,
  currentScope,
  Recorder,
  requestCache,
  runIn,
  track,
  trackedTimeout,
  type Phase,
  type RequestState,
  type Scope,
} from "./context";
import { createData, pathTag } from "./data";
import { createFonts, createNextModules, exotic } from "./next-modules";
import { createProduction } from "./production";
import { runHandler, runProxy } from "./routes-server";
import { boundaryLevel, createTree } from "./tree";
import { LabResponse } from "./web";

/** Next.jsのサーバーのまね。Workerの中（テストでは別の区画）で動く */

const decoder = () => new TextDecoder();

/** Reactは、タグやスクリプトの途中でも2048バイトごとに切る。本物のNext.jsと同じく、続けて届いた分は1つにまとめる */
export async function eachText(
  stream: ReadableStream<Uint8Array>,
  onText: (text: string) => void,
): Promise<void> {
  const reader = stream.getReader();
  const read = decoder();
  let joined = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    timer = undefined;
    if (joined) onText(joined);
    joined = "";
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      joined += read.decode(value, { stream: !done });
      if (done) return;
      timer ??= setTimeout(flush, 0);
    }
  } finally {
    clearTimeout(timer);
    flush();
  }
}

/** 応答の一部なら、どのリクエストの分か */
const answeredId = (message: FromServer): string | null => {
  switch (message.type) {
    case "head":
      return message.head.id;
    case "html":
    case "flight":
    case "end":
    case "delivered":
      return message.id;
    default:
      return null;
  }
};

type Failure = { error: unknown; file?: string };

export interface RenderResult {
  flight: ReadableStream<Uint8Array>;
  /** 途中で起きたエラー。はじめに起きた物から並ぶ */
  failures: Failure[];
  clientFiles: Set<string>;
}

export function startServer(
  libs: ServerLibs,
  send: (message: FromServer) => void,
): (message: ToServer) => void {
  const { rsc, ssr } = libs;
  /** いま答えているリクエスト。やめた物と、答え終えた物は外す */
  const running = new Map<string, { controller: AbortController; request: RequestState }>();
  /** やめたリクエストの応答は、頭・本文・Cookieのどれも送らない。どの道筋で答えていても、ここで止まる */
  const post = (message: FromServer) => {
    const id = answeredId(message);
    if (id === null || running.has(id)) send(message);
  };
  const recorder = new Recorder(post);
  let config: ProjectConfig = { modules: [], mode: "dev", assets: {} };
  let env: Record<string, string> = { NODE_ENV: "development" };
  let imageConfig: ImageConfig = { remotePatterns: [] };
  let cacheComponents = false;
  let hasAuthInterrupts = false;
  let routing = buildRoutes([]);
  let clockOffset = 0;
  /** next/fontを読み込んだファイルごとのCSS。ファイルを書き換えたら、前のコードの分は使わない */
  const fontCss = new Map<string, { code: string; css: Set<string> }>();
  const problemsTold = new Set<string>();

  const tell = (problem: Problem, scope: Scope | null = currentScope()) => {
    // 書き換える前のコードの間違いは、もう直っているかもしれない
    if (scope && (scope.request.quiet || scope.request.generation !== data.generation())) return;
    const key = `${problem.code}:${problem.file}:${problem.line}:${problem.message}`;
    if (problem.warning && problemsTold.has(key)) return;
    problemsTold.add(key);
    post({ type: "problem", problem });
  };

  // ---- 時刻 ----
  const nowMs = () => Date.now() + clockOffset * 1000;
  class LabDate extends Date {
    constructor(...args: unknown[]) {
      // 引数の無いnew Date()だけ、進めた時間を足す
      super(...((args.length === 0 ? [nowMs()] : args) as [number]));
    }
    static override now() {
      return nowMs();
    }
  }

  // ---- 外のAPI ----
  const waiting = new Map<string, { resolve: (saved: { status: number; json: unknown }) => void; reject: (error: Error) => void }>();
  let apiCount = 0;
  const callApi = (method: string, url: string, body: unknown) =>
    new Promise<{ status: number; json: unknown }>((resolve, reject) => {
      const id = `s${++apiCount}`;
      waiting.set(id, {
        resolve,
        reject: () => reject(Object.assign(new TypeError(`fetch failed: ${url}`), { url })),
      });
      post({ type: "api", id, method, url, body: typeof body === "string" ? body : null });
    });

  // ---- 動的な物 ----
  /** 使ったことを覚える。前もって作っているときは、終わらない約束を返して、そこだけを空けておく */
  const dynamic = (scope: Scope, name: string): Promise<never> | null => {
    const { request } = scope;
    request.dynamic ??= name;
    request.dynamicFile ??= scope.file;
    if (request.holdDynamic) return new Promise<never>(() => {});
    if (scope.phase === "static")
      throw Object.assign(new Error(`Dynamic server usage: ${name}`), { digest: "NEXT_DYNAMIC" });
    return null;
  };

  // ---- ブラウザの部品への参照 ----
  const manifest: Record<string, { id: string; chunks: string[]; name: string }> = {};
  const clientManifest = new Proxy(manifest, {
    get(_, key) {
      const [id, name = "*"] = String(key).split("#");
      return { id, chunks: [], name };
    },
  });
  const clientReference = (id: string, name: string) =>
    rsc.Flight.registerClientReference(
      function clientOnly() {
        throw new Error(
          `Attempted to call ${name}() from the server but ${name} is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.`,
        );
      },
      id,
      name,
    );
  const referencesTo = (id: string, names: readonly string[]): ModuleExports =>
    asModule(Object.fromEntries(names.map((name) => [name, clientReference(id, name)])));

  // ---- Server Actions ----
  const actions = new Map<string, (...args: unknown[]) => unknown>();
  let actionCount = 0;
  const registerAction = (label: string, fn: (...args: unknown[]) => unknown) => {
    const id = `${label}:${++actionCount}`;
    actions.set(id, fn);
    // 古い画面の分から忘れる
    if (actions.size > 2000) actions.delete(actions.keys().next().value ?? "");
    return rsc.Flight.registerServerReference(fn, id, null);
  };

  const data = createData({
    recorder,
    now: () => nowMs() / 1000,
    callApi,
    callSelf: (url, init) => selfFetch(url, init),
    Flight: rsc.Flight,
    FlightClient: ssr.FlightClient,
    manifest: new Proxy({}, {
      get(_, key) {
        const [id, name = "*"] = String(key).split("#");
        return { id: `reference:${id}`, chunks: [], name };
      },
    }),
    dynamic,
  });

  const nextModules = createNextModules({
    data,
    recorder,
    onProblem: tell,
    dynamic,
    hasAuthInterrupts: () => hasAuthInterrupts,
  });
  const fontModule = (spec: string, file: string): ModuleExports | undefined => {
    if (!spec.startsWith("next/font/")) return undefined;
    const code = serverLayer.files.get(file)?.code ?? "";
    let kept = fontCss.get(file);
    if (kept?.code !== code) fontCss.set(file, (kept = { code, css: new Set() }));
    const { css } = kept;
    const fonts = createFonts((text) => css.add(text));
    return spec === "next/font/google" ? fonts.google : fonts.local;
  };
  const fontCssOf = (file: string): string | undefined => {
    const code = serverLayer.files.get(file)?.code ?? "";
    if (!/require\(["']next\/font\//.test(code)) return undefined;
    const read = () => {
      const kept = fontCss.get(file);
      return kept?.code === code ? [...kept.css].join("\n") : undefined;
    };
    // 'use client'の側だけで使うファイルは、HTMLを作るまで動かない。CSSは先に要るので、ここで動かす
    if (read() === undefined)
      try {
        pageLayer.load(file);
      } catch {
        // HTMLを作るときに同じ間違いが出るので、そちらで知らせる
      }
    return read();
  };
  /** サーバーの部品でのnext/dynamic。表示するときに読み込む */
  const serverDynamic = (load: () => Promise<{ default: Component } | Component>, options: { ssr?: boolean } = {}) => {
    if (options.ssr === false) throw new LabError("dynamic-ssr-false");
    return async (props: object) => {
      const found = await load();
      return serverLayer.element(typeof found === "function" ? found : found.default, props);
    };
  };
  const shared: Record<string, ModuleExports> = {
    next: {},
    "client-only": {},
  };

  /** 学習者のコードのconsole。サーバーの記録に出す */
  const labConsole = new Proxy(console, {
    get: (_, level) => (...args: unknown[]) => {
      const text = args.map((arg) => (typeof arg === "string" ? arg : inspect(arg))).join(" ");
      recorder.here(currentScope(), { kind: level === "error" ? "error" : "console", text, ms: 0 });
    },
  });

  const globals = () => ({
    fetch: data.fetch,
    process: { env },
    console: labConsole,
    setTimeout: trackedTimeout,
    Date: LabDate,
    Response: LabResponse,
    $action: registerAction,
    $cache: data.useCache,
    $cacheFn: data.cacheFn,
    ...awaiting,
  });

  // ---- サーバーの部品 ----
  /** 関数を渡しているところ。エラーが出たときに、行を示すために覚える */
  let functionProps: { name: string; source: JsxSource; onTag: boolean }[] = [];
  const isPlain = (value: object) =>
    "$$typeof" in value || Array.isArray(value) || Object.getPrototypeOf(value)?.constructor?.name === "Object";
  const noteFunctions = (type: unknown, props: object, source: JsxSource) => {
    if (typeof type === "function" && !("$$typeof" in type)) return;
    const onTag = typeof type === "string";
    for (const [name, value] of Object.entries(props))
      if (typeof value === "function" && !("$$typeof" in value)) functionProps.push({ name, source, onTag });
      else if (typeof value === "object" && value !== null && !isPlain(value))
        functionProps.push({ name: "class", source, onTag });
    if (functionProps.length > 200) functionProps = functionProps.slice(-100);
  };

  const thrownBy = new WeakMap<object, string>();
  const unwrapped = new WeakMap<object, { component: Component; info: ComponentInfo }>();

  /** 部品を動かし、名前・ファイル・かかった時間を記録する */
  function recordRun(component: Component, info: ComponentInfo, owner: Scope | null): Component {
    let end: ReturnType<Recorder["here"]> | null = null;
    const run: Component = (props, ref) => {
      const base = owner ?? currentScope();
      if (!base) return component(props, ref);
      const scope: Scope = { ...base, ...info };
      // 作り置きの画面の続きを作るときは、layoutは動かし直していない物として扱う
      const hidden = base.request.resuming && /(^|\/)layout\.\w+$/.test(info.file);
      end ??= hidden ? () => {} : recorder.here(scope, { kind: "render" });
      const fail = (error: unknown) => {
        if (!isSuspending(error) && typeof error === "object" && error !== null && !thrownBy.has(error))
          thrownBy.set(error, info.file);
      };
      try {
        const out = runIn(scope, () => component(props, ref));
        if (out instanceof Promise)
          return track(out, scope).then(
            (value) => {
              end?.();
              return value;
            },
            (error: unknown) => {
              fail(error);
              end?.();
              throw error;
            },
          );
        end();
        return out;
      } catch (error) {
        fail(error);
        if (!isSuspending(error)) end();
        throw error;
      }
    };
    Object.defineProperty(run, "name", { value: info.name });
    return run;
  }

  /** 学習者の部品から要素を作るときに、いまのリクエストの記録を挟む */
  const serverJsx: JsxRuntime = {
    ...rsc.JsxRuntime,
    jsx: (type, props, key) => {
      const raw = typeof type === "function" ? unwrapped.get(type) : undefined;
      return rsc.JsxRuntime.jsx(raw ? recordRun(raw.component, raw.info, currentScope()) : type, props, key);
    },
  };

  const withCache = { ...rsc.React, cache: requestCache };
  const serverReact = asModule({ ...withCache, default: withCache });

  const serverLayer: Layer = new Layer({
    React: rsc.React,
    JsxRuntime: serverJsx,
    external: (spec, from) => {
      if (spec === "react") return serverReact;
      if (spec === "react-dom") return asModule({ ...rsc.ReactDOM, default: rsc.ReactDOM });
      const own = nextModules[spec] ?? shared[spec] ?? fontModule(spec, from);
      if (own) return own;
      if (spec === "next/dynamic") return asModule({ default: serverDynamic });
      const parts = clientParts.modules[spec];
      return parts && referencesTo(spec, Object.keys(parts));
    },
    globals,
    replace: (module) => {
      if (module.directive !== "client") return undefined;
      return referencesTo(module.path, module.exports);
    },
    finish: finishServerModule,
    wrap: (component, info) => {
      const mark: Component = (props, ref) => component(props, ref);
      unwrapped.set(mark, { component, info });
      return mark;
    },
    onElement: noteFunctions,
    onMissingKey: (source) =>
      tell(makeProblem("missing-key", "", { file: source.fileName, line: source.lineNumber, phase: "server" })),
  }).init();

  /** 1行目に"use server"や"use cache"を書いたファイルの、exportした関数に印を付ける */
  function finishServerModule(module: CompiledModule, exports: ModuleExports): void {
    if (module.directive === null) return;
    for (const name of module.exports) {
      const value = exports[name];
      if (typeof value !== "function") {
        if (module.directive === "server")
          tell(makeProblem("action-file-export", "", { file: module.path }), null);
        continue;
      }
      if (module.directive === "server")
        exports[name] = rsc.Flight.registerServerReference(value, module.path, name);
      else {
        const wrapped = data.cacheFn(`${module.path}#${name}`, value as (...args: unknown[]) => unknown);
        const info = serverLayer.infoOf(value);
        if (info) serverLayer.name(wrapped, info);
        exports[name] = wrapped;
      }
    }
  }

  // ---- はじめのHTMLを作る側 ----
  let fallback: Fallback | null = null;
  const cannot = (name: string) => () => {
    throw new Error(`${name} is not available while rendering on the server.`);
  };
  const clientParts = createClientParts({
    React: ssr.React,
    JsxRuntime: ssr.JsxRuntime,
    isServer: true,
    router: {
      push: cannot("router.push"),
      replace: cannot("router.replace"),
      refresh: cannot("router.refresh"),
      back: cannot("router.back"),
      forward: cannot("router.forward"),
      prefetch: () => {},
    },
    imageConfig: () => imageConfig,
    fallback: () => fallback,
    onProblem: (problem) => tell({ ...problem, ...(ssrRunning && { file: ssrRunning }) }),
    prefetchLinks: () => false,
    componentOf: (component) => pageLayer.componentOf(component),
  });
  let ssrRunning = "";
  let ssrSeen = new Set<string>();
  let ssrScope: Scope | null = null;

  const pageLayer: Layer = new Layer({
    React: ssr.React,
    JsxRuntime: ssr.JsxRuntime,
    external: (spec, from) => {
      if (spec === "react") return asModule({ ...ssr.React, default: ssr.React });
      if (spec === "react-dom") return asModule({ ...ssr.ReactDOM, default: ssr.ReactDOM });
      return clientParts.modules[spec] ?? shared[spec] ?? fontModule(spec, from);
    },
    globals: () => ({
      // 最初のHTMLはサーバーで作るので、公開していない環境変数も読める（本物の16.5.3で確かめた）
      ...globals(),
      fetch: (input: string | URL) => data.fetch(input),
    }),
    replace: (module) =>
      module.directive === "server"
        ? asModule(
            Object.fromEntries(
              module.exports.map((name) => [
                name,
                ssr.FlightClient.createServerReference(`${module.path}#${name}`, cannot("Server Action") as never),
              ]),
            ),
          )
        : undefined,
    wrap: (component, info) => {
      const run: Component = (props, ref) => {
        ssrRunning = info.file;
        const key = `${info.file}#${info.name}`;
        if (!ssrSeen.has(key)) {
          ssrSeen.add(key);
          recorder.here(ssrScope, { kind: "ssr", ...info, ms: 0 });
        }
        return component(props, ref);
      };
      Object.defineProperty(run, "name", { value: info.name });
      return run;
    },
    onMissingKey: () => {},
  }).init();

  libs.bindModules((id) => {
    if (id.startsWith("reference:")) {
      const path = id.slice("reference:".length);
      const parts = clientParts.modules[path];
      return parts ? referencesTo(path, Object.keys(parts)) : serverLayer.load(path);
    }
    const parts = clientParts.modules[id];
    if (parts) return parts;
    const exports = pageLayer.load(id);
    return Object.fromEntries(Object.entries(exports).map(([name, value]) => [name, pageLayer.componentOf(value)]));
  });

  // ---- 部品の木 ----
  const tree = createTree({
    React: rsc.React,
    JsxRuntime: serverJsx,
    layer: serverLayer,
    recorder,
    outlet: {
      Outlet: clientReference("nextlab/outlet", "Outlet"),
      TemplateChildren: clientReference("nextlab/outlet", "TemplateChildren"),
    },
    params: (scope, params) => {
      const names = Object.keys(params);
      const held = names.some((name) => scope.request.openParams.includes(name)) ? dynamic(scope, "params") : null;
      return runIn(scope, () =>
        exotic(held ?? track(Promise.resolve(params), scope), "params", (key) => names.includes(key), (p) => tell(p, scope)),
      );
    },
    searchParams: (scope) => {
      const query = new URLSearchParams(scope.request.search);
      const values: Params = {};
      for (const key of new Set(query.keys())) {
        const all = query.getAll(key);
        values[key] = all.length > 1 ? all : all[0];
      }
      const refuseInCache = () => {
        if (currentScope()?.cache?.isPage) throw new LabError("dynamic-in-cache", "searchParams");
      };
      // 読んだときに初めて、動的な物を使ったことにする
      const lazy = {
        get then() {
          refuseInCache();
          return (resolve: (value: Params) => void, reject: (error: unknown) => void) => {
            try {
              const held = dynamic(scope, "searchParams");
              (held ?? track(Promise.resolve(values), scope)).then(resolve, reject);
            } catch (error) {
              reject(error);
            }
          };
        },
      };
      const promise = scope.phase === "static" || scope.request.holdDynamic
        ? (lazy as unknown as Promise<Params>)
        : track(Promise.resolve(values), scope);
      if (promise === (lazy as unknown)) return promise;
      return runIn(scope, () =>
        exotic(promise, "searchParams", (key) => key in values, (p) => tell(p, scope), refuseInCache),
      );
    },
    fontCss: fontCssOf,
  });

  function newRequest(source: ServerRequest, extra: Partial<RequestState> = {}): RequestState {
    const url = new URL(source.url, "http://localhost:3000");
    return {
      source,
      log: 0,
      route: url.pathname,
      pathname: url.pathname,
      search: url.search,
      startedAt: performance.now(),
      cookies: new Map(Object.entries(source.cookies)),
      cookieChanges: [],
      headers: new Headers({ host: "localhost:3000", "user-agent": "NextLab", ...source.headers }),
      memo: new Map(),
      revalidated: false,
      marked: new Set(),
      dynamic: null,
      dynamicFile: undefined,
      resuming: false,
      life: null,
      tags: new Set(),
      quiet: false,
      holdDynamic: false,
      openParams: [],
      generation: data.generation(),
      after: [],
      aborted: new AbortController().signal,
      ...extra,
    };
  }

  const scopeOf = (request: RequestState, phase: Phase): Scope => ({ request, phase });

  function resolveRoute(request: RequestState): RouteMatch | null {
    const match = matchRoute(routing.routes, request.pathname);
    if (match) request.route = match.route.pattern;
    return match;
  }

  function reportFailure(error: unknown, scope: Scope): void {
    if (isControlFlow(digestOf(error))) return;
    const thrown = typeof error === "object" && error !== null ? thrownBy.get(error) : undefined;
    const given = typeof error === "object" && error !== null && "where" in error ? (error.where as { file: string }) : null;
    let problem = problemOf(error, "server", given ?? (thrown ? { file: thrown } : null));
    if (["event-handler", "function-prop", "class-prop"].includes(problem.code)) {
      const name = problem.code === "class-prop" ? "class" : /(\w+): function/.exec(problem.message)?.[1];
      const found = functionProps.findLast((f) => f.name === name) ?? functionProps.at(-1);
      if (found) {
        const { source, onTag } = found;
        const code = problem.code === "class-prop" ? "class-prop" : onTag ? "event-handler" : "function-prop";
        const detail = /\{.*\}/.exec(problem.message)?.[0];
        problem = makeProblem(code, detail, { file: source.fileName, line: source.lineNumber });
      }
    }
    tell(problem, scope);
    recorder.here(scope, { kind: "error", text: problem.message.split("\n")[0], file: problem.file, name: undefined, ms: 0 });
  }

  /** 部品の木を動かし、ブラウザへ送る形にする */
  const manifestFor = (files: Set<string>) =>
    new Proxy(manifest, {
      get(_, key) {
        const reference = clientManifest[String(key)];
        if (!reference.id.startsWith("next")) files.add(reference.id);
        return reference;
      },
    });

  function renderFlight(model: unknown, scope: Scope): RenderResult {
    const failures: Failure[] = [];
    const clientFiles = new Set<string>();
    functionProps = [];
    const flight = rsc.Flight.renderToReadableStream(model, manifestFor(clientFiles), {
      signal: scope.request.aborted,
      onError: (error) => {
        if (scope.request.aborted.aborted) return undefined;
        const file = typeof error === "object" && error !== null ? thrownBy.get(error) : undefined;
        failures.push({ error, file });
        reportFailure(error, scope);
        return serverDigest(error, config.mode === "dev");
      },
    });
    return { flight, failures, clientFiles };
  }

  // ---- 応答 ----
  const baseHead = (request: RequestState, status: number, contentType: string): ResponseHead => ({
    id: request.source.id,
    status,
    contentType,
    headers: {},
    cookies: request.cookieChanges,
  });

  function finish(request: RequestState, status: number): void {
    post({ type: "end", id: request.source.id });
    // やめたリクエストの見出しは、「途中でやめた」のまま残す
    if (request.aborted.aborted) return;
    recorder.patch(request.log, {
      ms: Math.round(performance.now() - request.startedAt),
      status,
    });
  }

  /** afterに渡された処理。応答とは切り離して動かすので、失敗しても、送り終えた応答は変わらない */
  function runAfter(request: RequestState): void {
    while (request.after.length > 0) {
      const [task] = request.after.splice(0, 1);
      const scope: Scope = { ...scopeOf(request, "handler"), name: "after" };
      const end = recorder.here(scope, { kind: "after" });
      // asyncの中で始めると、待たずに投げたときも、同じcatchで受け取れる
      runIn(scope, async () => void (await task()))
        .catch((error: unknown) => reportFailure(error, scope))
        .finally(() => end());
    }
  }

  /** route.tsかproxyが返した物を、そのまま送る */
  async function sendResponse(request: RequestState, response: Response): Promise<void> {
    const { body, status, headers } = withoutBody(request, response);
    const contentType = headers.get("content-type") ?? "text/plain";
    post({ type: "head", head: { ...baseHead(request, status, contentType), headers: Object.fromEntries(headers) } });
    if (body) await eachText(body, (text) => post({ type: "html", id: request.source.id, text }));
    finish(request, status);
  }

  /** HEADには、GETの本文を除いて、見出しだけを返す */
  const withoutBody = (request: RequestState, response: Response): Response =>
    request.source.method === "HEAD" ? new Response(null, response) : response;

  function sendRedirect(request: RequestState, url: string, status: number): void {
    const target = url.replace("http://localhost:3000", "") || "/";
    recorder.add({ kind: "redirect", request: request.log, url: target, status, ms: 0 }, request.quiet);
    post({ type: "head", head: { ...baseHead(request, status, "text/plain"), location: target } });
    finish(request, status);
  }

  function rootElement(payload: RoutePayload, { phase }: Scope) {
    return ssr.JsxRuntime.jsx(clientParts.Router, { initial: { ...stateOf(payload), isPrerender: phase === "static" } });
  }

  /** はじめのHTML。枠（Suspenseの外側）ができた時点で送り始め、待っている所はあとから送る */
  async function renderHtml(
    flight: ReadableStream<Uint8Array>,
    scope: Scope,
    segments: readonly Segment[],
    failures: Failure[],
  ): Promise<{ html: ReadableStream<Uint8Array>; fallback: Fallback | null; status: number } | { redirect: { url: string; status: number } }> {
    const payload = await ssr.FlightClient.createFromReadableStream<RoutePayload>(flight);
    const attempt = async (use: Fallback | null) => {
      const seen = new Set<string>();
      const App = () => {
        fallback = use;
        ssrScope = scope;
        ssrSeen = seen;
        return rootElement(payload, scope);
      };
      return ssr.Fizz.renderToReadableStream(ssr.JsxRuntime.jsx(App, {}), {
        signal: scope.request.aborted,
        onError: (error) => {
          const digest = digestOf(error);
          if (digest || scope.request.aborted.aborted) return digest || undefined;
          // サーバーの部品ではなく、'use client'の部品がはじめのHTMLの途中で投げた
          if (use === null) reportFailure(error, { ...scope, file: ssrRunning });
          return undefined;
        },
      });
    };
    try {
      return { html: await attempt(null), fallback: null, status: payload.s };
    } catch (error) {
      if (digestOf(error) === SEARCH_BAILOUT) throw error;
      // 目印の無いエラーは、'use client'の部品が、はじめのHTMLの途中で投げた物。ブラウザで作り直せば出ることがある
      const inServer = digestOf(error) !== "";
      const digest = digestOf(error) || serverDigest(error, config.mode === "dev");
      const target = readRedirect(digest);
      if (target) return { redirect: target };
      const thrown = failures[0]?.file;
      const status = readHttpStatus(digest);
      const role = status === 403 ? "forbidden" : status === 401 ? "unauthorized" : status ? "not-found" : "error";
      const use: Fallback = {
        level: inServer ? boundaryLevel(segments, role, thrown) : -1,
        kind: status ? "http" : "error",
        status: status ?? 500,
        digest,
      };
      return { html: await attempt(use), fallback: use, status: use.status };
    }
  }

  async function sendDocument(match: RouteMatch | null, scope: Scope): Promise<void> {
    const { request } = scope;
    const { id, url } = request.source;
    let payload: RoutePayload;
    try {
      payload = runIn(scope, () =>
        match ? tree.pagePayload(match, scope, url) : tree.missingPayload(routing.root, scope, url),
      );
    } catch (error) {
      reportFailure(error, scope);
      await sendBroken(request, error);
      return;
    }
    const { flight, failures, clientFiles } = renderFlight(payload, scope);
    const [forBrowser, forHtml] = flight.tee();
    const buffered: string[] = [];
    let open = false;
    const flightDone = eachText(forBrowser, (text) => {
      if (open) post({ type: "flight", id, text });
      else buffered.push(text);
    });
    const segments = match?.route.segments ?? [routing.root];
    const made = await renderHtml(forHtml, scope, segments, failures);
    if ("redirect" in made) {
      sendRedirect(request, made.redirect.url, made.redirect.status);
      return;
    }
    post({ type: "head", head: { ...baseHead(request, made.status, "text/html"), fallback: made.fallback ?? undefined } });
    let checked = false;
    const htmlDone = eachText(made.html, (text) => {
      if (!checked && !made.fallback) {
        checked = true;
        checkShell(text, scope);
      }
      post({ type: "html", id, text });
    });
    post({ type: "delivered", id, files: [...clientFiles] });
    open = true;
    for (const text of buffered) post({ type: "flight", id, text });
    await Promise.all([htmlDone, flightDone]);
    post({ type: "delivered", id, files: [...clientFiles] });
    finish(request, made.status);
  }

  /** いちばん上のlayoutが、<html>と<body>を返しているか */
  function checkShell(html: string, scope: Scope): void {
    const missing = ["html", "body"].filter((tag) => !new RegExp(`<${tag}[\\s>]`).test(html));
    if (missing.length === 0) return;
    const root = routing.root.files.layout;
    tell(makeProblem("missing-html", missing.map((tag) => `<${tag}>`).join(" and "), { file: root }), scope);
  }

  async function sendBroken(request: RequestState, error: unknown): Promise<void> {
    const digest = serverDigest(error, config.mode === "dev").split(";")[1] ?? "";
    post({ type: "head", head: { ...baseHead(request, 500, "text/html"), fallback: { level: -1, kind: "error", status: 500, digest } } });
    post({
      type: "html",
      id: request.source.id,
      text: `<!DOCTYPE html><html id="__next_error__"><head></head><body><h1>This page couldn’t load</h1><p>A server error occurred. Reload to try again.</p><p>ERROR ${digest}</p></body></html>`,
    });
    finish(request, 500);
  }

  /** 画面を読み込み直さない移動。変わった区切りだけを作って返す */
  async function sendNavigation(match: RouteMatch | null, scope: Scope): Promise<void> {
    const { request } = scope;
    const { id, url, from } = request.source;
    const payload = runIn(scope, () =>
      match ? tree.pagePayload(match, scope, url, from) : tree.missingPayload(routing.root, scope, url, from),
    );
    const { flight, clientFiles } = renderFlight(payload, scope);
    post({ type: "head", head: baseHead(request, payload.s, "text/x-component") });
    await eachText(flight, (text) => {
      post({ type: "delivered", id, files: [...clientFiles] });
      post({ type: "flight", id, text });
    });
    finish(request, payload.s);
  }

  async function sendAction(match: RouteMatch | null, request: RequestState): Promise<void> {
    const { source } = request;
    const [label] = (source.action ?? "").split(":");
    const [file, exported] = label.split("#");
    const name = exported?.replace(/\$\d+$/, "") ?? "action";
    const scope: Scope = { ...scopeOf(request, "action"), file, name };
    const end = recorder.here(scope, { kind: "action" });
    let result: ActionPayload = { value: undefined };
    let target: string | null = null;
    try {
      const args = await rsc.Flight.decodeReply(fromWire(source.body), {});
      const fn = actions.get(source.action ?? "") ?? serverLayer.load(file)[exported];
      if (typeof fn !== "function") throw new Error(`Failed to find Server Action "${label}".`);
      result = { value: await track(runIn(scope, () => Promise.resolve(fn(...args))), scope) };
    } catch (error) {
      const redirected = readRedirect(digestOf(error));
      if (redirected) target = redirected.url;
      else result = { value: Promise.reject(error) };
    }
    end();
    if (target !== null) {
      recorder.add({ kind: "redirect", request: request.log, url: target, status: 303, ms: 0 });
      if (/^https?:/.test(target)) {
        post({ type: "head", head: { ...baseHead(request, 303, "text/plain"), location: target } });
        finish(request, 303);
        return;
      }
      request.source = { ...source, url: target };
      ({ pathname: request.pathname, search: request.search } = new URL(target, "http://localhost:3000"));
      match = resolveRoute(request);
      request.revalidated = true;
    }
    if (request.revalidated) {
      const view = scopeOf(request, "render");
      result.route = runIn(view, () =>
        match
          ? tree.pagePayload(match, view, request.source.url)
          : tree.missingPayload(routing.root, view, request.source.url),
      );
    }
    const { flight, clientFiles } = renderFlight(result, scopeOf(request, "render"));
    post({ type: "head", head: baseHead(request, target === null ? 200 : 303, "text/x-component") });
    await eachText(flight, (text) => post({ type: "flight", id: source.id, text }));
    post({ type: "delivered", id: source.id, files: [...clientFiles] });
    finish(request, target === null ? 200 : 303);
  }

  // ---- route.tsとproxy ----
  const handlerDeps = { layer: serverLayer, recorder, onProblem: tell };

  async function sendHandler(match: RouteMatch, request: RequestState): Promise<void> {
    const scope: Scope = { ...scopeOf(request, "handler"), file: match.route.file };
    const response = await callHandler(match, scope);
    const location = response.headers.get("location");
    if (location && response.status >= 300 && response.status < 400) {
      sendRedirect(request, location, response.status);
      return;
    }
    await sendResponse(request, response);
  }

  async function callHandler(match: RouteMatch, scope: Scope): Promise<Response> {
    try {
      const response = await runHandler(match, scope, handlerDeps, (params) =>
        exotic(track(Promise.resolve(params), scope), "params", (key) => key in params, (p) => tell(p, scope)),
      );
      if (response instanceof LabResponse) scope.request.cookieChanges.push(...response.setCookies);
      return response;
    } catch (error) {
      const digest = digestOf(error);
      const target = readRedirect(digest);
      if (target) return LabResponse.redirect(target.url, target.status);
      const status = readHttpStatus(digest);
      if (status) return new Response(null, { status });
      reportFailure(error, scope);
      return new Response(null, { status: 500 });
    }
  }

  /** サーバーの部品から、同じアプリのroute.tsを呼んだとき */
  async function selfFetch(url: string, init: RequestInit): Promise<Response> {
    const request = newRequest({
      id: `self${++apiCount}`,
      via: "fetch",
      method: init.method ?? "GET",
      url,
      headers: Object.fromEntries(new Headers(init.headers)),
      cookies: {},
      body: typeof init.body === "string" ? init.body : undefined,
    });
    request.log = recorder.request({ method: request.source.method, url, via: "fetch" });
    const match = resolveRoute(request);
    const response =
      match?.route.kind === "handler"
        ? await callHandler(match, { ...scopeOf(request, "handler"), file: match.route.file })
        : new Response("Not Found", { status: 404 });
    recorder.patch(request.log, { ms: Math.round(performance.now() - request.startedAt), status: response.status });
    runAfter(request);
    return withoutBody(request, response);
  }

  // ---- 受け付け ----
  /** 返事を待たずに別のページへ移ったリクエストを止める */
  function abort(id: string): void {
    const found = running.get(id);
    if (!found) return;
    running.delete(id);
    found.controller.abort();
    recorder.stop(found.request.log, "aborted");
    recorder.patch(found.request.log, { text: "aborted" });
  }

  async function handle(source: ServerRequest): Promise<void> {
    const controller = new AbortController();
    const request = newRequest(source, { aborted: controller.signal });
    running.set(source.id, { controller, request });
    request.log = recorder.request({ method: source.method, url: source.url, via: source.via });
    try {
      const redirected = await runProxy(request, scopeOf(request, "proxy"), handlerDeps, serverLayer.files);
      // proxyを待つあいだにやめたら、ページやroute.tsは動かさない
      if (controller.signal.aborted) return;
      if (redirected?.type === "redirect") {
        sendRedirect(request, redirected.url, redirected.status);
        return;
      }
      if (redirected?.type === "response") {
        await sendResponse(request, redirected.response);
        return;
      }
      const match = resolveRoute(request);
      if (match?.route.kind === "handler" && source.via !== "action") {
        await sendHandler(match, request);
        return;
      }
      const isPage = source.via !== "fetch";
      if (source.via === "action") await sendAction(match, request);
      else if (isPage && (await production.serve(match, request))) return;
      else if (source.via === "document") await sendDocument(match, scopeOf(request, "render"));
      else await sendNavigation(match, scopeOf(request, "render"));
      if (isPage) void production.validate(match, source.url);
    } catch (error) {
      if (controller.signal.aborted) return;
      reportFailure(error, scopeOf(request, "render"));
      await sendBroken(request, error);
    } finally {
      running.delete(source.id);
      runAfter(request);
    }
  }

  const production = createProduction({
    isProduction: () => config.mode === "production",
    cacheComponents: () => cacheComponents,
    routes: () => routing,
    now: () => nowMs() / 1000,
    layer: serverLayer,
    recorder,
    post,
    tell,
    data,
    tree,
    libs,
    newRequest,
    scopeOf,
    renderFlight,
    reportFailure,
    manifestFor,
    eachText,
    renderHtml,
    rootElement,
    setPageScope: (scope) => {
      ssrScope = scope;
      ssrSeen = new Set();
      fallback = null;
    },
    finish,
    runAfter,
    baseHead,
    pathTag,
  });

  function readConfig(): void {
    cacheComponents = false;
    hasAuthInterrupts = false;
    imageConfig = { remotePatterns: [] };
    const path = config.modules.find((m) => /^next\.config\./.test(m.path))?.path;
    if (!path) return;
    try {
      const settings = serverLayer.load(path).default as {
        cacheComponents?: boolean;
        experimental?: { authInterrupts?: boolean };
        images?: { remotePatterns?: ImageConfig["remotePatterns"]; domains?: string[] };
      };
      cacheComponents = settings?.cacheComponents === true;
      hasAuthInterrupts = settings?.experimental?.authInterrupts === true;
      imageConfig = {
        remotePatterns: [
          // new URL(…)で書いた物も、文字だけの形にそろえる
          ...(settings?.images?.remotePatterns ?? []).map(({ protocol, hostname, pathname }) => ({
            protocol,
            hostname,
            pathname,
          })),
          ...(settings?.images?.domains ?? []).map((hostname) => ({ hostname })),
        ],
      };
    } catch (error) {
      tell(problemOf(error, "build"), null);
    }
  }

  function setProject(next: ProjectConfig): void {
    // 学習者の書いた設定のファイルが終わらなくても届くように、読む前に知らせる
    post({ type: "reading" });
    config = next;
    env = readEnv(next.modules, next.mode);
    problemsTold.clear();
    // 開発中は、サーバーで動くファイルを書き換えたときに"use cache"の結果を捨てる。ビルドのし直しは、新しく始めるのと同じ
    if (serverLayer.update(next.modules) || next.mode === "production") data.forget();
    pageLayer.update(next.modules);
    routing = buildRoutes(next.modules.map((m) => m.path));
    production.reset();
    readConfig();
    post({ type: "configured", images: imageConfig, env: publicEnv(env) });
  }

  return (message) => {
    switch (message.type) {
      case "project":
        setProject(message.config);
        break;
      case "request": {
        const { via } = message.request;
        // 画面の側は、開き直すときと画面の中の移動で注意を消す（session.tsのforgetProblems）。同じときに、もう一度知らせる
        if (via === "document" || via === "navigation") {
          problemsTold.clear();
          serverLayer.forgetReported();
        }
        void handle(message.request);
        break;
      }
      case "abort":
        abort(message.id);
        break;
      case "reply":
        waiting.get(message.id)?.resolve({ status: message.status, json: message.json });
        waiting.delete(message.id);
        break;
      case "failed":
        waiting.get(message.id)?.reject(new Error("fetch failed"));
        waiting.delete(message.id);
        break;
      case "build":
        void production.build(message.id);
        break;
      case "clock":
        clockOffset += message.seconds;
        break;
      case "ping":
        post({ type: "pong", id: message.id });
        break;
    }
  };
}
