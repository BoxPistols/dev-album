import type { SessionDeps } from "../core/session";
import browserCode from "../runtime/browser/entry.ts?iife";
import serverCode from "../runtime/server/entry.ts?iife";
import vendor from "../vendor.json";
import { pageHtml, serverHtml } from "./page-html";

/** サーバーのまねと画面を、このサイトの中のiframeで開く */

/**
 * 学習者のコードから親のページへ届かないように、別のオリジンとして動かす（allow-same-originを付けない）。
 * /vendor/のファイルは、枠のCSPに置き場所を書いて、絶対URLで読む。
 */
const LAB_SANDBOX = "allow-scripts allow-forms allow-modals";

const vendorUrl = (file: string) => `${location.origin}/vendor/${file}`;

interface FrameMessage<M> {
  nextlab?: string;
  message?: M;
  /** サーバーの枠の準備ができた */
  opened?: true;
  /** Reactのファイルを読み込めなかった */
  failed?: true;
}

function makeFrame(title: string, html: string): HTMLIFrameElement {
  const frame = document.createElement("iframe");
  frame.title = title;
  frame.setAttribute("sandbox", LAB_SANDBOX);
  frame.srcdoc = html;
  return frame;
}

/** その枠から届いた知らせだけを受け取る。戻り値を呼ぶと、受け取りをやめる */
function listenTo<M>(frame: HTMLIFrameElement, id: string, receive: (data: FrameMessage<M>) => void): () => void {
  const onMessage = (event: MessageEvent<FrameMessage<M> | null>) => {
    if (event.source === frame.contentWindow && event.data?.nextlab === id) receive(event.data);
  };
  window.addEventListener("message", onMessage);
  return () => window.removeEventListener("message", onMessage);
}

let count = 0;

export function createFrames(host: HTMLElement, title: string): Pick<SessionDeps, "openServer" | "openPage"> {
  const openServer: SessionDeps["openServer"] = (receive) => {
    const id = `server${++count}`;
    const frame = makeFrame(
      "サーバーのまね",
      serverHtml({ id, reactUrl: vendorUrl(vendor.server.file), runtime: serverCode }),
    );
    frame.hidden = true;
    const held: unknown[] = [];
    let opened = false;
    const post = (message: unknown) => frame.contentWindow?.postMessage({ nextlab: id, message }, "*");
    const stop = listenTo<Parameters<typeof receive>[0]>(frame, id, (data) => {
      if (data.failed) receive({ type: "crashed" });
      else if (data.opened) {
        opened = true;
        held.forEach(post);
      } else if (data.message) receive(data.message);
    });
    host.append(frame);
    return {
      send: (message) => (opened ? post(message) : held.push(message)),
      close: () => {
        stop();
        // 枠を外すと、中のWorkerも止まる。終わらない処理も、ここで止まる
        frame.remove();
      },
    };
  };

  /** 次の画面が届くまで、前の画面を見せておく（ブラウザと同じ） */
  let shown: HTMLIFrameElement | null = null;
  const openPage: SessionDeps["openPage"] = (config, receive) => {
    const id = config.document;
    const frame = makeFrame(
      `準備中の画面: ${title}`,
      pageHtml({ id, config, react: vendorUrl(vendor.browser.file), runtime: browserCode }),
    );
    frame.className = "absolute inset-0 block h-full w-full border-0";
    frame.style.visibility = "hidden";
    const show = () => {
      if (shown === frame) return;
      shown?.remove();
      shown = frame;
      frame.title = `画面: ${title}`;
      frame.style.visibility = "";
    };
    const stop = listenTo<Parameters<typeof receive>[0]>(frame, id, (data) => {
      if (data.failed) receive({ type: "crashed" });
      if (!data.message) return;
      if (data.message.type === "snapshot") show();
      receive(data.message);
    });
    host.append(frame);
    return {
      send: (message) => frame.contentWindow?.postMessage({ nextlab: id, message }, "*"),
      close: () => {
        stop();
        if (frame !== shown) frame.remove();
      },
    };
  };
  return { openServer, openPage };
}
