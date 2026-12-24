import type { LabState, LogEntry, NextSample } from "../core/types";
import { ROOT_LAYOUT, swap } from "./bookshop";
import { clicked, lastRequest, said } from "./judge";

const ACTIONS = "app/actions.ts";
const ADD_ACTION = `"use server";

import { tasks } from "@/lib/tasks";

export async function addTask(formData: FormData) {
  const title = String(formData.get("title"));
  tasks.push(title);
}
`;
const ADD_AND_REFRESH = swap(
  ADD_ACTION,
  ['import { tasks }', 'import { revalidatePath } from "next/cache";\nimport { tasks }'],
  ["tasks.push(title);", 'tasks.push(title);\n  revalidatePath("/");'],
);

const byAction = (state: LabState) => lastRequest(state)[0]?.via === "action";
/** いちばん新しい、送信の行。先に別の書き方を試した記録は入れない */
function lastSent({ log }: LabState): LogEntry[] {
  const head = log.findLast(({ kind, via }) => kind === "request" && via === "action");
  return head ? log.filter(({ request }) => request === head.id) : [];
}
const refreshed = (state: LabState) => lastRequest(state).some(({ kind }) => kind === "revalidate");

/** フォームから足し、一覧を作り直す */
export const ACTION_TODO: NextSample = {
  id: "action-todo",
  title: "フォームで足した物を、一覧に出す",
  lead: "フォームを送ると、`app/actions.ts`の`addTask`がサーバーで動きます。いまは、足しても一覧が変わりません。画面を作り直す合図を足します。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": `import { tasks } from "@/lib/tasks";
import { addTask } from "./actions";

export default function TasksPage() {
  return (
    <main>
      <h1>今日の仕事</h1>
      <ul>
        {tasks.map((title, i) => (
          <li key={i}>{title}</li>
        ))}
      </ul>
      <form action={addTask}>
        <label>仕事 <input name="title" required /></label>{" "}
        <button>足す</button>
      </form>
    </main>
  );
}
`,
    [ACTIONS]: ADD_ACTION,
    "lib/tasks.ts": `// 本物では、データベースに保存する
export const tasks: string[] = ["棚を整える"];
`,
  },
  open: ACTIONS,
  missions: [
    {
      id: "stale",
      text: "仕事を書いて「足す」を押す。一覧が変わらないことを見てから、読み込み直す",
      note: "サーバーのデータは増えていました。一覧は、前に作った画面のままだったということです。",
      done: (state) =>
        clicked(state, "足す") &&
        lastRequest(state)[0]?.via === "document" &&
        lastSent(state).some(({ kind }) => kind === "action") &&
        !lastSent(state).some(({ kind }) => kind === "revalidate"),
      steps: [
        { edit: { [ACTIONS]: ADD_ACTION } },
        { fill: "仕事", value: "値札を作る" },
        { click: "足す" },
        { reload: true },
      ],
    },
    {
      id: "fresh",
      text: "`next/cache`から`revalidatePath`を読み込み、`tasks.push(title);`の次に`revalidatePath(\"/\");`を書いて、もう一度足す",
      note: "1回の往復で、処理の結果と新しい一覧がいっしょに返りました。読み込み直しは要りません。",
      done: (state) => byAction(state) && refreshed(state) && (state.html.match(/<li/g) ?? []).length > 1,
      steps: [
        { edit: { [ACTIONS]: ADD_AND_REFRESH } },
        { fill: "仕事", value: "値札を作る" },
        { click: "足す" },
      ],
    },
  ],
  answer: { [ACTIONS]: ADD_AND_REFRESH },
  note: "`npm run dev`での動きです。公開用に組み立てると、このページは先に作られるので、`revalidatePath`が無ければ、読み込み直しても古い一覧のままです。",
};

const FORM = "components/member-form.tsx";
const FORM_CODE = `"use client";

import { useActionState } from "react";
import { register } from "@/app/actions";

export function MemberForm() {
  const [state, formAction, pending] = useActionState(___, {
    name: "",
    message: "",
  });

  return (
    <form action={formAction}>
      <label>
        お名前 <input name="name" defaultValue={state.name} />
      </label>{" "}
      <button disabled={___}>{pending ? "送っています" : "登録する"}</button>
      <p role="status">{state.message}</p>
    </form>
  );
}
`;
const MEMBERS_API = "https://api.example.com/members";

/** 待っている間の表示と、入力の誤り */
export const ACTION_STATE: NextSample = {
  id: "action-state",
  title: "送っている間の表示と、入力の誤りを出す",
  lead: "2つの空欄（`___`）を埋めると動きます。1つめは、送ったときに動かす関数。2つめは、送っている間だけ`true`になる値です。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": `import { MemberForm } from "@/components/member-form";

export default function JoinPage() {
  return (
    <main>
      <h1>会員になる</h1>
      <MemberForm />
    </main>
  );
}
`,
    [FORM]: FORM_CODE,
    [ACTIONS]: `"use server";

export async function register(prev: unknown, formData: FormData) {
  const name = String(formData.get("name")).trim();
  if (!name) return { name, message: "お名前を書いてください" };

  const res = await fetch("${MEMBERS_API}", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    return { name, message: "登録が終わりませんでした。もう一度送ってください" };
  }
  return { name: "", message: name + "さんを登録しました" };
}
`,
  },
  open: FORM,
  apis: [{ url: MEMBERS_API, label: "会員のAPI", delay: 1000, reply: () => ({ status: 201, json: { ok: true } }) }],
  missions: [
    {
      id: "empty",
      text: "空欄を埋めて、名前を書かずに「登録する」を押す",
      note: "サーバーで確かめた結果が、`state`に入って戻りました。",
      done: (state) => clicked(state, "登録する") && said(state, "お名前を書いてください"),
      steps: [{ click: "登録する" }],
    },
    {
      id: "pending",
      text: "名前を書いて送り、返事が来るまで、ボタンの文字が変わって押せなくなることを見る",
      note: "`pending`が`true`の間は押せないので、同じ内容が2回送られません。",
      // 名前が空のままでも、返事を待つ間は同じ画面になる。会員のAPIに聞きに行ったときだけを数える
      done: (state) =>
        said(state, "送っています") &&
        /<button[^>]*disabled/.test(state.html) &&
        lastRequest(state).some(({ kind }) => kind === "fetch"),
      steps: [{ fill: "お名前", value: "青木" }, { click: "登録する" }],
    },
    {
      id: "fail",
      text: "「失敗（500）を返す」に印を付けて送り、書いた名前が残ったまま、文が出ることを見る",
      note: "Reactは、送り終わったフォームの入力を空に戻します。`defaultValue={state.name}`で、送った名前を入れ直しています。",
      done: (state) => said(state, "登録が終わりませんでした"),
      steps: [{ api: MEMBERS_API, fail: true }, { fill: "お名前", value: "青木" }, { click: "登録する" }],
    },
  ],
  answer: { [FORM]: swap(FORM_CODE, ["___", "register"], ["___", "pending"]) },
};

const BUY = `"use server";

import { revalidatePath } from "next/cache";
import { books, orders } from "@/lib/shop";

export async function buy(formData: FormData) {
  const id = Number(formData.get("id"));
  const price = Number(formData.get("price"));

  orders.push({ id, price });
  revalidatePath("/");
}
`;
const BUY_CHECKED = swap(BUY, [
  '  const price = Number(formData.get("price"));\n\n  orders.push({ id, price });',
  '  const book = books.find((item) => item.id === id);\n  if (!book) return;\n\n  orders.push({ id, price: book.price });',
]);
const DIRECT = "1円にして直接送る";

/** ブラウザから届いた値を信じない */
export const ACTION_TRUST: NextSample = {
  id: "action-trust",
  title: "届いた値段を、そのまま信じない",
  lead: "Server Actionは、フォームを通さなくても呼べます。「1円にして直接送る」は、値を書き換えて送る人の代わりで、1800円の「海辺の時刻表」を1円で注文します。いまの`buy`がどう受け取るかを見ます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": `import { DirectCall } from "@/components/direct-call";
import { books, orders } from "@/lib/shop";
import { buy } from "./actions";

export default function ShopPage() {
  const [book] = books;
  return (
    <main>
      <h1>{book.title}</h1>
      <form action={buy}>
        <input type="hidden" name="id" value={book.id} />
        <input type="hidden" name="price" value={book.price} />
        <button>{book.price}円で買う</button>
      </form>
      <DirectCall />
      <ol>
        {orders.map((order, i) => (
          <li key={i}>注文: {order.price}円</li>
        ))}
      </ol>
    </main>
  );
}
`,
    [ACTIONS]: BUY,
    "components/direct-call.tsx": `"use client";

import { buy } from "@/app/actions";

export function DirectCall() {
  async function send() {
    const data = new FormData();
    data.set("id", "2");
    data.set("price", "1");
    await buy(data);
  }

  return <button onClick={send}>${DIRECT}</button>;
}
`,
    "lib/shop.ts": `export const books = [
  { id: 1, title: "夜の動物園", price: 1500 },
  { id: 2, title: "海辺の時刻表", price: 1800 },
];
export const orders: { id: number; price: number }[] = [];
`,
  },
  open: ACTIONS,
  missions: [
    {
      id: "form",
      text: "「1500円で買う」を押し、注文が入ることを見る",
      note: "`type=\"hidden\"`の値も、フォームの中身としてブラウザから届いています。",
      done: (state) => clicked(state, "円で買う") && said(state, "注文: 1500円"),
      steps: [{ click: "1500円で買う" }],
    },
    {
      id: "tampered",
      text: `「${DIRECT}」を押し、1円の注文が入ることを見る`,
      note: "画面に値段の欄が無くても、届く値は書き換えられます。",
      done: (state) => clicked(state, DIRECT) && said(state, "注文: 1円"),
      steps: [{ edit: { [ACTIONS]: BUY } }, { click: DIRECT }],
    },
    {
      id: "checked",
      text: `\`buy\`が受け取るのを\`id\`だけにし、値段は\`books\`から探して入れる。もう一度「${DIRECT}」を押し、1800円の注文になることを見る`,
      note: "値段を決めるのは、サーバーが持っているデータだけになりました。ログインしているかも、同じように関数の中で確かめます。",
      done: (state) => said(state, "注文: 1800円"),
      steps: [{ edit: { [ACTIONS]: BUY_CHECKED } }, { click: DIRECT }],
    },
  ],
  answer: { [ACTIONS]: BUY_CHECKED },
  note: "本物では、Server Actionごとの番号を付けたPOSTのリクエストを、ブラウザの外からも送れます。",
};
