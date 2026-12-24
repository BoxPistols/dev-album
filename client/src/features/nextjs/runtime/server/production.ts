import { CacheStore, formatSeconds, type Lifetime } from "../../core/cache";
import { LabError, makeProblem, type ProblemCode } from "../../core/problems";
import { matchRoute, type buildRoutes, type Route, type RouteMatch, type Segment } from "../../core/routes";
import type { BuildRow, Problem } from "../../core/types";
import { digestOf, isControlFlow, problemOf, SEARCH_BAILOUT } from "../errors";
import type { FlightServer, ServerLibs } from "../libs";
import type { Layer } from "../modules";
import type { Fallback, FromServer, ResponseHead, RoutePayload, ServerRequest } from "../protocol";
import type { Phase, Recorder, RequestState, Scope } from "./context";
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
  /** 値が決まらない物として作った、動的な区切りの名前 */
  open: readonly string[];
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
  scopeOf: (request: RequestState, phase: Phase) => Scope;
  renderFlight: (model: unknown, scope: Scope) => RenderResult;
  reportFailure: (error: unknown, scope: Scope) => void;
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
  rootElement: (payload: RoutePayload, scope: Scope) => unknown;
  setPageScope: (scope: Scope) => void;
  finish: (request: RequestState, status: number) => void;
  /** after()に渡された処理を動かす */
  runAfter: (request: RequestState) => void;
  baseHead: (request: RequestState, status: number, contentType: string) => ResponseHead;
  pathTag: (path: string) => string;
}

/** 前もって作る画面。openは、まだ値の決まらない動的な区切りの名前 */
interface Target {
  url: string;
  open: readonly string[];
}

interface Plan {
  targets: Target[];
  /** 一覧に無いURLも、はじめに開かれたときに作って残すか */
  keepsOthers: boolean;
}

/** 値がまだ分からない組もあるので、確かめるまでは型を決めない */
type GivenParams = Record<string, unknown>;

const SEARCH = "useSearchParams()";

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
  /** URLの形ごとの、ビルドの一覧に無かったURLの作り方 */
  let kinds = new Map<string, Pick<SavedPage, "open"> & { kind: BuildRow["kind"] }>();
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
  function settingsOf(route: Route): { dynamic?: string; revalidate?: number } {
    const files = [...route.segments.flatMap((s) => s.files.layout ?? []), route.file];
    const settings: ReturnType<typeof settingsOf> = {};
    for (const file of files) {
      const { dynamic, revalidate } = layer.load(file);
      if (typeof dynamic === "string") settings.dynamic = dynamic;
      // layoutとpageの両方に書いてあるときは、短いほうに合わせる
      if (typeof revalidate === "number")
        settings.revalidate = Math.min(settings.revalidate ?? revalidate, revalidate);
    }
    return settings;
  }

  type Outcome =
    | { kind: "static"; page: SavedPage; life: Lifetime; tags: string[] }
    | { kind: "partial"; page: SavedPage; life: Lifetime; tags: string[] }
    /** byは、使った動的な物の名前。設定で決めたときはnull */
    | { kind: "dynamic"; by: string | null }
    | { kind: "blocked"; by: string | null; file?: string }
    | { kind: "failed" };

  const lifeOf = (request: RequestState, settings: { revalidate?: number }): Lifetime => {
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
    if (settings.dynamic === "force-dynamic" || settings.revalidate === 0) return { kind: "dynamic", by: null };
    const scope = deps.scopeOf(request, "static");
    const payload = runIn(scope, () => tree.pagePayload(match, scope, request.source.url));
    const { flight, failures, clientFiles } = deps.renderFlight(payload, scope);
    const [a, b] = flight.tee();
    const saved = textOf(a);
    let searched = false;
    const made = await deps.renderHtml(b, scope, match.route.segments, failures).catch((error: unknown) => {
      searched = digestOf(error) === SEARCH_BAILOUT;
      return null;
    });
    const html = made && "html" in made ? await textOf(made.html) : "";
    const flightText = await saved;
    if (request.dynamic) return { kind: "dynamic", by: request.dynamic };
    if (searched) return { kind: "blocked", by: SEARCH };
    if (failures.some(({ error }) => !isControlFlow(digestOf(error)))) return { kind: "failed" };
    if (!made || !("html" in made)) return { kind: "dynamic", by: null };
    return {
      kind: "static",
      page: { html, flight: flightText, status: made.status, clientFiles: [...clientFiles], postponed: null, open: [] },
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
        if (!stop.signal.aborted && !isControlFlow(digestOf(error))) {
          failures.push(error);
          deps.reportFailure(error, scope);
        }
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
      return deps.rootElement(root, scope);
    };
    const drawing = libs.ssr.Fizz.prerender(libs.ssr.JsxRuntime.jsx(App, {}), {
      signal: stopHtml.signal,
      onError: (error) => digestOf(error) || undefined,
    });
    const drawn = drawing.catch((error: unknown) => {
      if (digestOf(error) === SEARCH_BAILOUT) return null;
      throw error;
    });
    // 失敗は、中断したあとのawaitで受け取る
    drawn.catch(() => {});
    await turn();
    await turn();
    stopHtml.abort();
    const done = await drawn;
    if (!done) return { kind: "blocked", by: SEARCH };
    const { prelude: shell, postponed } = done;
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
        open: request.openParams,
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

  async function make(
    match: RouteMatch,
    url: string,
    { open, quiet = false }: Pick<Target, "open"> & { quiet?: boolean },
  ): Promise<Outcome> {
    const cacheComponents = deps.cacheComponents();
    const request = deps.newRequest(sourceFor(url), { quiet, holdDynamic: cacheComponents, openParams: open });
    request.route = match.route.pattern;
    if (!quiet) request.log = recorder.request({ method: "GET", url, via: "build" });
    const outcome = await (cacheComponents ? makeShell(match, request) : makeStatic(match, request));
    if (quiet) return outcome;
    recorder.patch(request.log, {
      ms: Math.round(performance.now() - request.startedAt),
      text: outcome.kind,
    });
    // 作り置きの画面を返すときには動かないので、作ったときに動かす
    if (outcome.kind === "static" || outcome.kind === "partial") deps.runAfter(request);
    return outcome;
  }

  /** generationは、作り始めたときのバージョン。書き換える前のコードで作った画面は残さない */
  function save(pathname: string, route: string, outcome: Outcome, generation: number): void {
    if (generation !== data.generation()) return;
    if (outcome.kind !== "static" && outcome.kind !== "partial") return;
    const { page, life, tags } = outcome;
    pages.set(pathname, {
      value: page,
      storedAt: deps.now(),
      life,
      tags: [...tags, pathTag(pathname), pathTag(route), pathTag("*")],
    });
  }

  const namesOf = (route: Route): string[] => route.segments.flatMap(({ param }) => param ?? []);

  /** 知らせずに組み立てを止めるエラー */
  const stopped = (reason: string) => Object.assign(new Error(reason), { digest: "NEXT_STATIC_PARAMS" });

  /** 知らせてから、組み立てを止める */
  function stopFor(code: ProblemCode, detail: string, file: string): never {
    deps.tell(makeProblem(code, detail, { file }), null);
    throw stopped(code);
  }

  /** generateStaticParamsを上のlayoutから順に呼び、親の値ごとに、子の値をつなぐ */
  async function readParams(route: Route, request: RequestState): Promise<{ list: GivenParams[]; keepsOthers: boolean }> {
    let list: GivenParams[] = [];
    let keepsOthers = false;
    const places = [
      ...route.segments.map(({ param, files }) => ({ param, file: files.layout })),
      { param: undefined, file: route.file },
    ];
    for (const { param, file } of places) {
      const run = file && layer.load(file).generateStaticParams;
      if (!file || typeof run !== "function") {
        if (param) keepsOthers = false;
        continue;
      }
      keepsOthers = true;
      const scope: Scope = { ...deps.scopeOf(request, "handler"), file, name: "generateStaticParams" };
      const next: GivenParams[] = [];
      for (const parent of list.length > 0 ? list : [{}]) {
        const made = (await runIn(scope, () => run({ params: parent }))) as GivenParams[];
        if (request.generation !== data.generation()) throw stopped("code changed");
        if (made.length === 0 && deps.cacheComponents()) stopFor("empty-static-params", "", file);
        next.push(...made.map((own) => ({ ...parent, ...own })));
        if (made.length === 0 && list.length > 0) next.push(parent);
      }
      list = next;
    }
    return { list, keepsOthers };
  }

  /** 1組の値を、上の区切りから順に並べる。まだ決まらない区切りの前で止める */
  function valuesOf(route: Route, params: GivenParams): (string | string[])[] {
    const values: (string | string[])[] = [];
    for (const { type, param } of route.segments) {
      if (!param) continue;
      let value = params[param];
      // [[...slug]]は、undefinedなどでも、省いたURLを指す
      if (type === "optional" && param in params && (value ?? false) === false) value = [];
      if (!value && deps.cacheComponents()) break;
      if (type === "dynamic" ? typeof value !== "string" : !Array.isArray(value))
        stopFor(
          "static-params",
          `(${param}) was not provided as ${type === "dynamic" ? "a string" : "an array"} received ${typeof value} in generateStaticParams for ${route.pattern}`,
          route.file,
        );
      if (!value) break;
      values.push(value as string | string[]);
    }
    return values;
  }

  function targetOf(route: Route, values: readonly (string | string[])[]): Target {
    let at = 0;
    const parts = route.segments
      .filter(({ name, type }) => name && type !== "group")
      .map(({ name, param }) => {
        const value = param && values[at++];
        return value ? [value].flat().map(encodeURIComponent).join("/") : name;
      });
    return { url: `/${parts.filter(Boolean).join("/")}`, open: namesOf(route).slice(values.length) };
  }

  /** どのURLを前もって作るか */
  async function planOf(route: Route, request: RequestState): Promise<Plan> {
    const names = namesOf(route);
    if (names.length === 0) return { targets: [targetOf(route, [])], keepsOthers: false };
    const { list, keepsOthers } = await readParams(route, request);
    const isShell = deps.cacheComponents();
    // 値の足りない組が1つでもあると、Cache Components以外では、開かれるまで何も作らない
    if (!isShell && !list.every((params) => names.every((name) => name in params))) return { targets: [], keepsOthers };
    const targets = new Map<string, Target>();
    const add = (values: readonly (string | string[])[]) => {
      const target = targetOf(route, values);
      targets.set(target.url, target);
    };
    // Cache Componentsでは、値の決まった区切りまでの型枠（/shop/books/[product]など）も作る
    if (isShell) add([]);
    for (const params of list) {
      const values = valuesOf(route, params);
      if (isShell) values.forEach((_, i) => add(values.slice(0, i + 1)));
      else if (values.length === names.length) add(values);
    }
    return { targets: [...targets.values()], keepsOthers: keepsOthers || (!isShell && targets.size > 0) };
  }

  /** 1つのページを前もって作り、表に行を足す。前もって作れなければfalse */
  async function buildRoute(route: Route, request: RequestState, rows: BuildRow[]): Promise<boolean> {
    const { generation } = request;
    const { pattern, file } = route;
    const { targets, keepsOthers } = await planOf(route, request);
    const own: BuildRow[] = [];
    let ok = true;
    let others: BuildRow["kind"] = keepsOthers ? "static" : "dynamic";
    for (const { url, open } of targets) {
      const match = matchRoute(deps.routes().routes, url);
      if (!match) continue;
      const path = decodeURIComponent(url);
      const outcome = await make(match, url, { open });
      if (generation !== data.generation()) return false;
      if (outcome.kind === "failed") {
        ok = false;
        continue;
      }
      if (outcome.kind === "blocked") {
        // 値の決まったURLを別に作るなら、型枠は空でもよい
        if (targets.some((other) => other.open.length < open.length)) {
          own.push({ path, kind: "partial" });
          continue;
        }
        tellBlocked(outcome, route);
        ok = false;
        continue;
      }
      const { kind } = outcome;
      // 1つでも毎回作る画面になったら、一覧に無いURLも毎回作る
      if (url === pattern || kind === "dynamic") others = kind;
      if (kind === "dynamic") continue;
      if (open.length === 0) save(url, pattern, outcome, generation);
      const { revalidate, expire } = outcome.life;
      own.push({
        path,
        kind,
        ...(Number.isFinite(revalidate) && { revalidate: formatSeconds(revalidate), expire: formatSeconds(expire) }),
      });
    }
    // Cache Componentsで、最後の区切りの一覧が無いページは、その値を待つ所を空けたまま作る
    kinds.set(pattern, { kind: others, open: keepsOthers ? [] : namesOf(route) });
    const hasPattern = own.some(({ path }) => path === pattern);
    if (ok && !hasPattern && (others === "dynamic" || own.length === 0)) own.unshift({ path: pattern, kind: others });
    rows.push(...own);
    return ok;
  }

  function tellBlocked({ by, file }: Extract<Outcome, { kind: "blocked" }>, route: Route): void {
    const code = by === SEARCH ? "search-suspense" : "blocking-route";
    deps.tell(makeProblem(code, route.pattern, { file: file ?? route.file }), null);
  }

  async function build(id: number): Promise<void> {
    pages.clear();
    kinds = new Map();
    const rows: BuildRow[] = [];
    let ok = true;
    const { routes } = deps.routes();
    const request = deps.newRequest(sourceFor("/"));
    request.log = recorder.request({ url: "next build", via: "build" });
    const isCurrent = () => request.generation === data.generation();
    try {
      for (const route of [...routes].sort((a, b) => a.pattern.localeCompare(b.pattern))) {
        if (!isCurrent()) break;
        if (route.kind === "handler") rows.push({ path: route.pattern, kind: "dynamic" });
        else if (!(await buildRoute(route, request, rows))) ok = false;
      }
    } catch (error) {
      ok = false;
      if (isCurrent() && !isControlFlow(digestOf(error))) deps.tell(problemOf(error, "server"), null);
    }
    const ms = Math.round(performance.now() - request.startedAt);
    // 作っているあいだに書き換えられたら、あとから始めたビルドに任せる
    if (!isCurrent()) {
      recorder.patch(request.log, { ms, text: "aborted" });
      return;
    }
    if ([...layer.files.keys()].some((path) => /^(src\/)?(proxy|middleware)\./.test(path)))
      rows.push({ path: "Proxy (Middleware)", kind: "proxy" });
    recorder.patch(request.log, { ms, text: ok ? "done" : "failed" });
    post({ type: "built", id, rows, ok });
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
      return deps.rootElement(root, scope);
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

  function rebuild(match: RouteMatch, pathname: string, { open }: SavedPage): void {
    if (rebuilding.has(pathname)) return;
    rebuilding.add(pathname);
    const generation = data.generation();
    make(match, pathname, { open })
      .then((outcome) => save(pathname, match.route.pattern, outcome, generation))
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
    const { kind, open = [] } = kinds.get(pattern) ?? {};
    // generateStaticParamsに無かったURLは、はじめに開かれたときに作って残す。期限の切れた画面も作り直す
    if (!found && (kind === "static" || kind === "partial")) {
      const outcome = await make(match, pathname, { open });
      // 前もって作る画面と決まっているので、あとから毎回作る画面には変えられない
      if (outcome.kind === "dynamic" && outcome.by)
        throw new LabError("static-to-dynamic", `${pathname}, reason: ${outcome.by}`);
      save(pathname, pattern, outcome, request.generation);
      found = pages.get(pathname, deps.now());
    } else if (found) {
      recorder.cache(deps.scopeOf(request, "render"), found.freshness === "stale" ? "stale" : "hit", {
        text: "page",
        url: pathname,
        file: match.route.file,
      });
      if (found.freshness === "stale") rebuild(match, pathname, found.value);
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
    const request = deps.newRequest(sourceFor(url), { quiet: true });
    const outcome = await planOf(match.route, request)
      .then(({ targets }) => {
        // 一覧を返しているページでは、開いたURLの値も決まっている物として調べる
        const open = targets.some((target) => target.open.length === 0) ? [] : namesOf(match.route);
        return make(match, url, { open, quiet: true });
      })
      .catch(() => null);
    if (outcome?.kind === "blocked" && request.generation === data.generation()) tellBlocked(outcome, match.route);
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
