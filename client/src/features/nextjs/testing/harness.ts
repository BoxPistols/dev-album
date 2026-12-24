// 見本のテストで、サーバーと画面のまねを実際に動かすための道具。
// 画面で使う物と同じスクリプトを、サーバーはnodeの別の区画、画面はjsdomの中で動かす。
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { JSDOM, VirtualConsole } from "jsdom";
import browserCode from "../runtime/browser/entry.ts?iife";
import serverCode from "../runtime/server/entry.ts?iife";
import { applyFiles } from "../core/files";
import { newlyDone } from "../core/missions";
import { LabSession, type SessionDeps } from "../core/session";
import type { LabState, NextSample, Step } from "../core/types";
import { pageHtml } from "../ui/page-html";
import vendor from "../vendor.json";

/** vitestはスタックの組み立てを差し替えていて、行番号が出ない。中のErrorに、ブラウザと同じ形の組み立てを付ける */
const BROWSER_STACK = `Error.prepareStackTrace = (error, frames) =>
  String(error) + frames.map((frame) =>
    "\\n    at " + (frame.getScriptNameOrSourceURL() ?? "") + ":" +
    frame.getLineNumber() + ":" + frame.getColumnNumber()).join("");`;

const vendorDir = resolve(process.cwd(), "client/public/vendor");
const readVendor = (file: string) => readFileSync(resolve(vendorDir, file), "utf8");
const serverReact = readVendor(vendor.server.file);
const browserReact = readVendor(vendor.browser.file);

const SHARED = [
  "AbortController", "AbortSignal", "Blob", "FormData", "Headers", "MessageChannel", "ReadableStream",
  "Request", "Response", "TextDecoder", "TextEncoder", "URL", "URLSearchParams", "clearTimeout", "console",
  "performance", "queueMicrotask", "setTimeout", "structuredClone", "crypto", "File",
] as const;

export const openServer: SessionDeps["openServer"] = (receive) => {
  const shared = Object.fromEntries(SHARED.map((name) => [name, globalThis[name as keyof typeof globalThis]]));
  let closed = false;
  const context = vm.createContext({
    ...shared,
    postMessage: (message: Parameters<typeof receive>[0]) =>
      setTimeout(() => !closed && receive(structuredClone(message)), 0),
  });
  vm.runInContext(BROWSER_STACK, context);
  vm.runInContext(serverReact, context);
  vm.runInContext(serverCode, context);
  return {
    send: (data) => setTimeout(() => !closed && context.onmessage({ data }), 0),
    close: () => (closed = true),
  };
};

const pause = (ms: number) => new Promise<void>((done) => void setTimeout(done, ms));

export interface Lab {
  /** いままでに達成したミッション */
  achieved: () => ReadonlySet<string>;
  session: LabSession;
  state: () => LabState;
  document: () => Document;
  run: (step: Step) => Promise<void>;
  settle: () => Promise<void>;
  /** 動いているサーバーを、途中で落とす */
  crash: () => void;
  close: () => void;
}

export async function openLab(sample: NextSample, speed = 0.05): Promise<Lab> {
  let dom: JSDOM | null = null;
  const openPage: SessionDeps["openPage"] = (config, receive) => {
    let closed = false;
    const id = config.document;
    const html = pageHtml({ id, config: { ...config, tailwind: null }, react: browserReact, runtime: browserCode, inline: true });
    const opened = new JSDOM(html, {
      runScripts: "dangerously",
      pretendToBeVisual: true,
      url: "https://preview.test/",
      virtualConsole: new VirtualConsole(),
      beforeParse(window) {
        // jsdomには無いので、番号だけを返す
        let blobs = 0;
        window.URL.createObjectURL = () => `blob:null/${++blobs}`;
        window.eval(BROWSER_STACK);
        for (const name of ["ReadableStream", "TextEncoder", "TextDecoder", "Request", "Response", "Headers", "MessageChannel"] as const)
          Object.defineProperty(window, name, { value: globalThis[name], configurable: true });
        // Node.jsのRequestは、Node.jsのFormDataだけをフォームとして扱う。フォームの要素を読むのは、jsdomの物に任せる
        const { FormData: FromForm } = window;
        window.FormData = class extends FormData {
          constructor(form?: HTMLFormElement, submitter?: HTMLElement | null) {
            super();
            if (form) for (const [name, value] of new FromForm(form, submitter)) this.append(name, value);
          }
        };
        // jsdomには親の画面が無いので、親への知らせをここで受け取る
        window.postMessage = ((data: { nextlab?: string; message: Parameters<typeof receive>[0] }) => {
          if (data?.nextlab === id) setTimeout(() => !closed && receive(data.message), 0);
        }) as typeof window.postMessage;
      },
    });
    dom = opened;
    return {
      send: (message) =>
        setTimeout(() => {
          if (closed) return;
          // jsdomの1枚だけの画面では、親のページは自分のwindowになる
          const event = new opened.window.MessageEvent("message", { data: { nextlab: id, message }, source: opened.window as never });
          opened.window.dispatchEvent(event);
        }, 0),
      close: () => {
        closed = true;
        opened.window.close();
      },
    };
  };

  let crash = () => {};
  const session = new LabSession(sample, {
    openServer: (receive) => {
      crash = () => receive({ type: "crashed" });
      return openServer(receive);
    },
    openPage,
    baseCss: "",
    speed,
  });
  const state = session.getState;
  /** 通信と画面の書き換えが止まるまで待つ */
  const settle = async () => {
    let before = "";
    // Reactは、読み込み中の表示を300ミリ秒は出しておく。その分は長めに待つ。generateMetadataの題も、あとから届く
    const waits = Object.entries(state().files).some(([path, code]) => /loading\.\w+$/.test(path) || /Suspense|generateMetadata/.test(code));
    for (let calm = 0, tries = 0; calm < (waits ? 18 : 4) && tries < 400; tries++) {
      await pause(20);
      const { loading, html, log, url } = state();
      const running = log.some((entry) => entry.ms === undefined && entry.status === undefined && entry.kind !== "request");
      const now = `${url} ${log.length} ${html}`;
      calm = !loading && !running && now === before ? calm + 1 : 0;
      before = now;
    }
  };
  const doc = () => {
    if (!dom) throw new Error("画面がまだ開かれていません");
    return dom.window.document;
  };

  const find = (target: string): HTMLElement => {
    const all = [...doc().querySelectorAll<HTMLElement>("a, button, summary, label, [role=button]")];
    const byText = all.find((el) => el.textContent?.trim() === target || el.getAttribute("aria-label") === target);
    const found = byText ?? (/^[#.[\w]/.test(target) ? safeQuery(target) : null);
    if (!found) throw new Error(`「${target}」が画面にありません: ${state().text.slice(0, 200)}`);
    return found;
  };
  const safeQuery = (selector: string) => {
    try {
      return doc().querySelector<HTMLElement>(selector);
    } catch {
      return null;
    }
  };

  const act = async (step: Step): Promise<void> => {
    if ("go" in step) session.open(step.go);
    else if ("click" in step) find(step.click).click();
    else if ("fill" in step) fill(find(step.fill), step.value);
    else if ("reload" in step) session.reload();
    else if ("back" in step) session.back();
    else if ("forward" in step) session.forward();
    else if ("edit" in step) session.setFiles(applyFiles(state().files, step.edit));
    else if ("build" in step) session.build();
    else if ("clock" in step) session.advance(step.clock);
    else if ("api" in step) {
      const { delay, fail } = step;
      session.setControl(step.api, { ...(delay !== undefined && { delay }), ...(fail !== undefined && { fail }) });
    } else await pause(step.wait);
  };

  const fill = (element: HTMLElement, value: string) => {
    const { window } = dom as JSDOM;
    // labelの文字で指したときは、その欄を書き換える
    const field = (element instanceof window.HTMLLabelElement ? element.control : element) as HTMLInputElement;
    const proto = Object.getPrototypeOf(field) as object;
    // Reactが見ている値の置き場所を通さずに変え、入力の知らせだけを送る
    Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value);
    field.dispatchEvent(new window.Event("input", { bubbles: true }));
  };

  const achieved = new Set<string>();
  // 画面と同じく、途中の様子でも達成を判定する
  session.subscribe((now) => newlyDone(sample.missions, achieved, now).forEach((id) => achieved.add(id)));
  session.start();
  await settle();
  return {
    achieved: () => achieved,
    session,
    state,
    document: doc,
    run: async (step) => {
      await act(step);
      await settle();
    },
    settle,
    crash: () => crash(),
    close: () => session.close(),
  };
}
