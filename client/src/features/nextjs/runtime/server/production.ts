import { CacheStore, formatSeconds, type Lifetime } from "../../core/cache";
import { makeProblem } from "../../core/problems";
import { matchRoute, type buildRoutes, type Params, type Route, type RouteMatch, type Segment } from "../../core/routes";
import type { BuildRow, Problem } from "../../core/types";
import { digestOf, isControlFlow } from "../errors";
import type { FlightServer, ServerLibs } from "../libs";
import type { Layer } from "../modules";
import type { Fallback, FromServer, ResponseHead, RoutePayload, ServerRequest } from "../protocol";
import type { Recorder, RequestState, Scope } from "./context";
import { runIn } from "./context";
import type { Data } from "./data";
import type { RenderResult } from "./index";
import type { Tree } from "./tree";

/** next buildで前もって画面を作り、next startでそれを返すまね */

interface SavedPage {
  html: string;
  flight: string;
  status: number;
  clientFiles: string[];
  /** 動的な所を空けたまま作った画面の、続きを作るための情報 */
  postponed: string | null;
}

interface Deps {
  isProduction: () => boolean;
  cacheComponents: () => boolean;
  routes: () => ReturnType<typeof buildRoutes>;
  now: () => number;
  layer: Layer;
  recorder: Recorder;
  post: (message: FromServer) => void;
  tell: (problem: Problem, scope?: Scope | null) => void;
  data: Data;
  tree: Tree;
  libs: ServerLibs;
  newRequest: (source: ServerRequest, extra?: Partial<RequestState>) => RequestState;
  scopeOf: (request: RequestState, phase: "static" | "render") => Scope;
  renderFlight: (model: unknown, scope: Scope) => RenderResult;
  /** 使った'use client'のファイルを、setに集める */
  manifestFor: (files: Set<string>) => Parameters<FlightServer["renderToReadableStream"]>[1];
  eachText: (stream: ReadableStream<Uint8Array>, onText: (text: string) => void) => Promise<void>;
  renderHtml: (
    flight: ReadableStream<Uint8Array>,
    scope: Scope,
    segments: readonly Segment[],
    failures: { error: unknown }[],
  ) => Promise<
    | { html: ReadableStream<Uint8Array>; fallback: Fallback | null; status: number }
    | { redirect: { url: string; status: number } }
  >;
  rootElement: (payload: RoutePayload) => unknown;
  setPageScope: (scope: Scope) => void;
  finish: (request: RequestState, status: number) => void;
  baseHead: (request: RequestState, status: number, contentType: string) => ResponseHead;
  sendDocument: (match: RouteMatch | null, scope: Scope) => Promise<void>;
  pathTag: (path: string) => string;
}

const FOREVER: Lifetime = { stale: 300, revalidate: Number.POSITIVE_INFINITY, expire: 365 * 24 * 3600 };

const turn = () => new Promise<void>((done) => void setTimeout(done, 0));

async function textOf(stream: ReadableStream<Uint8Array>): Promise<string> {
  return new Response(stream).text();
}

export function createProduction(deps: Deps) {
  const { layer, recorder, data, tree, libs, post, pathTag } = deps;
  const pages = new CacheStore<SavedPage>();
  data.onMark((tag, at, kind) => pages.mark(tag, at, kind));
  const validated = new Set<string>();
  const rebuilding = new Set<string>();
  /** URLの形ごとの、作り方 */
  let kinds = new Map<string, BuildRow["kind"]>();
  let count = 0;

  const sourceFor = (url: string): ServerRequest => ({
    id: `build${++count}`,
    via: "build",
    method: "GET",
    url,
    headers: {},
    cookies: {},
  });

  /** ページに書いた、`export const revalidate`などの設定 */
  function settingsOf(route: Route): { dynamic?: string; revalidate?: number | false } {
    const files = [...route.segments.flatMap((s) => s.files.layout ?? []), route.file];
    const settings: { dynamic?: string; revalidate?: number | false } = {};
    for (const file of files) {
      const { dynamic, revalidate } = layer.load(file);
      if (typeof dynamic === "string") settings.dynamic = dynamic;
      if (typeof revalidate === "number") settings.revalidate = revalidate;
    }
    return settings;
  }

  type Outcome =
    | { kind: "static"; page: SavedPage; life: Lifetime; tags: string[] }
    | { kind: "partial"; page: SavedPage; life: Lifetime; tags: string[] }
    | { kind: "dynamic" }
    | { kind: "blocked"; by: string | null; file?: string }
    | { kind: "failed" };

  const lifeOf = (request: RequestState, settings: { revalidate?: number | false }): Lifetime => {
    const used = request.life ?? FOREVER;
    const revalidate =
      typeof settings.revalidate === "number"
        ? Math.min(settings.revalidate, used.revalidate)
        : used.revalidate;
    return { ...used, revalidate, expire: Math.min(used.expire, FOREVER.expire) };
  };

  /** 画面を最後まで作る。途中で動的な物を使ったら、毎回作る画面とみなす */
  async function makeStatic(match: RouteMatch, request: RequestState): Promise<Outcome> {
    const settings = settingsOf(match.route);
    if (settings.dynamic === "force-dynamic" || settings.revalidate === 0) return { kind: "dynamic" };
    const scope = deps.scopeOf(request, "static");
    const payload = runIn(scope, () => tree.pagePayload(match, scope, request.source.url));
    const { flight, failures, clientFiles } = deps.renderFlight(payload, scope);
    const [a, b] = flight.tee();
    const saved = textOf(a);
    const made = await deps.renderHtml(b, scope, match.route.segments, failures).catch(() => null);
    const html = made && "html" in made ? await textOf(made.html) : "";
    const flightText = await saved;
    if (request.dynamic) return { kind: "dynamic" };
    if (failures.some(({ error }) => !isControlFlow(digestOf(error)))) return { kind: "failed" };
    if (!made || !("html" in made)) return { kind: "dynamic" };
    return {
      kind: "static",
      page: { html, flight: flightText, status: made.status, clientFiles: [...clientFiles], postponed: null },
      life: lifeOf(request, settings),
      tags: [...request.tags],
    };
  }

  /** Cache Components: 待たずに出せる所だけを作り、動的な所はSuspenseの代わりの表示で空けておく */
  async function makeShell(match: RouteMatch, request: RequestState): Promise<Outcome> {
    const scope = deps.scopeOf(request, "static");
    const payload = runIn(scope, () => tree.pagePayload(match, scope, request.source.url));
    const failures: unknown[] = [];
    const stop = new AbortController();
    const clientFiles = new Set<string>();
    const making = libs.rsc.flightPrerender(payload, deps.manifestFor(clientFiles), {
      signal: stop.signal,
      onError: (error) => {
        if (!stop.signal.aborted && !isControlFlow(digestOf(error))) failures.push(error);
        return digestOf(error) || undefined;
      },
    });
    // 残してある（または、いま計算している）データが、すべてそろうまで待つ
    for (let quiet = 0; quiet < 5; ) {
      await turn();
      quiet = data.computing() === 0 ? quiet + 1 : 0;
    }
    stop.abort();
    const { prelude } = await making;
    recorder.stop(request.log, "paused");
    const flightText = await textOf(prelude);
    if (failures.length > 0) return { kind: "failed" };
    const stopHtml = new AbortController();
    const root = await libs.ssr.FlightClient.createFromReadableStream<RoutePayload>(openStream(flightText));
    const App = () => {
      deps.setPageScope(scope);
      return deps.rootElement(root);
    };
    const drawing = libs.ssr.Fizz.prerender(libs.ssr.JsxRuntime.jsx(App, {}), {
      signal: stopHtml.signal,
      onError: () => undefined,
    });
    await turn();
    await turn();
    stopHtml.abort();
    const { prelude: shell, postponed } = await drawing;
    const html = await textOf(shell);
    if (postponed && !/<body[\s>]/.test(html))
      return { kind: "blocked", by: request.dynamic, file: request.dynamicFile };
    return {
      kind: postponed ? "partial" : "static",
      page: {
        html,
        flight: postponed ? "" : flightText,
        status: 200,
        clientFiles: [...clientFiles],
        postponed: postponed && JSON.stringify(postponed),
      },
      life: lifeOf(request, {}),
      tags: [...request.tags],
    };
  }

  /** 終わりの来ない流れ。届いていない所を、エラーではなく「待っている」とみなすため */
  const openStream = (text: string) =>
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(text));
      },
    });

  async function make(match: RouteMatch, url: string, quiet: boolean): Promise<Outcome> {
    const cacheComponents = deps.cacheComponents();
    const request = deps.newRequest(sourceFor(url), { quiet, holdDynamic: cacheComponents });
    request.route = match.route.pattern;
    if (!quiet) request.log = recorder.request({ method: "GET", url, via: "build" });
    const outcome = await (cacheComponents ? makeShell(match, request) : makeStatic(match, request));
    if (!quiet)
      recorder.patch(request.log, {
        ms: Math.round(performance.now() - request.startedAt),
        text: outcome.kind,
      });
    return outcome;
  }

  function save(pathname: string, route: string, outcome: Outcome): void {
    if (outcome.kind !== "static" && outcome.kind !== "partial") return;
    const { page, life, tags } = outcome;
    pages.set(pathname, {
      value: page,
      storedAt: deps.now(),
      life,
      tags: [...tags, pathTag(pathname), pathTag(route), pathTag("*")],
    });
  }

  /** generateStaticParamsの結果から、前もって作るURLを決める。無ければnull */
  async function urlsOf(route: Route): Promise<string[] | null> {
    const dynamicSegments = route.segments.filter((s) => s.param);
    if (dynamicSegments.length === 0) return [route.pattern];
    const files = [...route.segments.flatMap((s) => s.files.layout ?? []), route.file];
    const make = files.map((file) => layer.load(file).generateStaticParams).findLast((fn) => typeof fn === "function");
    if (typeof make !== "function") return null;
    const list = (await make({ params: {} })) as Params[];
    return list.map((params) => {
      const parts = route.segments
        .filter((s) => s.name && s.type !== "group")
        .map((s) => {
          if (!s.param) return s.name;
          const value = params[s.param];
          if (value === undefined || (s.type === "dynamic" && typeof value !== "string")) {
            deps.tell(makeProblem("static-params", route.pattern, { file: route.file }), null);
            throw Object.assign(new Error("static params"), { digest: "NEXT_STATIC_PARAMS" });
          }
          return [value].flat().map(encodeURIComponent).join("/");
        });
      return `/${parts.join("/")}`;
    });
  }

  async function build(): Promise<void> {
    pages.clear();
    kinds = new Map();
    const rows: BuildRow[] = [];
    let ok = true;
    const { routes } = deps.routes();
    const log = recorder.request({ url: "next build", via: "build" });
    const started = performance.now();
    try {
      for (const route of [...routes].sort((a, b) => a.pattern.localeCompare(b.pattern))) {
        if (route.kind === "handler") {
          rows.push({ path: route.pattern, kind: "dynamic" });
          continue;
        }
        const urls = await urlsOf(route);
        const targets = urls ?? (deps.cacheComponents() ? [route.pattern] : []);
        if (targets.length === 0) {
          rows.push({ path: route.pattern, kind: "dynamic" });
          kinds.set(route.pattern, "dynamic");
          continue;
        }
        for (const url of targets) {
          const match = matchRoute(routes, url);
          if (!match) continue;
          const outcome = await make(match, url, false);
          if (outcome.kind === "failed") ok = false;
          if (outcome.kind === "blocked") {
            ok = false;
            deps.tell(makeProblem("blocking-route", route.pattern, { file: outcome.file ?? route.file }), null);
            continue;
          }
          if (urls) save(url, route.pattern, outcome);
          const kind = outcome.kind === "static" || outcome.kind === "partial" ? outcome.kind : "dynamic";
          kinds.set(route.pattern, kind);
          const life = "life" in outcome && Number.isFinite(outcome.life.revalidate) ? outcome.life : null;
          rows.push({
            path: url,
            kind,
            ...(life && { revalidate: formatSeconds(life.revalidate), expire: formatSeconds(life.expire) }),
          });
        }
      }
    } catch (error) {
      ok = false;
      if (!isControlFlow(digestOf(error))) throw error;
    } finally {
      if ([...layer.files.keys()].some((path) => /^(src\/)?(proxy|middleware)\./.test(path)))
        rows.push({ path: "Proxy (Middleware)", kind: "proxy" });
      recorder.patch(log, { ms: Math.round(performance.now() - started), text: ok ? "done" : "failed" });
      post({ type: "built", rows, ok });
    }
  }

  async function sendSaved(page: SavedPage, match: RouteMatch, request: RequestState): Promise<void> {
    const { id, via } = request.source;
    if (via === "document") {
      post({ type: "head", head: deps.baseHead(request, page.status, "text/html") });
      post({ type: "html", id, text: page.html });
      post({ type: "delivered", id, files: page.clientFiles });
      if (page.postponed) {
        await sendRest(page.postponed, match, request);
        return;
      }
    } else post({ type: "head", head: deps.baseHead(request, page.status, "text/x-component") });
    post({ type: "delivered", id, files: page.clientFiles });
    post({ type: "flight", id, text: page.flight });
    deps.finish(request, page.status);
  }

  /** 空けておいた所だけを、リクエストのたびに作って送る */
  async function sendRest(postponed: string, match: RouteMatch, request: RequestState): Promise<void> {
    const { id, url } = request.source;
    const scope = deps.scopeOf(request, "render");
    request.resuming = true;
    const payload = runIn(scope, () => tree.pagePayload(match, scope, url));
    const { flight, clientFiles } = deps.renderFlight(payload, scope);
    const [forBrowser, forHtml] = flight.tee();
    const root = await libs.ssr.FlightClient.createFromReadableStream<RoutePayload>(forHtml);
    const App = () => {
      deps.setPageScope(scope);
      return deps.rootElement(root);
    };
    const html = await libs.ssr.Fizz.resume(libs.ssr.JsxRuntime.jsx(App, {}), JSON.parse(postponed), {
      onError: (error) => digestOf(error) || undefined,
    });
    await Promise.all([
      deps.eachText(html, (text) => post({ type: "html", id, text })),
      deps.eachText(forBrowser, (text) => post({ type: "flight", id, text })),
    ]);
    post({ type: "delivered", id, files: [...clientFiles] });
    deps.finish(request, 200);
  }

  function rebuild(match: RouteMatch, pathname: string): void {
    if (rebuilding.has(pathname)) return;
    rebuilding.add(pathname);
    make(match, pathname, false)
      .then((outcome) => save(pathname, match.route.pattern, outcome))
      .finally(() => rebuilding.delete(pathname));
  }

  /** 作り置きの画面で答えられたらtrue */
  async function serve(match: RouteMatch | null, request: RequestState): Promise<boolean> {
    if (!match) return false;
    if (!deps.isProduction()) return false;
    const { via } = request.source;
    const { pathname } = request;
    const { pattern } = match.route;
    let found = pages.get(pathname, deps.now());
    const kind = kinds.get(pattern);
    // generateStaticParamsに無かったURLは、はじめに開かれたときに作って残す。期限の切れた画面も作り直す
    if (!found && (kind === "static" || kind === "partial")) {
      const outcome = await make(match, pathname, false);
      save(pathname, pattern, outcome);
      found = pages.get(pathname, deps.now());
    } else if (found) {
      recorder.cache(deps.scopeOf(request, "render"), found.freshness === "stale" ? "stale" : "hit", {
        text: "page",
        url: pathname,
        file: match.route.file,
      });
      if (found.freshness === "stale") rebuild(match, pathname);
    }
    if (!found || (found.value.postponed && via !== "document")) {
      if (via !== "prefetch") return false;
      // 毎回作る画面は、前もって取りに行かない
      post({ type: "head", head: deps.baseHead(request, 204, "text/plain") });
      deps.finish(request, 204);
      return true;
    }
    await sendSaved(found.value, match, request);
    return true;
  }

  /** 開発中も、本番で前もって作れない書き方になっていないかを、画面を返したあとに調べる */
  async function validate(match: RouteMatch | null, url: string): Promise<void> {
    if (!match || deps.isProduction() || !deps.cacheComponents()) return;
    const { pattern, file } = match.route;
    if (validated.has(pattern)) return;
    validated.add(pattern);
    if (layer.load(file).instant === false) return;
    const outcome = await make(match, url, true).catch(() => null);
    if (outcome?.kind === "blocked")
      deps.tell(makeProblem("blocking-route", pattern, { file: outcome.file ?? file }), null);
  }

  return {
    build,
    serve,
    validate,
    reset() {
      pages.clear();
      validated.clear();
      kinds = new Map();
    },
  };
}
