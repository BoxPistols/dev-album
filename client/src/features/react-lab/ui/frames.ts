import { listenTo, makeFrame, vendorUrl } from "@/features/nextjs/ui/frame";
import nextVendor from "@/features/nextjs/vendor.json";
import { pageHtml } from "../core/page-html";
import type { SessionDeps } from "../core/session";
import runtime from "../runtime/entry.ts?iife";
import vendor from "../vendor.json";

const TAILWIND = "tailwindcss-browser-4.3.2.global.js";

let count = 0;

/** 画面を、hostの中のiframeで開く。次の画面が届くまで、前の画面を見せておく（ブラウザと同じ） */
export function createOpenPage(host: HTMLElement, title: string): SessionDeps["openPage"] {
  let shown: HTMLIFrameElement | null = null;
  return (config, libs, receive) => {
    const id = `react-lab${++count}`;
    const files = [nextVendor.browser.file, ...(libs.router ? [vendor.router.file] : []), ...(libs.tailwind ? [TAILWIND] : [])];
    const frame = makeFrame(
      `準備中の画面: ${title}`,
      pageHtml({ id, config, libs: files.map((file) => ({ src: vendorUrl(file) })), runtime }),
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
    const stop = listenTo<Parameters<typeof receive>[0]>(frame, id, ({ failed, message }) => {
      if (failed) receive({ type: "crashed" });
      if (!message) return;
      if (message.type === "screen") show();
      receive(message);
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
}
