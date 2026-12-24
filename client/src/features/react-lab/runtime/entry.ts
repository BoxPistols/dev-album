import type { BrowserLibs } from "@/features/nextjs/runtime/libs";
import type { PageConfig } from "../types";
import { startPage } from "./index";
import type { ToPage } from "./protocol";
import type { RouterLib } from "./router";

// 画面のiframeの中で動く入口。前に読み込んだ/vendor/のファイルが、ReactとReact Routerを用意している

const scope = window as unknown as {
  NextLabBrowserReact: BrowserLibs;
  ReactLabRouter?: RouterLib;
  __REACT_LAB__: { config: PageConfig; id: string };
};

const { config, id } = scope.__REACT_LAB__;
const receive = startPage(scope.NextLabBrowserReact, scope.ReactLabRouter, config, (message) =>
  parent.postMessage({ nextlab: id, message }, "*"),
);
addEventListener("message", (event: MessageEvent<{ nextlab?: string; message: ToPage } | null>) => {
  if (event.data?.nextlab === id) receive(event.data.message);
});
