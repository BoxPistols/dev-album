import type { ApiMode } from "../types";

/** どの見本でも同じ、入り口のファイル。Viteのひな形にあるStrictModeは、通信や表示の回数を読みやすくするために外している */

export const MAIN = `import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);
`;

export const MAIN_WITH_ROUTER = `import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
`;

/** 通信を使う見本に足す、返事が届かないときの様子 */
export const OFFLINE: ApiMode = { id: "offline", label: "通信が切れている", reply: () => ({ offline: true }) };

export const ROUTER_NOTE =
  "React Routerは本物（7.18.8）です。枠の中には本物のURL欄が無いので、履歴だけを上のURL欄につないでいます。";
