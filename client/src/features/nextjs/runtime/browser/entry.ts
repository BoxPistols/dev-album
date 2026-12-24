import type { BrowserLibs } from "../libs";
import type { ToPage } from "../protocol";
import { startBrowser, type PageConfig } from "./index";

// 画面のiframeの中で動く入口。前に読み込んだreact19-browser-….min.jsが、NextLabBrowserReactを用意している

const scope = window as unknown as {
  NextLabBrowserReact: BrowserLibs;
  __NEXTLAB_PAGE__: { config: PageConfig; id: string };
};

const { config, id } = scope.__NEXTLAB_PAGE__;
// 学習者のコードがwindow.parentを書き換えても困らないように、はじめに取っておく
const { parent } = window;
// 同じ番号を付けた知らせでも、親のページから届いた物だけに従う
const onMessage = (event: MessageEvent<{ nextlab?: string; message: ToPage }>) => {
  if (event.source === parent && event.data?.nextlab === id) receive(event.data.message);
};
const listen = () => addEventListener("message", onMessage);
const receive = startBrowser(
  scope.NextLabBrowserReact,
  config,
  (message) => parent.postMessage({ nextlab: id, message }, "*"),
  listen,
);
listen();
