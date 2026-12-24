import { afterEach, describe, expect, it } from "vitest";
import type { ReactSample } from "../types";
import { openLab, type TestLab } from "./harness";

const MAIN = `import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);
`;

const ROUTED = `import { useState } from 'react';
import { BrowserRouter, Link, Routes, Route, useNavigate, useParams } from 'react-router';

function Item() {
  const { id } = useParams();
  const navigate = useNavigate();
  return <button onClick={() => navigate('/', { replace: true })}>商品{id}</button>;
}

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <BrowserRouter>
      <button onClick={() => setCount(count + 1)}>数{count}</button>
      <Link to="/items/3">リンク</Link>
      <a href="/items/5">aタグ</a>
      <a href="https://example.com">外</a>
      <form><input name="q" defaultValue="猫" /><button>送る</button></form>
      <Routes>
        <Route path="/" element={<p>トップ</p>} />
        <Route path="/items/:id" element={<Item />} />
      </Routes>
    </BrowserRouter>
  );
}
`;

const sample = (app: string, more: Partial<ReactSample> = {}): ReactSample => ({
  id: "test",
  title: "",
  lead: "",
  open: "src/App.tsx",
  files: { "src/main.tsx": MAIN, "src/App.tsx": app },
  missions: [],
  answer: {},
  ...more,
});

let lab: TestLab;
const open = async (app: string, more?: Partial<ReactSample>) => {
  lab = await openLab(sample(app, more));
  lab.session.setFiles(lab.state().files);
  await lab.settle();
};
afterEach(() => lab.session.close());

describe("画面の移動", () => {
  it("Linkは部品の状態を残し、aタグは読み込み直す", async () => {
    await open(ROUTED);
    expect(lab.state().text).toContain("トップ");
    await lab.run({ click: "数0" });
    await lab.run({ click: "リンク" });
    expect(lab.state()).toMatchObject({ url: "/items/3", canGoBack: true, visits: [{ url: "/items/3", via: "link" }] });
    expect(lab.state().text).toContain("数1");
    expect(lab.state().text).toContain("商品3");
    await lab.run({ click: "aタグ" });
    expect(lab.state().url).toBe("/items/5");
    expect(lab.state().text).toContain("数0");
    expect(lab.state().visits.at(-1)?.via).toBe("document");
  });

  it("戻る・進むは、同じ文書の中なら状態を残す", async () => {
    await open(ROUTED);
    await lab.run({ click: "数0" });
    await lab.run({ click: "リンク" });
    await lab.run({ back: true });
    expect(lab.state()).toMatchObject({ url: "/", canGoForward: true });
    expect(lab.state().text).toContain("数1");
    await lab.run({ go: "/items/8" });
    expect(lab.state().text).toContain("商品8");
    await lab.run({ back: true });
    expect(lab.state().text).toContain("数0");
    await lab.run({ forward: true });
    expect(lab.state().url).toBe("/items/8");
  });

  it("replaceは、いまの履歴を置き換える", async () => {
    await open(ROUTED);
    await lab.run({ click: "リンク" });
    await lab.run({ click: "商品3" });
    expect(lab.state()).toMatchObject({ url: "/", canGoBack: true, canGoForward: false });
  });

  it("受け取らなかったフォームは、値をURLに付けて読み込み直す", async () => {
    await open(ROUTED);
    await lab.run({ click: "送る" });
    expect(lab.state().url).toBe("/?q=%E7%8C%AB");
    expect(lab.state().visits).toHaveLength(1);
  });

  it("外のサイトへのリンクは、開かずに知らせる", async () => {
    await open(ROUTED);
    await lab.run({ click: "外" });
    expect(lab.state()).toMatchObject({ url: "/", outside: "https://example.com" });
  });

  it("外のサイトの知らせは、枠の「前の画面へ戻る」で移ると消える", async () => {
    await open(ROUTED);
    await lab.run({ click: "リンク" });
    await lab.run({ click: "外" });
    expect(lab.state().outside).toBe("https://example.com");
    await lab.run({ back: true });
    expect(lab.state()).toMatchObject({ url: "/", outside: null });
  });
});

const FETCHING = `import { useEffect, useState } from 'react';

export default function App() {
  const [text, setText] = useState('待機');
  useEffect(() => {
    fetch('/api/items')
      .then(async (res) => setText(res.ok ? (await res.json()).name : 'HTTP ' + res.status))
      .catch((error: Error) => setText(error.message));
  }, []);
  return <p>{text}</p>;
}
`;

const apis: ReactSample["apis"] = [
  {
    url: "/api/items",
    label: "",
    delay: 1000,
    modes: [
      { id: "ok", label: "", reply: ({ count }) => ({ json: { name: `${count}回目` } }) },
      { id: "error", label: "", reply: () => ({ status: 500 }) },
      { id: "offline", label: "", reply: () => ({ offline: true }) },
    ],
  },
];

describe("API", () => {
  it("選んだ様子の返事が届き、途中の表示も残る", async () => {
    await open(FETCHING, { apis });
    expect(lab.state().seen).toEqual(["待機", "1回目"]);
    expect(lab.state().requests).toMatchObject([{ method: "GET", url: "/api/items", status: 200 }]);
    await lab.run({ api: "/api/items", mode: "error" });
    expect(lab.state().text).toBe("HTTP 500");
    await lab.run({ api: "/api/items", mode: "offline" });
    expect(lab.state().text).toBe("Failed to fetch");
  });

  it("止まらない通信を止めて、直し方を出す", async () => {
    await open(FETCHING.replace("}, []);", "});").replace("(await res.json()).name", "String(Math.random())"), { apis });
    expect(lab.state().problems.map(({ code }) => code)).toContain("request-loop");
  });
});

describe("間違いの説明", () => {
  it("書き方の間違いは、画面を残したまま行番号を出す", async () => {
    await open(ROUTED);
    await lab.run({ edit: { "src/App.tsx": "export default function App() {\n  return <p>a</div>;\n}\n" } });
    expect(lab.state().problems).toMatchObject([{ code: "jsx-close", file: "src/App.tsx", line: 2 }]);
    expect(lab.state().text).toContain("トップ");
  });

  it("動かしたときのエラーも、ファイルと行番号を出す", async () => {
    await open("export default function App() {\n  const items = undefined as unknown as string[];\n  return <p>{items.length}</p>;\n}\n");
    expect(lab.state().problems).toMatchObject([{ code: "read-empty", file: "src/App.tsx", line: 3 }]);
  });

  it("入っていない部品と、keyの付け忘れを知らせる", async () => {
    await open("import axios from 'axios';\nexport default function App() {\n  return <p>{axios}</p>;\n}\n");
    expect(lab.state().problems[0].hint).toContain("axiosは、この枠には入っていません");
    await lab.run({ edit: { "src/App.tsx": "export default function App() {\n  return <ul>{[1, 2].map((n) => <li>{n}</li>)}</ul>;\n}\n" } });
    expect(lab.state().problems).toMatchObject([{ code: "missing-key", warning: true, line: 2 }]);
    expect(lab.state().text).toBe("1 2");
  });

  it("asyncを付けた部品には、サーバーの部品ではなく、useEffectの中で読む形を案内する", async () => {
    await open("export default async function App() {\n  return <p>a</p>;\n}\n");
    const [problem] = lab.state().problems;
    expect(problem.code).toBe("async-client");
    expect(problem.hint).toContain("useEffect");
    expect(problem.hint).not.toContain("サーバー");
  });

  it("asyncを付けた部品の中の通信が止まらないときも、asyncを外すことを案内する", async () => {
    await open(
      "export default async function App() {\n  const res = await fetch('/api/items');\n  const { name } = await res.json();\n  return <p>{name}</p>;\n}\n",
      { apis },
    );
    const loop = lab.state().problems.find(({ code }) => code === "request-loop");
    expect(loop?.hint).toContain("async");
  });
});

describe("枠の外", () => {
  it("windowのほかの呼び名をたどっても、枠の中の物だけが見える", async () => {
    await open(`import { useEffect, useState } from 'react';
export default function App() {
  const [text, setText] = useState('');
  useEffect(() => {
    const names = { parent, top, self, frames, globalThis, 'window.parent': window.parent, defaultView: document.defaultView };
    setText(Object.entries(names).filter(([, value]) => value !== window || value?.fetch !== fetch).map(([name]) => name).join() + '|' + location.pathname);
  }, []);
  return <p>{text}</p>;
}
`);
    expect(lab.state().problems).toEqual([]);
    expect(lab.state().text).toBe("|/");
  });

  it("location.hrefを書き換えると、枠の中で読み込み直す", async () => {
    await open(ROUTED.replace("setCount(count + 1)", "{ window.location.href = '/items/7'; }"));
    await lab.run({ click: "数0" });
    expect(lab.state()).toMatchObject({ url: "/items/7", canGoBack: true });
    expect(lab.state().visits.at(-1)?.via).toBe("document");
  });

  it("location.reload()は履歴を増やさず、location.replace()はいまの履歴を置き換える", async () => {
    await open(ROUTED.replace("setCount(count + 1)", "window.location.reload()"));
    await lab.run({ click: "数0" });
    expect(lab.state()).toMatchObject({ url: "/", canGoBack: false, visits: [{ url: "/", via: "document" }] });

    lab.session.close();
    await open(ROUTED.replace("setCount(count + 1)", "window.location.replace('/items/7')"));
    await lab.run({ click: "リンク" });
    await lab.run({ click: "数0" });
    expect(lab.state()).toMatchObject({ url: "/items/7", canGoBack: true, canGoForward: false });
    expect(lab.state().visits.at(-1)?.via).toBe("document");
    await lab.run({ back: true });
    expect(lab.state()).toMatchObject({ url: "/", canGoBack: false, canGoForward: true });
  });

  it("親のページからではない知らせには、従わない", async () => {
    await open(ROUTED);
    await lab.run({ click: "リンク" });
    const page = lab.document().defaultView as unknown as Window & { __REACT_LAB__: { id: string }; MessageEvent: typeof MessageEvent };
    const data = { nextlab: page.__REACT_LAB__.id, message: { type: "go", delta: -1 } };
    page.dispatchEvent(new page.MessageEvent("message", { data }));
    await lab.settle();
    expect(lab.state().url).toBe("/items/3");
  });
});
