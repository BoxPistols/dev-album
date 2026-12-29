import type { LabState, NextSample } from "../core/types";
import { ROOT_LAYOUT, swap } from "./bookshop";
import { logged, opened, said } from "./judge";

const BOOKS_ROUTE = "app/api/books/route.ts";
const BOOK_ROUTE = "app/api/books/[id]/route.ts";
const BOOKS_CODE = `import { books } from "@/lib/books";

export async function ___(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";

  return Response.json(books.filter((book) => book.title.includes(q)));
}
`;
const BOOK_CODE = `import { books } from "@/lib/books";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const book = books.find((item) => item.id === Number(id));
  if (!book) {
    return Response.json({ message: "その本はありません" }, { status: 404 });
  }
  return Response.json(book);
}
`;

/** route.tsを書き、URLを開いてJSONを受け取る */
export const ROUTE_GET: NextSample = {
  id: "route-get",
  title: "route.tsを書いて、URLからJSONを受け取る",
  lead: "`app/api/books/route.ts`の空欄（`___`）に、受け付けるHTTPメソッドの名前を大文字で書きます。書けたら、小さなブラウザのURLの欄から開きます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": `export default function Home() {
  return (
    <main>
      <h1>まちの本屋</h1>
      <p><a href="/api/books">本のデータ（JSON）</a></p>
    </main>
  );
}
`,
    [BOOKS_ROUTE]: BOOKS_CODE,
    "lib/books.ts": `export const books = [
  { id: 1, title: "夜の動物園", price: 1500 },
  { id: 2, title: "はじめての焚き火", price: 1200 },
  { id: 3, title: "夜明けの時刻表", price: 1800 },
];
`,
  },
  open: BOOKS_ROUTE,
  manageFiles: true,
  templates: [{ path: BOOK_ROUTE, code: BOOK_CODE }],
  missions: [
    {
      id: "get",
      text: "空欄を埋めて、`/api/books`を開く",
      note: "ブラウザでURLを開くと、`GET`のリクエストが届きます。`page.tsx`と違い、返ってきたのは画面ではなくデータです。",
      done: (state) => opened(state, "/api/books") && said(state, "はじめての焚き火"),
      steps: [{ go: "/api/books" }],
    },
    {
      id: "query",
      text: "`/api/books?q=夜`を開き、題に「夜」が入る本だけに絞る",
      note: "`?`より後ろの値は、`searchParams`から読めます。",
      done: (state) =>
        /^\/api\/books\?q=/.test(state.url) && said(state, "夜の動物園", "夜明けの時刻表") && !said(state, "はじめての焚き火"),
      steps: [{ go: "/api/books?q=夜" }],
    },
    {
      id: "one",
      text: `\`${BOOK_ROUTE}\`を足して、\`/api/books/2\`を開く`,
      note: "フォルダの名前の`[id]`に入った文字が、`params`で届きます。画面のルーティングと同じ決まりです。",
      done: (state) => state.url === "/api/books/2" && state.status === 200 && said(state, "はじめての焚き火"),
      steps: [{ go: "/api/books/2" }],
    },
    {
      id: "missing",
      text: "無い番号の`/api/books/9`を開き、「サーバーの記録」の番号が404になることを見る",
      note: "2つめの値の`status`で、結果の番号を決めました。受け取る側は、本文を読む前に失敗と分かります。",
      done: (state) => state.url === "/api/books/9" && state.status === 404 && said(state, "その本はありません"),
      steps: [{ go: "/api/books/9" }],
    },
  ],
  answer: { [BOOKS_ROUTE]: swap(BOOKS_CODE, ["___", "GET"]), [BOOK_ROUTE]: BOOK_CODE },
};

const REVIEWS_ROUTE = "app/api/reviews/route.ts";
const REVIEWS_CODE = `import { reviews } from "@/lib/reviews";

export async function GET() {
  return Response.json(reviews);
}

export async function POST(request: Request) {
  const { text } = await request.json();

  reviews.push(text);
  return Response.json({ text }, { status: 201 });
}
`;
const REVIEWS_CHECKED = swap(REVIEWS_CODE, [
  "request.json();\n",
  'request.json();\n  if (!text) {\n    return Response.json({ message: "感想を書いてください" }, { status: 400 });\n  }\n',
]);

/** ブラウザから送ったリクエストに、その番号が返ったか */
const answered = (state: LabState, method: string, status: number) =>
  logged(state, (entry) => entry.kind === "request" && entry.via === "fetch" && entry.method === method && entry.status === status);

/** メソッドを変えて送り、番号と中身を見る */
export const ROUTE_POST: NextSample = {
  id: "route-post",
  title: "GET・POST・DELETEを送って、応答の番号を見る",
  lead: "`page.tsx`のボタンは、`/api/reviews`へリクエストを送り、返ってきた番号と本文をそのまま出します。書く関数を変えて、返事がどう変わるかを見ます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": `"use client";

import { useState } from "react";

export default function SenderPage() {
  const [text, setText] = useState("");
  const [reply, setReply] = useState("まだ送っていません");

  async function send(method: string) {
    const res = await fetch("/api/reviews", {
      method,
      body: method === "POST" ? JSON.stringify({ text }) : undefined,
    });
    setReply(res.status + " " + (await res.text()));
  }

  return (
    <main>
      <label>
        感想 <input value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p>
        <button onClick={() => send("GET")}>GET</button>{" "}
        <button onClick={() => send("POST")}>POST</button>{" "}
        <button onClick={() => send("DELETE")}>DELETE</button>
      </p>
      <p role="status">返事: {reply}</p>
    </main>
  );
}
`,
    [REVIEWS_ROUTE]: REVIEWS_CODE,
    "lib/reviews.ts": `// 本物では、データベースに保存する
export const reviews: string[] = ["絵がきれいでした"];
`,
  },
  open: REVIEWS_ROUTE,
  missions: [
    {
      id: "created",
      text: "感想を書いて「POST」を押し、そのあと「GET」で一覧に入ったことを見る",
      note: "同じURLでも、メソッドごとに別の関数が動きます。`201`は「新しく作った」の番号です。",
      done: (state) => answered(state, "POST", 201) && /返事: 200 .+,(?!"").+/.test(state.text),
      steps: [{ fill: "感想", value: "眠る前に読みました" }, { click: "POST" }, { click: "GET" }],
    },
    {
      id: "empty",
      text: "感想を空にして送ると、空のまま入る。`text`が空なら`400`を返す処理を`POST`に足し、もう一度送る",
      note: "ブラウザの側で空欄を止めていても、APIには直接送れます。確かめる処理は、受け取る側に置きます。",
      done: (state) => answered(state, "POST", 400),
      steps: [{ edit: { [REVIEWS_ROUTE]: REVIEWS_CHECKED } }, { fill: "感想", value: "" }, { click: "POST" }],
    },
    {
      id: "not-allowed",
      text: "「DELETE」を押し、`405`が返ることを見る",
      note: "`DELETE`という名前の関数を書いていないので、Next.jsが「このメソッドは受け付けない」と返しました。",
      done: (state) => answered(state, "DELETE", 405),
      steps: [{ click: "DELETE" }],
    },
  ],
  answer: { [REVIEWS_ROUTE]: REVIEWS_CHECKED },
  note: "この見本は、感想をサーバーのメモリーに置きます。サーバーを動かし直すと消えるので、本物のアプリではデータベースに残します。",
};

const CONTACT_PAGE = `"use client";

import { useState } from "react";

export default function ContactPage() {
  const [status, setStatus] = useState("idle");
  const [errors, setErrors] = useState<string[]>([]);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    setErrors([]);

    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        setStatus("sent");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") return <h1>受け付けました</h1>;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p><label>メール <input name="email" /></label></p>
      <p><label>内容 <input name="message" /></label></p>
      <button disabled={status === "sending"}>
        {status === "sending" ? "送っています" : "送る"}
      </button>
      {status === "error" && <p role="alert">送れませんでした</p>}
      <ul>
        {errors.map((error) => <li key={error}>{error}</li>)}
      </ul>
    </form>
  );
}
`;
const CONTACT_DONE = swap(CONTACT_PAGE, [
  `setStatus("error");\n`,
  `const result = await res.json();\n        setErrors(result.errors ?? []);\n        setStatus("error");\n`,
]);

/** 確かめた結果をAPIが返し、フォームが出す */
export const ROUTE_CONTACT: NextSample = {
  id: "route-contact",
  title: "APIが返した入力の誤りを、フォームに出す",
  lead: "APIは、足りない所を`errors`に入れて返しています。フォームは、まだそれを読んでいません。どこを直せばよいかが、画面で分かるようにします。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": CONTACT_PAGE,
    "app/api/contact/route.ts": `export async function POST(request: Request) {
  const { email, message } = await request.json();

  const errors: string[] = [];
  if (!email.includes("@")) errors.push("メールに@が入っていません");
  if (!message.trim()) errors.push("内容を書いてください");
  if (errors.length > 0) {
    return Response.json({ errors }, { status: 400 });
  }

  // 本物では、メールを送るか、データベースに保存する
  console.log("お問い合わせ:", message);
  return Response.json({ message: "受け付けました" });
}
`,
  },
  missions: [
    {
      id: "vague",
      text: "メールに「aoki」とだけ書いて「送る」を押し、画面に出る文と、「サーバーの記録」の番号を見る",
      note: "`400`が返りました。`fetch`は、番号が400や500でも例外を投げません。`res.ok`で見分けます。",
      done: (state) => answered(state, "POST", 400) && said(state, "送れませんでした"),
      steps: [{ fill: "メール", value: "aoki" }, { click: "送る" }],
    },
    {
      id: "detail",
      text: "`else`の中の`setStatus(\"error\")`の前で`await res.json()`を読み、中の`errors`（無ければ`[]`）を`setErrors`に渡して、もう一度送る",
      note: "直す所が、文で分かるようになりました。サーバーの不調で`errors`の無い返事が来たときは、`[]`を使うので、「送れませんでした」だけが出ます。",
      done: (state) => said(state, "メールに@が入っていません", "内容を書いてください"),
      steps: [{ click: "送る" }],
    },
    {
      id: "sent",
      text: "両方を正しく書いて送り、「受け付けました」と出す",
      note: "`console.log`の内容は、「サーバーの記録」に出ます。",
      done: (state) => answered(state, "POST", 200) && said(state, "受け付けました"),
      steps: [
        { fill: "メール", value: "aoki@example.com" },
        { fill: "内容", value: "取り置きをお願いします" },
        { click: "送る" },
      ],
    },
  ],
  answer: { "app/page.tsx": CONTACT_DONE },
};
