import type { ComponentType, ReactNode } from "react";
import type { ReactLib } from "@/features/nextjs/runtime/libs";
import type { FromPage } from "./protocol";

/** 枠の中には本物のURL欄が無いので、React Routerの履歴を、枠の上のURL欄とつなぐ */

type Action = "PUSH" | "REPLACE" | "POP";

interface MemoryHistory {
  index: number;
  action: Action;
  location: { pathname: string; search: string; hash: string };
  go: (delta: number) => void;
  /** 知らせを受け取れるのは、最後に渡した1つだけ */
  listen: (onMove: () => void) => () => void;
}

/** scripts/build-react-router.mjsが書き出したファイルの中身。使う分だけを書いておく */
export interface RouterLib {
  Router: unknown;
  UNSAFE_createMemoryHistory: (options: { initialEntries: string[]; initialIndex: number; v5Compat: true }) => MemoryHistory;
  [name: string]: unknown;
}

interface RouterOptions {
  React: ReactLib;
  lib: RouterLib;
  entries: string[];
  index: number;
  post: (message: FromPage) => void;
}

export function createRouter({ React, lib, entries, index, post }: RouterOptions) {
  const history = lib.UNSAFE_createMemoryHistory({ initialEntries: entries, initialIndex: index, v5Compat: true });
  const url = () => {
    const { pathname, search, hash } = history.location;
    return `${pathname}${search}${hash}`;
  };
  let redraw = () => {};
  history.listen(() => {
    post({ type: "moved", url: url(), index: history.index, action: history.action });
    redraw();
  });

  /** 本物のBrowserRouterと同じく、URLが変わるたびに中身を描き直す */
  function BrowserRouter({ children }: { children?: ReactNode }) {
    const read = () => ({ location: history.location, navigationType: history.action });
    const [now, setNow] = React.useState(read);
    React.useLayoutEffect(() => {
      redraw = () => React.startTransition(() => setNow(read()));
      return () => {
        redraw = () => {};
      };
    }, []);
    return React.createElement(lib.Router as ComponentType<Record<string, unknown>>, { ...now, navigator: history }, children);
  }

  return { modules: { ...lib, BrowserRouter }, go: (delta: number) => history.go(delta), url };
}
