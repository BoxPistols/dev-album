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

export const ROUTER_NOTE =
  "React Routerは本物（7.18.8）です。枠の中には本物のURL欄が無いので、履歴だけを上のURL欄につないでいます。";
