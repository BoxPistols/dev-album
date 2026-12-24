import type { HydrationOptions } from "react-dom/client";
import type { ImageConfig } from "../../core/image";
import { makeProblem } from "../../core/problems";
import type { CompiledModule, LabAsset, Problem } from "../../core/types";
import { createClientParts, resolveHref, stateOf, type RouterState } from "../client-parts";
import { digestOf, isControlFlow, problemOf } from "../errors";
import { toWire, type BrowserLibs, type CallServer } from "../libs";
import { asModule, Layer, type ModuleExports } from "../modules";
import type { ActionPayload, Fallback, FromPage, ResponseHead, RoutePayload, ToPage } from "../protocol";
import { createImages } from "./images";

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
  head: Promise<ResponseHead>;
  onHead: (head: ResponseHead) => void;
  flight: ReadableStream<Uint8Array>;
  push: (text: string) => void;
  body: string;
  ended: Promise<void>;
  end: () => void;
}

function openStream(): Stream {
  const encoder = new TextEncoder();
  let onHead: Stream["onHead"] = () => {};
  let push: Stream["push"] = () => {};
  let close = () => {};
  let done = () => {};
  const head = new Promise<ResponseHead>((resolve) => (onHead = resolve));
  const ended = new Promise<void>((resolve) => (done = resolve));
  const flight = new ReadableStream<Uint8Array>({
    start(controller) {
      push = (text) => controller.enqueue(encoder.encode(text));
      close = () => controller.close();
    },
  });
  return {
    head,
    onHead,
    flight,
    push,
    body: "",
    ended,
    end: () => {
      close();
      done();
    },
  };
}

/** はじめの区切りのHTMLを読み終えたときに呼ぶ関数の名前 */
const PARSED = "__NEXTLAB_PARSED__";

/** サーバーでは待ち始めたときの様子へ戻すが、ブラウザでは1つの画面しか動かないので、そのまま待つ */
const PLAIN_AWAIT = {
  $save: () => null,
  $box: (value: unknown) => value,
  $resume: (_: null, value: unknown) => value,
};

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
  let hydrated = false;
  /** 戻る・進むで使う、前に表示した画面 */
  const history = new Map<string, RouterState>();
  /** 前もって取りに行った画面 */
  const prefetched = new Map<string, Promise<RoutePayload | null>>();

  const tell = (problem: Problem) => post({ type: "problem", problem });

  // ---- 通信 ----
  function send(request: Omit<Extract<FromPage, { type: "request" }>["request"], "id">): Stream {
    const id = nextId();
    const stream = openStream();
    streams.set(id, stream);
    post({ type: "request", request: { id, ...request } });
    return stream;
  }

  async function pageFetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
    const url = resolveHref(input instanceof Request ? input.url : String(input), state?.url ?? config.url);
    const method = (init.method ?? "GET").toUpperCase();
    const { body } = init;
    if (/^https?:/.test(url)) {
      const id = nextId();
      const answer = new Promise<Response>((resolve, reject) => api.set(id, { resolve, reject }));
      post({ type: "api", id, method, url, body: typeof body === "string" ? body : null });
      return answer;
    }
    const stream = send({
      via: "fetch",
      method,
      url,
      headers: Object.fromEntries(new Headers(init.headers)),
      body: typeof body === "string" ? body : body instanceof FormData ? toWire(body) : undefined,
    });
    const head = await stream.head;
    if (head.location) return pageFetch(head.location);
    await stream.ended;
    const empty = head.status === 204 || head.status === 304;
    return new Response(empty ? null : stream.body, { status: head.status, headers: head.headers });
  }

  // ---- 画面の移動 ----
  let latest = 0;

  function show(next: RouterState): void {
    state = next;
    history.set(entry, next);
    React.startTransition(() => setRouter?.(next));
  }

  /** 読み込んだ木を、いまの画面に重ねる。URLの表示も変える */
  function commit(payload: RoutePayload, move: "push" | "replace" | null, status: number): void {
    if (move) {
      if (move === "push") entry = nextId();
      post({ type: "moved", url: payload.u, replace: move === "replace", entry, status });
    } else post({ type: "status", status });
    show(stateOf(payload, state ?? undefined));
  }

  async function load(url: string, via: "navigation" | "prefetch", keep: boolean): Promise<{ payload: RoutePayload | null; head: ResponseHead }> {
    const from = keep ? state?.segs.map((seg) => seg.k) : [];
    const stream = send({ via, method: "GET", url, from });
    const head = await stream.head;
    const isTree = head.contentType === "text/x-component";
    return {
      head,
      payload: isTree ? await readTree(stream.flight) : null,
    };
  }

  async function navigate(href: string, move: "push" | "replace"): Promise<void> {
    const url = resolveHref(href, state?.url ?? config.url);
    if (/^[a-z]+:/i.test(url)) {
      post({ type: "load", url });
      return;
    }
    const ticket = ++latest;
    const ready = await prefetched.get(url.split("#")[0]);
    if (ticket !== latest) return;
    if (ready) {
      commit({ ...ready, u: url }, move, ready.s);
      return;
    }
    const { payload, head } = await load(url, "navigation", true);
    if (ticket !== latest) return;
    if (head.location) {
      void navigate(head.location, move);
      return;
    }
    // ページではないURL（route.tsなど）は、読み込み直して開く
    if (!payload) {
      post({ type: "load", url });
      return;
    }
    commit(payload, move, payload.s);
  }

  async function refresh(): Promise<void> {
    const url = state?.url ?? config.url;
    const ticket = ++latest;
    prefetched.clear();
    const { payload } = await load(url, "navigation", false);
    if (payload && ticket === latest) commit(payload, null, payload.s);
  }

  const router = {
    push: (href: string) => void navigate(href, "push"),
    replace: (href: string) => void navigate(href, "replace"),
    refresh: () => void refresh(),
    back: () => post({ type: "history", delta: -1 }),
    forward: () => post({ type: "history", delta: 1 }),
    prefetch: (href: string) => {
      const url = resolveHref(href, state?.url ?? config.url).split("#")[0];
      if (!config.prefetch || prefetched.has(url)) return;
      prefetched.set(url, load(url, "prefetch", false).then(({ payload }) => payload));
    },
  };

  // ---- Server Actions ----
  let queue: Promise<unknown> = Promise.resolve();
  const callServer: CallServer = (id, args) => {
    const run = async () => {
      const body = toWire(await FlightClient.encodeReply(args));
      const url = state?.url ?? config.url;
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
        commit(route, route.u === url ? null : "push", route.s);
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
    imageConfig: () => config.images,
    fallback: () => fallback,
    onRouter: (set) => (setRouter = set),
    onProblem: tell,
    prefetchLinks: () => config.prefetch,
    componentOf: (component) => layer.componentOf(component),
  });

  const fakeLocation = {
    get href() {
      return `http://localhost:3000${state?.url ?? config.url}`;
    },
    set href(url: string) {
      post({ type: "load", url: resolveHref(url, state?.url ?? config.url) });
    },
    get pathname() {
      return new URL(this.href).pathname;
    },
    get search() {
      return new URL(this.href).search;
    },
    get hash() {
      return new URL(this.href).hash;
    },
    origin: "http://localhost:3000",
    host: "localhost:3000",
    hostname: "localhost",
    protocol: "http:",
    assign: (url: string) => post({ type: "load", url: resolveHref(url, state?.url ?? config.url) }),
    replace: (url: string) => post({ type: "load", url: resolveHref(url, state?.url ?? config.url), replace: true }),
    reload: () => post({ type: "load", url: state?.url ?? config.url, replace: true }),
    toString() {
      return this.href;
    },
  };
  const bound = new Map<PropertyKey, unknown>();
  /** location.hrefを書き換えても、サイトのページがiframeの中で開かないようにした、windowの代わり */
  const fakeWindow: object = new Proxy(window, {
    get(target, key) {
      if (key === "location") return fakeLocation;
      if (key === "window" || key === "self" || key === "globalThis") return fakeWindow;
      if (key === "fetch") return pageFetch;
      const value: unknown = Reflect.get(target, key, target);
      // addEventListenerなどは、本物のwindowに対して呼ぶ
      if (typeof value !== "function" || value.prototype) return value;
      if (!bound.has(key)) bound.set(key, value.bind(target));
      return bound.get(key);
    },
    set(target, key, value) {
      if (key === "location") fakeLocation.href = String(value);
      else Reflect.set(target, key, value, target);
      return true;
    },
  });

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
      fetch: pageFetch,
      process: { env: config.env },
      console: labConsole,
      window: fakeWindow,
      location: fakeLocation,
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
  const page = openStream();
  streams.set(config.document, page);
  const images = createImages(config.assets);
  let opened = false;
  let isPage = false;

  /** 差し込んだスタイルを、見せるHTMLからは外す */
  const snapshot = () => {
    const root = document.documentElement;
    if (!root) return;
    const copy = root.cloneNode(true) as Element;
    images.restore(copy);
    copy.querySelectorAll("[data-nextlab], script, template").forEach((node) => node.remove());
    const { body } = document;
    // 隠れている続き（Suspenseの中身が届く前の置き場所）は、画面の文字に入れない
    const text = body ? visibleText(body) : "";
    post({ type: "snapshot", html: copy.outerHTML, text, title: document.title });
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
      else post({ type: "load", url: resolveHref(href, state?.url ?? config.url) });
    });
    window.addEventListener("submit", (event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      if (form.method !== "get") return;
      const query = new URLSearchParams();
      for (const [key, value] of new FormData(form)) query.append(key, String(value));
      const action = form.getAttribute("action") ?? (state?.url ?? config.url).split("?")[0];
      post({ type: "load", url: `${resolveHref(action, config.url)}?${query}` });
    });
    window.addEventListener("error", (event) => {
      if (event.error) tell(problemOf(event.error, "browser"));
    });
    window.addEventListener("unhandledrejection", (event) => {
      if (!isControlFlow(digestOf(event.reason))) tell(problemOf(event.reason, "browser"));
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
    } catch {
      return null;
    }
  }

  async function hydrate(): Promise<void> {
    // はじめのHTMLを作れなかったときは、続きをつなぐのではなく、ブラウザで初めから作る
    const broken = fallback?.kind === "error" && fallback.level === -1;
    if (broken) fallback = null;
    // 返ってくる物のthenは次の約束を返さないので、つなげずにawaitで受け取る
    const payload = await readTree(page.flight);
    if (!payload) return;
    state = stateOf(payload);
    history.set(entry, state);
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
          tell(problemOf(cause, "browser", { file: [...runs][0] }));
        },
        onCaughtError: (error) => {
          if (!digestOf(error)) tell(problemOf(error, "browser"));
        },
        onUncaughtError: (error) => {
          if (!digestOf(error)) tell(problemOf(error, "browser"));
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
        api.get(message.id)?.resolve(
          new Response(JSON.stringify(message.json), {
            status: message.status,
            headers: { "content-type": "application/json" },
          }),
        );
        api.delete(message.id);
        break;
      case "failed":
        api.get(message.id)?.reject(new TypeError("Failed to fetch"));
        api.delete(message.id);
        break;
      case "look":
        config.baseCss = message.css;
        document.querySelectorAll("style[data-nextlab]:not([type])").forEach((style) => (style.textContent = message.css));
        break;
      case "restore": {
        entry = message.entry;
        const saved = history.get(entry);
        latest++;
        if (saved) show(saved);
        else
          void load(message.url, "navigation", true).then(({ payload }) => {
            if (payload) commit(payload, null, payload.s);
          });
        break;
      }
    }
  };
}

function inspect(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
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

