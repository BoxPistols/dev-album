import type { ApiMode, ReactLabState, ReactSample } from "../types";
import { MAIN, OFFLINE } from "./shared-files";

const USERS = [
  { id: 1, name: "田中 花子", job: "デザイナー" },
  { id: 2, name: "鈴木 一郎", job: "マーケター" },
  { id: 3, name: "佐藤 みなみ", job: "エンジニア" },
];

const SUCCESS: ApiMode = { id: "success", label: "成功（3件）", reply: () => ({ json: USERS }) };
const FAILURE: ApiMode = { id: "failure", label: "失敗（500）", reply: () => ({ status: 500, json: { message: "Internal Server Error" } }) };

const API_NOTE = "通信は外へ出さず、用意した返事をこの枠の中で返しています。返事までの時間は、待っている様子を見るための値です。Viteのひな形は`StrictMode`で囲まれているので、手元で開発している間は、はじめの通信が2回起きます。";

const settled = ({ requests }: ReactLabState) => requests.length > 0 && requests.every(({ status }) => status !== undefined);
const LOADING = /読み込み中/;
const hasAlert = ({ html }: ReactLabState) => html.includes('role="alert"');

const USER_TYPE = `export interface User {
  id: number;
  name: string;
  job: string;
}
`;

export const API_STATES: ReactSample = {
  id: "api-states",
  title: "待機・成功・0件・失敗を、画面に出し分ける",
  lead: "いまのコードは、成功したときのことだけを書いてあります。下の「APIの返事」を切り替えながら、残りの画面を足します。",
  open: "src/App.tsx",
  singlePage: true,
  files: {
    "src/main.tsx": MAIN,
    "src/types.ts": USER_TYPE,
    "src/App.tsx": `import { useEffect, useState } from 'react';
import type { User } from './types';

export default function App() {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    async function load() {
      const response = await fetch('/api/users');
      setUsers(await response.json());
    }
    load();
  }, []);

  return (
    <main>
      <h1>メンバー</h1>
      <ul>
        {users.map((user) => (
          <li key={user.id}>{user.name}（{user.job}）</li>
        ))}
      </ul>
    </main>
  );
}
`,
  },
  apis: [
    {
      url: "/api/users",
      label: "メンバーの一覧",
      delay: 1200,
      modes: [SUCCESS, { id: "empty", label: "0件", reply: () => ({ json: [] }) }, FAILURE, OFFLINE],
    },
  ],
  missions: [
    {
      id: "loading",
      text: "返事を待っている間、「読み込み中」と出す（`useState(true)`で始まる`loading`を足す）",
      done: (state) =>
        settled(state) && state.seen.some((text) => LOADING.test(text)) && !LOADING.test(state.text) && state.text.includes("田中 花子"),
      steps: [{ api: "/api/users", mode: "success" }],
    },
    {
      id: "empty",
      text: "「0件」を選ぶと、見出しの下が空になる。「メンバーはまだいません」と出す",
      note: "0件は失敗ではありません。壊れているのではないと分かる文を出します。",
      done: (state) => settled(state) && state.modes["/api/users"] === "empty" && /いません|ありません/.test(state.text) && !hasAlert(state),
      steps: [{ api: "/api/users", mode: "empty" }],
    },
    {
      id: "failure",
      text: '「失敗（500）」を選ぶと、エラーで止まる。`response.ok`を確かめ、`role="alert"`の文で知らせる',
      note: "fetchは、500でも失敗として扱いません。response.okを見て、自分でthrowします。",
      done: (state) => settled(state) && state.modes["/api/users"] === "failure" && hasAlert(state) && !LOADING.test(state.text),
      steps: [{ api: "/api/users", mode: "failure" }],
    },
    {
      id: "offline",
      text: "「通信が切れている」でも、読み込み中のまま止まらず、同じ場所で知らせる",
      note: "返事が届かないときは、fetchそのものが失敗します。catchで受け取ります。",
      done: (state) => settled(state) && state.modes["/api/users"] === "offline" && hasAlert(state) && !LOADING.test(state.text),
      steps: [{ api: "/api/users", mode: "offline" }],
    },
  ],
  answer: {
    "src/App.tsx": `import { useEffect, useState } from 'react';
import type { User } from './types';

export default function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch('/api/users');
        if (!response.ok) throw new Error('HTTP ' + response.status);
        setUsers(await response.json());
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <p>読み込み中...</p>;
  if (error) return <p role="alert">メンバーを読み込めませんでした</p>;
  if (users.length === 0) return <p>メンバーはまだいません</p>;

  return (
    <main>
      <h1>メンバー</h1>
      <ul>
        {users.map((user) => (
          <li key={user.id}>{user.name}（{user.job}）</li>
        ))}
      </ul>
    </main>
  );
}
`,
  },
  note: API_NOTE,
};

export const API_RETRY: ReactSample = {
  id: "api-retry",
  title: "カスタムフックに切り出して、もう一度読み込む",
  lead: "`useFetch`は、データ・待機・失敗の3つをまとめて返します。`refetch`も返すようにして、失敗した画面から読み込み直せるようにします。",
  open: "src/hooks/useFetch.ts",
  singlePage: true,
  files: {
    "src/main.tsx": MAIN,
    "src/types.ts": USER_TYPE,
    "src/App.tsx": `import { useFetch } from './hooks/useFetch';
import type { User } from './types';

export default function App() {
  const { data, loading, error } = useFetch<User[]>('/api/users');

  if (loading) return <p>読み込み中...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <ul>
      {data?.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
`,
    "src/hooks/useFetch.ts": `import { useEffect, useState } from 'react';

export function useFetch<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('読み込めませんでした（' + response.status + '）');
      setData(await response.json());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '不明なエラー');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [url]);

  return { data, loading, error };
}
`,
  },
  apis: [
    {
      url: "/api/users",
      label: "メンバーの一覧",
      delay: 900,
      modes: [
        {
          id: "once",
          label: "1回目だけ失敗",
          reply: ({ count }) => (count === 1 ? { status: 503, json: { message: "Service Unavailable" } } : { json: USERS }),
        },
        SUCCESS,
        FAILURE,
      ],
    },
  ],
  missions: [
    {
      id: "button",
      text: "`useFetch`の戻り値に`refetch: load`を足し、`src/App.tsx`のエラーの文に「もう一度読み込む」ボタンを付ける。押すと2回目の通信が起きる",
      done: ({ clicks, requests }) => clicks.length > 0 && requests.length >= 2 && requests[1].status === 200,
      steps: [{ api: "/api/users", mode: "once" }, { click: "もう一度読み込む" }],
    },
    {
      id: "clear",
      text: "2回目が成功したら、一覧に切り替える（`load`のはじめで`setError(null)`を呼ぶ）",
      note: "前の失敗を消さないと、データが届いてもエラーの画面のままになります。",
      done: ({ requests, text, html }) =>
        requests.length >= 2 && requests[0].status === 503 && text.includes("田中 花子") && !html.includes('role="alert"'),
      steps: [],
    },
    {
      id: "again",
      text: "押してから返事が届くまで、もう一度「読み込み中」に戻す（`setLoading(true)`）",
      done: ({ seen, clicks }) => {
        const failed = seen.findIndex((text) => text.includes("読み込めませんでした"));
        return clicks.length > 0 && failed !== -1 && seen.slice(failed + 1).some((text) => LOADING.test(text));
      },
      steps: [],
    },
  ],
  answer: {
    "src/hooks/useFetch.ts": `import { useEffect, useState } from 'react';

export function useFetch<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(url);
      if (!response.ok) throw new Error('読み込めませんでした（' + response.status + '）');
      setData(await response.json());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '不明なエラー');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [url]);

  return { data, loading, error, refetch: load };
}
`,
    "src/App.tsx": `import { useFetch } from './hooks/useFetch';
import type { User } from './types';

export default function App() {
  const { data, loading, error, refetch } = useFetch<User[]>('/api/users');

  if (loading) return <p>読み込み中...</p>;
  if (error)
    return (
      <div role="alert">
        <p>{error}</p>
        <button onClick={refetch}>もう一度読み込む</button>
      </div>
    );

  return (
    <ul>
      {data?.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
`,
  },
  note: API_NOTE,
};

const sentTitle = (body: unknown): string | null =>
  typeof body === "object" && body !== null && "title" in body && typeof body.title === "string" && body.title !== "" ? body.title : null;

const itemsOf = (html: string) => [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(([, inner]) => inner.replace(/<[^>]*>/g, ""));

export const API_POST: ReactSample = {
  id: "api-post",
  title: "書いた内容を送って、一覧に足す",
  lead: "一覧の表示までは動いています。「追加」を押したときに`POST`で送り、返ってきたTodoを一覧の先頭に足します。",
  open: "src/App.tsx",
  singlePage: true,
  files: {
    "src/main.tsx": MAIN,
    "src/App.tsx": `import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';

interface Todo {
  id: number;
  title: string;
}

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch('/api/todos');
        if (!response.ok) throw new Error('HTTP ' + response.status);
        setTodos(await response.json());
      } catch {
        setError('一覧を読み込めませんでした');
      }
    }
    load();
  }, []);

  const addTodo = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // ここで、titleをPOSTで送る
    setTitle('');
  };

  return (
    <main>
      <h1>Todo</h1>
      <form onSubmit={addTodo}>
        <label>
          やること
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <button>追加</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>
        {todos.map((todo) => (
          <li key={todo.id}>{todo.title}</li>
        ))}
      </ul>
    </main>
  );
}
`,
  },
  apis: [
    {
      url: "/api/todos",
      label: "Todo",
      delay: 700,
      modes: [
        {
          id: "ok",
          label: "どちらも成功",
          reply: ({ method, body, count }) =>
            method === "POST" ? { status: 201, json: { id: 100 + count, title: sentTitle(body) ?? "（題名なし）" } } : { json: [{ id: 1, title: "見積もりを送る" }] },
        },
        {
          id: "post-fails",
          label: "追加だけ失敗",
          reply: ({ method }) => (method === "POST" ? { status: 500, json: { message: "Internal Server Error" } } : { json: [{ id: 1, title: "見積もりを送る" }] }),
        },
        OFFLINE,
      ],
    },
  ],
  missions: [
    {
      id: "send",
      text: "`method: 'POST'`、`headers: { 'Content-Type': 'application/json' }`、`body: JSON.stringify({ title })`を付けて送る。「通信の記録」に、書いた文字が出る",
      note: "`Content-Type`は、送る内容がJSONだと伝えるヘッダーです。付けないと、中身を読まないサーバーがあります。",
      done: ({ requests }) => requests.some(({ method, body }) => method === "POST" && sentTitle(body) !== null),
      steps: [{ fill: "やること", value: "写真を選ぶ" }, { click: "追加" }],
    },
    {
      id: "show",
      text: "返ってきたTodoを、一覧の先頭に足す",
      note: "idを付けるのはサーバーです。送った文字ではなく、返ってきた1件を足します。",
      done: ({ requests, html }) => {
        const post = requests.find(({ method, status }) => method === "POST" && status === 201);
        return post !== undefined && itemsOf(html)[0] === sentTitle(post.body);
      },
      steps: [],
    },
    {
      id: "keep",
      text: "「追加だけ失敗」を選んで送る。`response.ok`が`false`なら`throw`し、`catch`でエラーの文を出す。書いた文字は、入力欄に残す",
      note: "成功する前に空にすると、同じ文をもう一度書くことになります。`catch`は返事が届かないときも受け取るので、「通信が切れている」でも同じ文が出ます。",
      done: ({ requests, html }) => {
        const post = requests.find(({ method, status }) => method === "POST" && status === 500);
        const title = post && sentTitle(post.body);
        return Boolean(title) && html.includes('role="alert"') && html.includes(`value="${title}"`);
      },
      steps: [{ api: "/api/todos", mode: "post-fails" }, { fill: "やること", value: "資料を直す" }, { click: "追加" }],
    },
  ],
  answer: {
    "src/App.tsx": `import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';

interface Todo {
  id: number;
  title: string;
}

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch('/api/todos');
        if (!response.ok) throw new Error('HTTP ' + response.status);
        setTodos(await response.json());
      } catch {
        setError('一覧を読み込めませんでした');
      }
    }
    load();
  }, []);

  const addTodo = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const added: Todo = await response.json();
      setTodos((current) => [added, ...current]);
      setTitle('');
    } catch {
      setError('追加できませんでした。もう一度「追加」を押してください');
    }
  };

  return (
    <main>
      <h1>Todo</h1>
      <form onSubmit={addTodo}>
        <label>
          やること
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <button>追加</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>
        {todos.map((todo) => (
          <li key={todo.id}>{todo.title}</li>
        ))}
      </ul>
    </main>
  );
}
`,
  },
  note: API_NOTE,
};
