import type { BrowserLibs } from "../libs";
import type { ToPage } from "../protocol";
import { startBrowser, type PageConfig } from "./index";
import { followParent, tellParent } from "./listen";

// 画面のiframeの中で動く入口。前に読み込んだreact19-browser-….min.jsが、NextLabBrowserReactを用意している

const scope = window as unknown as {
  NextLabBrowserReact: BrowserLibs;
  __NEXTLAB_PAGE__: { config: PageConfig; id: string };
};

const { config, id } = scope.__NEXTLAB_PAGE__;
const listen = followParent<ToPage>(id, (message) => receive(message));
const receive = startBrowser(scope.NextLabBrowserReact, config, (message) => tellParent(id, message), listen);
