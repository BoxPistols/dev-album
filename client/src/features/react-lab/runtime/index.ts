import type { MouseEvent as ReactMouseEvent } from "react";
import type { RootOptions } from "react-dom/client";
import { makeProblem } from "@/features/nextjs/core/problems";
import type { Problem } from "@/features/nextjs/core/types";
import { createOuter } from "@/features/nextjs/runtime/browser/outer";
import { problemOf } from "@/features/nextjs/runtime/errors";
import type { BrowserLibs } from "@/features/nextjs/runtime/libs";
import { asModule, Layer, PLAIN_AWAIT } from "@/features/nextjs/runtime/modules";
import { ENTRY, isRouter } from "../core/names";
import type { PageConfig } from "../types";
import { createFetch } from "./api";
import type { FromPage, ToPage } from "./protocol";
import { createRouter, type RouterLib } from "./router";
import { insideUrl, ORIGIN, visibleText } from "./screen";

const PRESSABLE = "button, a, [role=button], summary, label, input, select";

/** 画面のiframeの中で、学習者のプロジェクトをsrc/main.tsxから動かす。親からの知らせを受け取る関数を返す */
export function startPage(
  libs: BrowserLibs,
  routerLib: RouterLib | undefined,
  config: PageConfig,
  post: (message: FromPage) => void,
): (message: ToPage) => void {
  const { React, JsxRuntime, ReactDOM, ReactDOMClient } = libs.browser;
  const told = new Set<string>();
  const tell = (problem: Problem) => {
    const key = `${problem.code}:${problem.file}:${problem.line}:${problem.message}`;
    if (told.has(key)) return;
    told.add(key);
    post({ type: "problem", problem });
  };
  const fail = (error: unknown) => tell(problemOf(error, "browser"));

  const api = createFetch(post);
  const router = routerLib && createRouter({ React, lib: routerLib, entries: config.entries, index: config.index, post });
  const here = () => router?.url() ?? config.entries[config.index];

  /** 画面ごと読み込み直して開く。外のサイトなら、開かずに知らせる */
  const leave = (href: string, replace = false) => {
    const url = insideUrl(href, here());
    post(url === null ? { type: "outside", url: href } : { type: "leave", url, replace });
  };
  const outer = createOuter(
    { origin: ORIGIN, url: here, open: leave, reload: () => post({ type: "leave", url: here(), replace: true }) },
    { fetch: api.fetch },
  );

  const rootOptions: RootOptions = { onUncaughtError: fail, onCaughtError: fail, onRecoverableError: fail };
  const external: Record<string, object> = {
    react: { ...React, default: React },
    "react-dom": { ...ReactDOM, default: ReactDOM },
    "react-dom/client": {
      createRoot: (container: Element) => {
        // idのつづりが違うと、ここがnullになる
        if (!container) throw new Error("createRoot(...): Target container is not a DOM element.");
        return ReactDOMClient.createRoot(container, rootOptions);
      },
    },
  };

  const layer = new Layer({
    React,
    JsxRuntime,
    external: (spec) => {
      const found = isRouter(spec) ? router?.modules : external[spec];
      return found && asModule({ ...found });
    },
    globals: () => ({ ...outer, ...PLAIN_AWAIT }),
    wrap: (component) => component,
    onMissingKey: ({ fileName, lineNumber }) => tell(makeProblem("missing-key", "", { file: fileName, line: lineNumber })),
  }).init();

  let last = "";
  const snapshot = () => {
    const root = document.getElementById("root");
    if (!root || root.innerHTML === last) return;
    last = root.innerHTML;
    post({ type: "screen", text: visibleText(root), html: last });
  };

  const onPress = (event: MouseEvent) => {
    const target = (event.target as Element | null)?.closest?.(PRESSABLE);
    if (target) post({ type: "click", text: target.textContent?.trim() || target.getAttribute("aria-label") || "" });
  };
  /** React Routerが受け取らなかったリンクは、本物のブラウザなら画面ごと読み込み直す */
  const onFollow = (event: MouseEvent | ReactMouseEvent) => {
    const anchor = (event.target as Element | null)?.closest?.("a[href]");
    if (!anchor || event.defaultPrevented) return;
    event.preventDefault();
    const href = anchor.getAttribute("href") ?? "";
    if (href.startsWith("#")) {
      document.getElementById(href.slice(1))?.scrollIntoView?.();
      return;
    }
    leave(href);
  };
  const onSubmit = (event: SubmitEvent) => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const fields = [...new FormData(form)].map(([name, value]) => [name, String(value)]);
    const path = insideUrl(form.getAttribute("action") ?? here(), here());
    if (path !== null) post({ type: "leave", url: `${path.split("?")[0]}?${new URLSearchParams(fields)}` });
  };

  /** スタイルとHTMLが読み込まれてから始める */
  function start(): void {
    document.addEventListener("click", onPress, true);
    window.addEventListener("click", onFollow);
    window.addEventListener("submit", onSubmit);
    window.addEventListener("error", ({ error }) => error && fail(error));
    window.addEventListener("unhandledrejection", ({ reason }) => {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) fail(reason);
    });
    new MutationObserver(snapshot).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
    try {
      layer.update(config.modules);
      layer.load(ENTRY);
    } catch (error) {
      fail(error);
    }
    // 何も表示しないコードでも、動かし終わったことを伝える
    setTimeout(() => last === "" && post({ type: "screen", text: "", html: "" }), 100);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  return (message) => {
    if (message.type === "go") router?.go(message.delta);
    else if (message.type === "reply") api.reply(message.id, message.status, message.json);
    else if (message.type === "offline") api.offline(message.id);
    else {
      const style = document.getElementById("lab-base");
      if (style) style.textContent = message.css;
    }
  };
}
