import { JSDOM } from "jsdom";

/**
 * ページの部品には、描画の途中でwindow・localStorage・matchMediaを読むものがある
 * （テーマの判定、OSの選択、下書きの復元など）。サーバー側の描画でもそれらが動くように、
 * jsdomのwindowをグローバルに置く。単体テストがjsdomの上でページを描画しているのと同じ考え方。
 * アプリのモジュールを読み込む前に呼ぶこと。
 */
export function installBrowserGlobals(origin: string): void {
  const { window } = new JSDOM("<!doctype html><html><body></body></html>", { url: `${origin}/` });
  // jsdomはmatchMediaを持たない。画面の幅も配色の設定も無いので、どの条件にも合わないと答える
  const matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  });
  Object.defineProperty(window, "matchMedia", { value: matchMedia, configurable: true });
  const globals: Record<string, unknown> = {
    window,
    document: window.document,
    navigator: window.navigator,
    location: window.location,
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
    matchMedia,
  };
  for (const [name, value] of Object.entries(globals)) {
    // Nodeはnavigatorを読み取り専用で持っているので、代入でなく定義し直す
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
}
