// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { JSDOM, VirtualConsole, type DOMWindow } from "jsdom";
import { afterEach, describe, expect, it } from "vitest";
import type { PageConfig } from "../runtime/browser/index";
import browserCode from "../runtime/browser/entry.ts?iife";
import vendor from "../vendor.json";
import { pageHtml, serverHtml } from "./page-html";

/** 枠は、親のページから届いた命令だけに従う。jsdomの1枚だけの画面では、parentは自分のwindowになる */

const ID = "d1";
const react = readFileSync(resolve(process.cwd(), "client/public/vendor", vendor.browser.file), "utf8");
const config: PageConfig = {
  document: ID,
  entry: ID,
  url: "/",
  modules: [],
  env: {},
  assets: {},
  images: { remotePatterns: [] },
  prefetch: false,
  baseCss: "",
  tailwind: null,
};

let opened: DOMWindow | null = null;
const open = (html: string, prepare: (window: DOMWindow) => void) =>
  (opened = new JSDOM(html, { runScripts: "dangerously", url: "https://preview.test/", virtualConsole: new VirtualConsole(), beforeParse: prepare }).window);
afterEach(() => opened?.close());

const post = (window: DOMWindow, message: unknown, source: DOMWindow | null, id = ID) =>
  window.dispatchEvent(new window.MessageEvent("message", { data: { nextlab: id, message }, source: source as never }));

describe("枠が受け取る命令", () => {
  it("画面の枠は、親ではない所から届いたHTMLを書き込まない", () => {
    const window = open(pageHtml({ id: ID, config, react, runtime: browserCode, inline: true }), (target) => {
      for (const name of ["ReadableStream", "TextEncoder", "TextDecoder", "Request", "Response", "Headers", "MessageChannel"] as const)
        Object.defineProperty(target, name, { value: globalThis[name], configurable: true });
    });
    const other = new JSDOM("").window;
    const send = (text: string, source: DOMWindow | null, id?: string) => {
      post(window, { type: "head", head: { id: ID, status: 200, contentType: "text/plain", headers: {}, cookies: [] } }, source, id);
      post(window, { type: "html", id: ID, text }, source, id);
    };
    send("よその画面", other);
    send("差出人が無い", null);
    send("別の枠の分", window, "d2");
    expect(window.document.querySelector("pre")).toBeNull();
    send("親から", window);
    expect(window.document.querySelector("pre")?.textContent).toBe("親から");
    // 書き始めると受け口を付け直すので、そのあとも確かめる
    post(window, { type: "html", id: ID, text: "よその画面" }, other);
    expect(window.document.querySelector("pre")?.textContent).toBe("親から");
  });

  it("サーバーの枠は、親から届いた物だけをWorkerへ渡す", () => {
    const passed: unknown[] = [];
    const window = open(serverHtml({ id: ID, reactUrl: "https://preview.test/react.js", runtime: "" }), (target) => {
      Object.assign(target, {
        Worker: class {
          postMessage = (message: unknown) => passed.push(message);
        },
      });
      Object.assign(target.URL, { createObjectURL: () => "blob:x" });
    });
    post(window, "よその画面", new JSDOM("").window);
    post(window, "差出人が無い", null);
    expect(passed).toEqual([]);
    post(window, "親から", window);
    expect(passed).toEqual(["親から"]);
  });
});
