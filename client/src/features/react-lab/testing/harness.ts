// 見本のテストで、画面を実際に動かすための道具。画面で使う物と同じスクリプトを、jsdomの中で動かす。
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";
import nextVendor from "@/features/nextjs/vendor.json";
import { pageHtml } from "../core/page-html";
import { LabSession, type SessionDeps } from "../core/session";
import { metMissions } from "../core/status";
import runtime from "../runtime/entry.ts?iife";
import type { ReactLabState, ReactSample, Step } from "../types";
import vendor from "../vendor.json";

/** vitestはスタックの組み立てを差し替えていて、行番号が出ない。中のErrorに、ブラウザと同じ形の組み立てを付ける */
const BROWSER_STACK = `Error.prepareStackTrace = (error, frames) =>
  String(error) + frames.map((frame) =>
    "\\n    at " + (frame.getScriptNameOrSourceURL() ?? "") + ":" +
    frame.getLineNumber() + ":" + frame.getColumnNumber()).join("");`;

const read = (file: string) => ({ code: readFileSync(resolve(process.cwd(), "client/public/vendor", file), "utf8") });
const REACT = read(nextVendor.browser.file);
const ROUTER = read(vendor.router.file);

const pause = (ms: number) => new Promise<void>((done) => void setTimeout(done, ms));

export interface TestLab {
  session: LabSession;
  state: () => ReactLabState;
  /** いままでに達成したミッション */
  achieved: ReadonlySet<string>;
  document: () => Document;
  run: (step: Step) => Promise<void>;
  settle: () => Promise<void>;
}

export async function openLab(sample: ReactSample, speed = 0.05): Promise<TestLab> {
  let dom: JSDOM | null = null;
  let count = 0;
  const openPage: SessionDeps["openPage"] = (config, libs, receive) => {
    let closed = false;
    const id = `page${++count}`;
    const html = pageHtml({ id, config: { ...config, tailwindCss: "" }, libs: libs.router ? [REACT, ROUTER] : [REACT], runtime });
    const opened = new JSDOM(html, {
      runScripts: "dangerously",
      pretendToBeVisual: true,
      url: "https://preview.test/",
      virtualConsole: new VirtualConsole(),
      beforeParse(window) {
        window.eval(BROWSER_STACK);
        for (const name of ["Response", "Request", "Headers", "MessageChannel"] as const)
          Object.defineProperty(window, name, { value: globalThis[name], configurable: true });
        // jsdomには親の画面が無いので、親への知らせをここで受け取る
        window.postMessage = ((data: { nextlab?: string; message: Parameters<typeof receive>[0] }) => {
          if (data?.nextlab === id) setTimeout(() => !closed && receive(data.message), 0);
        }) as typeof window.postMessage;
      },
    });
    dom = opened;
    return {
      send: (message) =>
        void setTimeout(() => {
          if (closed) return;
          const event = new opened.window.MessageEvent("message", { data: { nextlab: id, message }, source: opened.window as never });
          opened.window.dispatchEvent(event);
        }, 0),
      close: () => {
        closed = true;
        opened.window.close();
      },
    };
  };

  const session = new LabSession(sample, { openPage, baseCss: "", speed });
  const state = session.getState;
  /** 通信と画面の書き換えが止まるまで待つ */
  const settle = async () => {
    let before = "";
    for (let calm = 0, tries = 0; calm < 4 && tries < 300; tries++) {
      await pause(20);
      const { loading, html, requests, url } = state();
      const now = `${url} ${requests.length} ${html}`;
      calm = !loading && now === before && requests.every(({ status }) => status !== undefined) ? calm + 1 : 0;
      before = now;
    }
  };
  const doc = () => {
    if (!dom) throw new Error("画面がまだ開かれていません");
    return dom.window.document;
  };
  const query = (selector: string) => {
    try {
      return doc().querySelector<HTMLElement>(selector);
    } catch {
      return null;
    }
  };
  const find = (target: string): HTMLElement => {
    const all = [...doc().querySelectorAll<HTMLElement>("a, button, label, [role=button]")];
    const found =
      all.find((el) => el.textContent?.trim() === target || el.getAttribute("aria-label") === target) ?? query(target);
    if (!found) throw new Error(`「${target}」が画面にありません: ${state().text.slice(0, 200)}`);
    return found;
  };
  const fill = (element: HTMLElement, value: string) => {
    const { window } = dom as JSDOM;
    // labelの文字で指したときは、その欄を書き換える
    const field = (element instanceof window.HTMLLabelElement ? element.control : element) as HTMLInputElement;
    // Reactが見ている値の置き場所を通さずに変え、入力の知らせだけを送る
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")?.set?.call(field, value);
    field.dispatchEvent(new window.Event("input", { bubbles: true }));
  };

  const act = async (step: Step): Promise<void> => {
    if ("go" in step) session.open(step.go);
    else if ("click" in step) find(step.click).click();
    else if ("fill" in step) fill(find(step.fill), step.value);
    else if ("reload" in step) session.reload();
    else if ("back" in step) session.back();
    else if ("forward" in step) session.forward();
    else if ("edit" in step) session.setFiles({ ...state().files, ...step.edit });
    else if ("mode" in step) session.setMode(step.api, step.mode);
    else await pause(step.wait);
  };

  const achieved = new Set<string>();
  // 画面と同じく、途中の様子でも達成を判定する
  session.subscribe((now) => metMissions(sample.missions, now).forEach((id) => achieved.add(id)));
  return {
    session,
    state,
    achieved,
    document: doc,
    settle,
    run: async (step) => {
      await act(step);
      await settle();
    },
  };
}
