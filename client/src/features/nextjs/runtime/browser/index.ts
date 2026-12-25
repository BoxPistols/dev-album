import type { HydrationOptions } from "react-dom/client";
import type { ImageConfig } from "../../core/image";
import { makeProblem } from "../../core/problems";
import type { CompiledModule, LabAsset, Problem } from "../../core/types";
import { apiResponse, untilAborted } from "../api-response";
import { createClientParts, resolveHref, stateOf, type RouterState } from "../client-parts";
import { digestOf, isControlFlow, problemOf } from "../errors";
import { inspect } from "../inspect";
import { toWire, type BrowserLibs, type CallServer } from "../libs";
import { asModule, Layer, type ModuleExports, PLAIN_AWAIT } from "../modules";
import type { ActionPayload, Fallback, FromPage, ResponseHead, RoutePayload, ToPage, WireBody } from "../protocol";
import { createImages } from "./images";
import { createOuter } from "./outer";

/** 画面のiframeの中で動く。届いたHTMLを表示し、'use client'の部品を動かす */

export interface PageConfig {
  /** このページを始めたリクエスト */
  document: string;
  entry: string;
  url: string;
  modules: CompiledModule[];
  env: Record<string, string>;
  assets: Record<string, LabAsset>;
  images: ImageConfig;
  prefetch: boolean;
  /** 模擬環境が足す見た目 */
  baseCss: string;
  /** Tailwindのブラウザ用のファイルと、渡すCSS。使わない見本ではnull */
  tailwind: { script: string; css: string } | null;
}

interface Stream {
  id: string;
  head: Promise<ResponseHead>;
  onHead: (head: ResponseHead) => void;
  flight: ReadableStream<Uint8Array>;
  push: (text: string) => void;
  body: string;
  /** 最後まで届けばtrue、途中で切れたらfalse */
  ended: Promise<boolean>;
  end: () => void;
  /** 返事が途中で切れた */
  fail: () => void;
}

/** 通信の失敗。理由は枠の外側が知らせるので、学習者のコードが受け止めなくても、画面からは知らせない */
const lost = new WeakSet<object>();
function networkError(message: "Failed to fetch" | "network error"): TypeError {
  const error = new TypeError(message);
  lost.add(error);
  return error;
}
const isLost = (error: unknown) => typeof error === "object" && error !== null && lost.has(error);
/** 通信の失敗なら、いまの画面のままにする */
function nullIfLost(error: unknown): null {
  if (isLost(error)) return null;
  throw error;
}

function openStream(id: string): Stream {
  const encoder = new TextEncoder();
  let onHead: Stream["onHead"] = () => {};
  let push: Stream["push"] = () => {};
  let close = () => {};
  let cut: (error: Error) => void = () => {};
  let done: (isWhole: boolean) => void = () => {};
  let noHead: (error: Error) => void = () => {};
  const head = new Promise<ResponseHead>((resolve, reject) => {
    onHead = resolve;
    noHead = reject;
  });
  // 誰も待っていないときまで、受け止めていない失敗にはしない
  head.catch(() => {});
  const ended = new Promise<boolean>((resolve) => (done = resolve));
  const flight = new ReadableStream<Uint8Array>({
    start(controller) {
      push = (text) => controller.enqueue(encoder.encode(text));
      close = () => controller.close();
      cut = (error) => controller.error(error);
    },
  });
  return {
    id,
    head,
    onHead,
    flight,
    push,
    body: "",
    ended,
    end: () => {
      close();
      done(true);
    },
    fail: () => {
      noHead(networkError("Failed to fetch"));
      cut(networkError("network error"));
      done(false);
    },
  };
}

/** はじめの区切りのHTMLを読み終えたときに呼ぶ関数の名前 */
const PARSED = "__NEXTLAB_PARSED__";

const ORIGIN = "http://localhost:3000";

/** 移し合いが続くとき、fetchがあきらめるまでの回数 */
const MAX_REDIRECTS = 20;

export function startBrowser(
  libs: BrowserLibs,
  config: PageConfig,
  post: (message: FromPage) => void,
  /** 文書を開き直したあとに呼ぶ。document.openは、windowに付けた受け口も外すため */
  onReopen: () => void,
): (message: ToPage) => void {
  const { React, JsxRuntime, ReactDOM, ReactDOMClient, FlightClient } = libs.browser;
  const streams = new Map<string, Stream>();
  const api = new Map<string, { resolve: (value: Response) => void; reject: (error: Error) => void }>();
  let count = 0;
  const nextId = () => `${config.document}.${++count}`;

  let fallback: Fallback | null = null;
  let setRouter: ((next: RouterState) => void) | null = null;
  let state: RouterState | null = null;
  let entry = config.entry;
  /** いま見えている画面を出した移動。URLを変えても、新しい画面に替わるまでは前のまま */
  let shown = config.entry;
  /** 最後に読んだ「戻る」「進む」の番号 */
  let restored = 0;
  let hydrated = false;
  /** 戻る・進むで使う、前に表示した画面と、そのときの状態コード */
  const history = new Map<string, { state: RouterState; status: number }>();
  /** 前もって取りに行った画面 */
  const prefetched = new Map<string, Promise<RoutePayload | null>>();

  const tell = (problem: Problem) => post({ type: "problem", problem });
  const tellError = (error: unknown, where?: { file?: string }) => {
    if (!isLost(error)) tell(problemOf(error, "browser", where));
  };
  const currentUrl = () => state?.url ?? config.url;
  const resolveUrl = (href: string) => resolveHref(href, currentUrl());

  // ---- 通信 ----
  function send(request: Omit<Extract<FromPage, { type: "request" }>["request"], "id">): Stream {
    const id = nextId();
    const stream = openStream(id);
    streams.set(id, stream);
    post({ type: "request", request: { id, ...request } });
    return stream;
  }

  /** 相対のURLを、このサイトのページではなく、小さなブラウザのURLから数える */
  class LabRequest extends Request {
    constructor(input: string | URL | Request, init?: RequestInit) {
      super(input instanceof Request ? input : new URL(resolveUrl(String(input)), ORIGIN), init);
    }
  }

  interface Exchange {
    url: string;
    method: string;
    headers: Headers;
    body: WireBody | undefined;
  }

  async function pageFetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
    const given = input instanceof Request ? input : null;
    const signal = init.signal ?? given?.signal;
    signal?.throwIfAborted();
    // 2つ目の引数に書いた見出しは、Requestの見出しに足すのではなく、まるごと置き換える
    const headers = new Headers(init.headers ?? given?.headers);
    const { body, type } = await readBody(init.body ?? (given?.body ? given : null));
    // FormDataは、サーバーで組み立て直すときに区切りの文字が変わる。元の区切りが入った見出しは送らない
    if (typeof body === "object" && headers.get("content-type") === type) headers.delete("content-type");
    else if (type && !headers.has("content-type")) headers.set("content-type", type);
    const answer = exchange({
      url: resolveUrl(given ? given.url : String(input)),
      method: (init.method ?? given?.method ?? "GET").toUpperCase(),
      headers,
      body,
    });
    return untilAborted(answer, signal);
  }

  async function exchange({ url, method, headers, body }: Exchange, hops = 0): Promise<Response> {
    if (/^https?:/.test(url)) {
      const id = nextId();
      const answer = new Promise<Response>((resolve, reject) => api.set(id, { resolve, reject }));
      post({ type: "api", id, method, url, body: typeof body === "string" ? body : null });
      return answer;
    }
    const stream = send({ via: "fetch", method, url, headers: Object.fromEntries(headers), body });
    const { status, location, headers: received } = await stream.head;
    if (location) {
      if (hops === MAX_REDIRECTS) throw new TypeError("Failed to fetch");
      const next = { url: resolveUrl(location), headers };
      // 307と308は同じ送り方のまま、303とPOSTへの301・302はGETに変えて、送り直す
      const asGet = status === 303 || (method === "POST" && status < 303);
      if (asGet) headers.delete("content-type");
      return exchange(asGet ? { ...next, method: "GET", body: undefined } : { ...next, method, body }, hops + 1);
    }
    const isWhole = await stream.ended;
    const empty = status === 204 || status === 304;
    if (!isWhole && !empty) return cutResponse({ status, headers: received });
    return new Response(empty ? null : stream.body, { status, headers: received });
  }

  // ---- 画面の移動 ----
  let latest = 0;
  /** 画面の移動のために、最後に出したリクエスト */
  let asked: string | null = null;
  /** 読み込んでいる途中の画面。待つ間にrefresh()を呼ばれても、行き先を忘れないために覚える */
  let heading: { url: string; move: Move } | null = null;

  /** 新しい移動を始める。前の移動の返事は、本物と同じく最後まで届くが、もう使わない */
  function begin(): number {
    if (asked) post({ type: "dropped", id: asked });
    asked = null;
    heading = null;
    return ++latest;
  }

  /** alsoは、画面の入れ替えと同時に行うこと */
  function show(next: RouterState, status: number, also?: () => void): void {
    const routed = { ...next, entry };
    state = routed;
    history.set(entry, { state: routed, status });
    React.startTransition(() => {
      setRouter?.(routed);
      also?.();
    });
  }

  type Move = "push" | "replace" | null;

  /** 読み込んだ木を、いまの画面に重ねる。URLの表示も変える */
  function commit(payload: RoutePayload, move: Move, also?: () => void): void {
    const status = payload.s;
    if (move) {
      entry = nextId();
      post({ type: "moved", url: payload.u, replace: move === "replace", entry, restored, status });
    } else post({ type: "status", status });
    // 移動を始めたときに注意が消えているので、次の画面でもう一度知らせる
    layer.forgetReported();
    show(stateOf(payload, state ?? undefined), status, also);
  }

  /** 画面の木を読み込む。urlは、移された先のURL。ページではない返事や、外のURLへ移されたときは、payloadがnull */
  async function load(
    url: string,
    via: "navigation" | "prefetch",
    keep: boolean,
    hops = 0,
  ): Promise<{ payload: RoutePayload | null; url: string }> {
    const from = keep ? state?.segs.map((seg) => seg.k) : [];
    const ticket = latest;
    const stream = send({ via, method: "GET", url, from });
    if (via === "navigation") asked = stream.id;
    const { location, contentType } = await stream.head;
    // 前もって取りに行くときは、移された先までは追わない
    if (location && via === "navigation" && ticket === latest) {
      const target = resolveHref(location, url);
      if (isOutside(target) || hops === MAX_REDIRECTS) return { payload: null, url: target };
      return load(target, via, keep, hops + 1);
    }
    const payload = contentType === "text/x-component" ? await readTree(stream.flight) : null;
    // 作り置きの画面に入っているのは、作ったときのURL。?より後ろは、いま開いたURLにしか無い
    return { payload: payload && { ...payload, u: url }, url };
  }

  const isOutside = (url: string) => /^[a-z]+:/i.test(url);

  /** 画面を読み込んで替える。moveがnullなら、履歴のいまの場所の取り直し。keepなら、変わらないlayoutは頼まない */
  async function visit(url: string, move: Move, keep: boolean, also?: () => void): Promise<void> {
    const ticket = begin();
    heading = { url, move };
    const early = move && prefetched.get(url.split("#")[0]);
    const ready = early && (await early);
    if (ticket !== latest) return;
    const found = ready ? { payload: { ...ready, u: url }, url } : await load(url, "navigation", keep).catch(nullIfLost);
    if (ticket !== latest) return;
    heading = null;
    if (!found) return;
    // 取り直した先で別のURLへ移されたら、同じ場所をその画面に替える
    if (found.payload) commit(found.payload, move ?? (found.url === url ? null : "replace"), also);
    // ページではないURL（route.tsなど）は、読み込み直して開く
    else post({ type: "load", url: found.url, replace: move !== "push" });
  }

  function navigate(href: string, move: "push" | "replace"): void {
    const url = resolveUrl(href);
    if (isOutside(url)) post({ type: "load", url });
    else void visit(url, move, true);
  }

  let refreshing: Promise<void> | null = null;

  /** 移動の途中なら、移る先のほうを取り直す */
  function refresh(also?: () => void): void {
    const { url, move } = heading ?? { url: currentUrl(), move: null };
    prefetched.clear();
    const task: Promise<void> = visit(url, move, false, also).finally(() => {
      if (refreshing === task) refreshing = null;
    });
    refreshing = task;
  }

  const router = {
    push: (href: string) => navigate(href, "push"),
    replace: (href: string) => navigate(href, "replace"),
    refresh: () => refresh(),
    back: () => post({ type: "history", delta: -1 }),
    forward: () => post({ type: "history", delta: 1 }),
    prefetch: (href: string) => {
      const url = resolveUrl(href).split("#")[0];
      if (!config.prefetch || prefetched.has(url)) return;
      prefetched.set(url, load(url, "prefetch", false).then(({ payload }) => payload).catch(nullIfLost));
    },
  };

  // ---- Server Actions ----
  let queue: Promise<unknown> = Promise.resolve();
  const callServer: CallServer = (id, args) => {
    const run = async () => {
      const body = toWire(await FlightClient.encodeReply(args));
      const url = currentUrl();
      const stream = send({ via: "action", method: "POST", url, action: id, body });
      const head = await stream.head;
      if (head.location) {
        post({ type: "load", url: head.location });
        return undefined;
      }
      const result = await FlightClient.createFromReadableStream<ActionPayload>(stream.flight, { callServer });
      if (result.route) {
        prefetched.clear();
        const { route } = result;
        // 作り直した木があれば、戻るときに古い画面を出さない
        for (const key of history.keys()) if (key !== entry) history.delete(key);
        // 待つ間に別の画面へ移り始めていたら、前の画面へは戻さず、その画面を取り直す
        if (heading || currentUrl() !== url) refresh();
        else commit(route, route.u === url ? null : "push");
      }
      return result.value;
    };
    // 前の処理が終わってから、次を送る
    const answer = queue.then(run, run);
    queue = answer.catch(() => {});
    return answer;
  };

  // ---- 'use client'の部品 ----
  const runs = new Set<string>();
  const parts = createClientParts({
    React,
    JsxRuntime,
    isServer: false,
    router,
    retry: refresh,
    imageConfig: () => config.images,
    fallback: () => fallback,
    onRouter: (set) => (setRouter = set),
    onShown: (state) => {
      shown = state.entry ?? shown;
      soon();
    },
    refreshing: () => refreshing,
    onProblem: tell,
    prefetchLinks: () => config.prefetch,
    componentOf: (component) => layer.componentOf(component),
  });

  const outer = createOuter(
    {
      origin: ORIGIN,
      url: currentUrl,
      open: (href, replace) => post({ type: "load", url: resolveUrl(href), ...(replace && { replace }) }),
      reload: () => post({ type: "load", url: currentUrl(), replace: true }),
    },
    { fetch: pageFetch, Request: LabRequest },
  );

  const externals: Record<string, ModuleExports> = {
    react: asModule({ ...React, default: React }),
    "react-dom": asModule({ ...ReactDOM, default: ReactDOM }),
    "client-only": {},
    next: {},
    ...parts.modules,
  };
  const fonts = new Proxy<ModuleExports>(
    {},
    {
      get: (_, name) =>
        name === "__esModule"
          ? true
          : () => {
              const id = String(name).toLowerCase();
              return { className: `__className_${id}`, variable: `__variable_${id}`, style: {} };
            },
    },
  );

  const labConsole = new Proxy(console, {
    get: (target, level) => {
      if (!["log", "info", "warn", "error"].includes(String(level))) return Reflect.get(target, level);
      return (...args: unknown[]) =>
        post({
          type: "console",
          text: args.map((arg) => (typeof arg === "string" ? arg : inspect(arg))).join(" "),
        });
    },
  });

  const layer: Layer = new Layer({
    React,
    JsxRuntime,
    external: (spec) => externals[spec] ?? (spec.startsWith("next/font/") ? fonts : undefined),
    globals: () => ({
      ...outer,
      process: { env: config.env },
      console: labConsole,
      ...PLAIN_AWAIT,
    }),
    replace: (module) =>
      module.directive === "server"
        ? asModule(
            Object.fromEntries(
              module.exports.map((name) => [
                name,
                FlightClient.createServerReference(`${module.path}#${name}`, callServer),
              ]),
            ),
          )
        : undefined,
    wrap: (component, info) => {
      const run = (props: object, ref?: unknown) => {
        runs.add(info.file);
        const out = component(props, ref);
        if (out instanceof Promise) tell(makeProblem("async-client", info.name, { file: info.file }));
        return out;
      };
      Object.defineProperty(run, "name", { value: info.name });
      return run;
    },
    onMissingKey: (source) => tell(makeProblem("missing-key", "", { file: source.fileName, line: source.lineNumber })),
  }).init();
  layer.update(config.modules);

  libs.bindModules((id) => {
    const own = parts.modules[id];
    if (own) return own;
    try {
      const exports = layer.load(id);
      return Object.fromEntries(Object.entries(exports).map(([name, value]) => [name, layer.componentOf(value)]));
    } catch (error) {
      tell(problemOf(error, "browser", { file: id }));
      throw error;
    }
  });

  // ---- 文書 ----
  const page = openStream(config.document);
  streams.set(config.document, page);
  const images = createImages(config.assets);
  let opened = false;
  let isPage = false;
  let documentStatus = 0;

  const paper = document.implementation.createHTMLDocument("");
  /** 差し込んだスタイルを、見せるHTMLからは外す */
  const snapshot = () => {
    const root = document.documentElement;
    if (!root) return;
    // 画面を持たない文書に写す。同じ文書の中だと、元のURLに戻したときに、画像を取りに行ってしまう
    const copy = paper.importNode(root, true);
    images.restore(copy);
    copy.querySelectorAll("[data-nextlab], script, template").forEach((node) => node.remove());
    const { body } = document;
    // 隠れている続き（Suspenseの中身が届く前の置き場所）は、画面の文字に入れない
    const text = body ? visibleText(body) : "";
    post({ type: "snapshot", entry: shown, html: copy.outerHTML, text, title: document.title });
  };
  let snapping = false;
  const soon = () => {
    if (snapping) return;
    snapping = true;
    setTimeout(() => {
      snapping = false;
      for (const file of runs) post({ type: "ran", file });
      runs.clear();
      snapshot();
    }, 30);
  };

  function listen(): void {
    const observer = new MutationObserver(soon);
    observer.observe(document, { childList: true, subtree: true, characterData: true, attributes: true });
    document.addEventListener(
      "click",
      (event) => {
        const target = (event.target as Element | null)?.closest?.("button, a, [role=button], input, summary");
        if (target) post({ type: "click", text: target.textContent?.trim() || target.getAttribute("aria-label") || "", hydrated });
      },
      true,
    );
    window.addEventListener("click", (event) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!anchor || event.defaultPrevented) return;
      event.preventDefault();
      const href = anchor.getAttribute("href") ?? "";
      if (href.startsWith("#")) document.getElementById(href.slice(1))?.scrollIntoView();
      else post({ type: "load", url: resolveUrl(href) });
    });
    window.addEventListener("submit", (event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      if (form.method !== "get") return;
      const query = new URLSearchParams();
      for (const [key, value] of new FormData(form)) query.append(key, String(value));
      const action = form.getAttribute("action") ?? currentUrl().split("?")[0];
      post({ type: "load", url: `${resolveHref(action, config.url)}?${query}` });
    });
    window.addEventListener("error", (event) => {
      if (event.error) tellError(event.error);
    });
    window.addEventListener("unhandledrejection", (event) => {
      if (!isControlFlow(digestOf(event.reason))) tellError(event.reason);
    });
  }

  const escapeStyle = (css: string) => css.replace(/<\/style/gi, "<\\/style");

  /** はじめの区切りの<head>に、模擬環境の見た目を足す */
  function withBase(html: string): string {
    const extra =
      `<style data-nextlab>${escapeStyle(config.baseCss)}</style>` +
      (config.tailwind
        ? `<style data-nextlab type="text/tailwindcss">${escapeStyle(config.tailwind.css)}</style><script data-nextlab src="${config.tailwind.script}"></script>`
        : "");
    return /<head[^>]*>/.test(html)
      ? html.replace(/<head[^>]*>/, (tag) => tag + extra)
      : extra + html;
  }

  function writeHtml(received: string): void {
    const text = isPage ? images.swapHtml(received) : received;
    if (!opened) {
      opened = true;
      document.open();
      onReopen();
      listen();
      if (isPage) {
        // Tailwindのファイルを待つ間は、ここまでのHTMLがまだ組み立てられていない。最後まで読まれたら始める
        Object.assign(window, { [PARSED]: () => setTimeout(() => void hydrate(), 0) });
        document.write(`${withBase(text)}<script>document.currentScript.remove();${PARSED}()</script>`);
      } else document.write(plainDocument(text));
    } else document.write(isPage ? text : escapeText(text));
    soon();
  }

  const escapeText = (text: string) => text.replace(/[<&]/g, (c) => `&#${c.charCodeAt(0)};`);
  /** route.tsの返事など、HTMLではない物は、文字のまま見せる */
  const plainDocument = (text: string) =>
    `<!DOCTYPE html><html><head><style data-nextlab>${escapeStyle(config.baseCss)}</style></head><body><pre>${escapeText(text)}`;

  async function readTree(stream: ReadableStream<Uint8Array>): Promise<RoutePayload | null> {
    try {
      return await FlightClient.createFromReadableStream<RoutePayload>(stream, { callServer });
    } catch (error) {
      if (isLost(error)) throw error;
      return null;
    }
  }

  async function hydrate(): Promise<void> {
    // はじめのHTMLを作れなかったときは、続きをつなぐのではなく、ブラウザで初めから作る
    const broken = fallback?.kind === "error" && fallback.level === -1;
    if (broken) fallback = null;
    // 返ってくる物のthenは次の約束を返さないので、つなげずにawaitで受け取る
    const payload = await readTree(page.flight).catch(nullIfLost);
    if (!payload) return;
    state = { ...stateOf(payload), url: config.url };
    history.set(entry, { state, status: documentStatus });
    const initial = state;
    const Root = () => {
      React.useEffect(() => {
        hydrated = true;
        fallback = null;
        post({ type: "hydrated" });
        soon();
      }, []);
      return JsxRuntime.jsx(parts.Router, { initial });
    };
    const handlers: HydrationOptions = {
        onRecoverableError: (error) => {
          const cause = error instanceof Error && error.cause ? error.cause : error;
          // サーバーで起きて、もう知らせた物は繰り返さない
          if (digestOf(cause) || digestOf(error)) return;
          tellError(cause, { file: [...runs][0] });
        },
        onCaughtError: (error) => {
          if (!digestOf(error)) tellError(error);
        },
        onUncaughtError: (error) => {
          if (!digestOf(error)) tellError(error);
        },
    };
    React.startTransition(() => {
      const root = JsxRuntime.jsx(Root, {});
      if (broken) ReactDOMClient.createRoot(document, handlers).render(root);
      else ReactDOMClient.hydrateRoot(document, root, handlers);
    });
  }

  post({ type: "ready" });

  return (message) => {
    switch (message.type) {
      case "head": {
        const { head } = message;
        if (head.id === config.document) {
          isPage = head.contentType === "text/html";
          documentStatus = head.status;
          fallback = head.fallback ?? null;
        }
        streams.get(head.id)?.onHead(head);
        break;
      }
      case "html": {
        if (message.id === config.document) writeHtml(message.text);
        else {
          const stream = streams.get(message.id);
          if (stream) stream.body += message.text;
        }
        break;
      }
      case "flight":
        streams.get(message.id)?.push(message.text);
        break;
      case "end": {
        const stream = streams.get(message.id);
        stream?.end();
        streams.delete(message.id);
        if (message.id === config.document) {
          if (!opened) writeHtml("");
          document.close();
          soon();
        }
        break;
      }
      case "reply":
        api.get(message.id)?.resolve(apiResponse(message));
        api.delete(message.id);
        break;
      case "failed":
        api.get(message.id)?.reject(networkError("Failed to fetch"));
        api.delete(message.id);
        streams.get(message.id)?.fail();
        streams.delete(message.id);
        // 閉じると、Reactが続きのHTMLを待つのをやめ、届いていない場所にエラーの画面を出す
        if (message.id === config.document && opened) document.close();
        break;
      case "look":
        config.baseCss = message.css;
        document.querySelectorAll("style[data-nextlab]:not([type])").forEach((style) => (style.textContent = message.css));
        break;
      case "restore": {
        restored = message.id;
        entry = message.entry;
        const saved = history.get(entry);
        if (saved) {
          begin();
          post({ type: "status", status: saved.status });
          show(saved.state, saved.status);
        } else void visit(message.url, null, true);
        break;
      }
    }
  };
}

/**
 * 中身の途中で切れた返事。見出しまでは届いているので、中身を読んだところで失敗する。
 * Chromiumのtext()などは、中身の失敗を別の物に作り替え、知らせない印が消えるので、同じ文の失敗に付け替える
 */
function cutResponse(init: ResponseInit): Response {
  const body = new ReadableStream({ start: (controller) => controller.error(networkError("network error")) });
  const response = new Response(body, init);
  for (const name of ["arrayBuffer", "blob", "bytes", "formData", "json", "text"] as const) {
    const read: (() => Promise<unknown>) | undefined = response[name]?.bind(response);
    if (!read) continue;
    // 2度目に読んだときは、「もう読んだ」という元の失敗をそのまま返す
    const retold = () => (response.bodyUsed ? read() : read().catch(() => Promise.reject(networkError("Failed to fetch"))));
    Object.assign(response, { [name]: retold });
  }
  return response;
}

/** 本文を、送れる形と、その種類（content-type）にする */
async function readBody(source: BodyInit | Request | null): Promise<{ body: WireBody | undefined; type: string | null }> {
  if (source === null) return { body: undefined, type: null };
  if (source instanceof FormData) return { body: toWire(source), type: null };
  const carrier = source instanceof Request ? source : new Response(source);
  const type = carrier.headers.get("content-type");
  const isForm = type?.startsWith("multipart/form-data");
  return { body: toWire(isForm ? await carrier.formData() : await carrier.text()), type };
}

/** 画面に見えている文字。区切りの要素のあいだには空白を入れる */
function visibleText(root: Element): string {
  const out: string[] = [];
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) out.push(node.nodeValue ?? "");
    if (!(node instanceof Element)) return;
    if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(node.tagName) || node.hasAttribute("hidden")) return;
    const inline = /^(A|B|I|EM|STRONG|SPAN|CODE|SMALL|LABEL)$/.test(node.tagName);
    if (!inline) out.push(" ");
    node.childNodes.forEach(visit);
    if (!inline) out.push(" ");
  };
  visit(root);
  return out.join("").replace(/\s+/g, " ").trim();
}

