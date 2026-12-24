import type { LabState, LogEntry, NextSample } from "../core/types";
import { lastRequest, logged, opened, said } from "./judge";

/** Next.js 15で変わった所を、書き直して確かめる見本 */

const LAYOUT = `export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
`;

const ITEMS = `export const items = [
  { slug: "mug", name: "マグカップ", colors: { white: "白", blue: "青" } },
  { slug: "plate", name: "平皿", colors: { white: "白", blue: "青" } },
];

export function findItem(slug: string | undefined) {
  return items.find((item) => item.slug === slug);
}
`;

/** 14の書き方（paramsをそのまま読む）を、awaitで受け取る形に直す */
export const NEXT15_ASYNC_PARAMS: NextSample = {
  id: "next15-async-params",
  title: "14の書き方を、15の形に直す",
  lead: "商品のページが、Next.js 14の書き方のままなので、名前も色も出ません。`await`を足して、届いた値を受け取ります。",
  files: {
    "app/layout.tsx": LAYOUT,
    "app/page.tsx": `import Link from "next/link";
import { items } from "@/lib/items";

export default function Home() {
  return (
    <main>
      <h1>うつわの店</h1>
      <ul>
        {items.map((item) => (
          <li key={item.slug}>
            <Link href={"/items/" + item.slug + "?color=blue"}>{item.name}（青）</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
`,
    "app/items/[slug]/page.tsx": `import { findItem } from "@/lib/items";

type Props = {
  params: { slug: string };
  searchParams: { color?: "white" | "blue" };
};

export default function ItemPage({ params, searchParams }: Props) {
  const { slug } = params;
  const { color } = searchParams;
  const item = findItem(slug);

  return (
    <main>
      <h1>商品名: {item?.name ?? "分かりません"}</h1>
      <p>選んだ色: {item && color ? item.colors[color] : "分かりません"}</p>
    </main>
  );
}
`,
    "lib/items.ts": ITEMS,
  },
  open: "app/items/[slug]/page.tsx",
  url: "/items/mug?color=blue",
  missions: [
    {
      id: "params",
      text: "関数に`async`を付け、`params`を`await`で受け取って、商品名を出す",
      note: "`params`は、値そのものではなく「あとで届く約束（Promise）」になりました。`await`で、届いた中身を取り出します。",
      done: (state) => state.url.startsWith("/items/") && /商品名: (マグカップ|平皿)/.test(state.text),
      steps: [{ go: "/items/mug?color=blue" }],
    },
    {
      id: "search-params",
      text: "`searchParams`も同じ形に直し、URLの`?color=blue`から色を出す",
      note: "`params`はフォルダの`[slug]`、`searchParams`はURLの`?`より後ろです。どちらも`await`が要ります。",
      done: (state) => state.url.startsWith("/items/") && /選んだ色: (青|白)/.test(state.text),
      steps: [{ go: "/items/mug?color=blue" }],
    },
    {
      id: "from-list",
      text: "`/`を開き、一覧の「平皿（青）」のリンクから商品のページへ移る",
      note: "1つの`page.tsx`が、届いた`slug`に合わせて別の商品を出しました。",
      done: (state) => opened(state, "/items/plate?color=blue", "navigation") && said(state, "商品名: 平皿", "選んだ色: 青"),
      steps: [{ go: "/" }, { click: "平皿（青）" }],
    },
  ],
  note: "この枠はNext.js 16のまねなので、`await`が無いと値が空になります。15のときは移行のための猶予があり、警告を出しながら値を読めました。",
  answer: {
    "app/items/[slug]/page.tsx": `import { findItem } from "@/lib/items";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: "white" | "blue" }>;
};

export default async function ItemPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { color } = await searchParams;
  const item = findItem(slug);

  return (
    <main>
      <h1>商品名: {item?.name ?? "分かりません"}</h1>
      <p>選んだ色: {item && color ? item.colors[color] : "分かりません"}</p>
    </main>
  );
}
`,
  },
};

const COUNTER = "https://api.example.com/count";

/** いま出ている画面で、番号をどこから持ってきたか */
const cacheOfLast = (state: LabState) => lastRequest(state).find(({ kind, url }) => kind === "fetch" && url === COUNTER);
/** 裏で聞き直したか */
const refetched = ({ kind, url, text }: LogEntry) => kind === "fetch" && url === COUNTER && text === "background";
const codeOf = (state: LabState) => state.files["app/page.tsx"] ?? "";

/** fetchの既定が「残さない」になったことを、番号の増え方で見る */
export const NEXT15_FETCH_CACHE: NextSample = {
  id: "next15-fetch-cache",
  title: "fetchの答えを、残すか・残さないか",
  lead: "APIは、聞かれるたびに1つ大きい番号を返します。再読み込みで番号が増えるかを見れば、答えが残っているかが分かります。",
  files: {
    "app/layout.tsx": LAYOUT,
    "app/page.tsx": `export default async function Home() {
  // Next.js 15からは、何も付けないと答えを残さない
  const res = await fetch("${COUNTER}");
  const { n } = await res.json();

  return (
    <main>
      <h1>届いた番号: {n}</h1>
      <p>再読み込みして、番号が増えるかを見ます。</p>
    </main>
  );
}
`,
  },
  apis: [
    {
      url: COUNTER,
      label: "番号のAPI",
      delay: 300,
      reply: (_, count) => ({ json: { n: count } }),
    },
  ],
  clock: [60],
  missions: [
    {
      id: "default",
      text: "そのままのコードで、小さなブラウザを2回以上、再読み込みする",
      note: "開くたびにAPIに聞いたので、番号が増えました。サーバーの記録にも、聞いた行が毎回出ています。",
      done: (state) => {
        const last = cacheOfLast(state);
        return state.visits.length >= 3 && last !== undefined && last.cache === undefined && said(state, "届いた番号");
      },
      steps: [
        { edit: { "app/page.tsx": `export default async function Home() {
  const res = await fetch("${COUNTER}");
  const { n } = await res.json();
  return <h1>届いた番号: {n}</h1>;
}
` } },
        { reload: true },
        { reload: true },
        { reload: true },
      ],
    },
    {
      id: "force-cache",
      text: "`fetch`の2つ目に`{ cache: \"force-cache\" }`を書き、もう一度2回、再読み込みする",
      note: "番号が止まりました。Next.js 14までは、何も書かなくてもこの動きでした。",
      done: (state) => cacheOfLast(state)?.cache === "hit" && codeOf(state).includes("force-cache"),
      steps: [
        { edit: { "app/page.tsx": `export default async function Home() {
  const res = await fetch("${COUNTER}", { cache: "force-cache" });
  const { n } = await res.json();
  return <h1>届いた番号: {n}</h1>;
}
` } },
        { reload: true },
        { reload: true },
      ],
    },
    {
      id: "revalidate",
      text: "`{ next: { revalidate: 60 } }`に変えて再読み込みし、「1分進める」のあとに2回、再読み込みする",
      note: "期限が切れて最初に開いた人には古い番号を返し、裏で聞き直します。新しい番号は、その次に開いたときに出ます。",
      done: (state) => logged(state, refetched) && cacheOfLast(state)?.cache === "hit" && codeOf(state).includes("revalidate"),
      steps: [
        { edit: { "app/page.tsx": `export default async function Home() {
  const res = await fetch("${COUNTER}", { next: { revalidate: 60 } });
  const { n } = await res.json();
  return <h1>届いた番号: {n}</h1>;
}
` } },
        { reload: true },
        { clock: 60 },
        { reload: true },
        { reload: true },
      ],
    },
  ],
  answer: {
    "app/page.tsx": `export default async function Home() {
  // 答えを残し、60秒たったら聞き直す
  const res = await fetch("${COUNTER}", { next: { revalidate: 60 } });
  const { n } = await res.json();

  return (
    <main>
      <h1>届いた番号: {n}</h1>
      <p>再読み込みして、番号が増えるかを見ます。</p>
    </main>
  );
}
`,
  },
  note: "この枠は`npm run dev`のまねです。公開したサイトでは、何も付けない`fetch`だけのページは、ビルドのときに1回だけ聞いて作り置きされます（下の説明を参照）。",
};

const VIEWS = "https://log.example.com/views";

/** 直近のリクエストで、記録のAPIへの送信が「返事のあと」になったか */
const loggedAfter = (state: LabState) => {
  const rows = lastRequest(state);
  const after = rows.findIndex(({ kind }) => kind === "after");
  const sent = rows.findIndex(({ kind, url }) => kind === "fetch" && url === VIEWS);
  return after !== -1 && sent > after;
};

const VIEWS_LIB = `/** 見られた回数を、外の集計サービスへ送る（返事に2秒かかる） */
export async function sendView(page: string) {
  console.log("集計を送り始めました");
  const res = await fetch("${VIEWS}", {
    method: "POST",
    body: JSON.stringify({ page }),
  });
  console.log(res.ok ? "集計が終わりました" : "集計に失敗しました");
}
`;

/** 記録の送信を、返事のあとへ回す */
export const NEXT15_AFTER: NextSample = {
  id: "next15-after",
  title: "待たせている処理を、返事のあとへ回す",
  lead: "`/report`は、見られた回数を送り終えるまで画面を返さないので、2秒待ちます。`after()`に移すと、先に画面が出ます。",
  files: {
    "app/layout.tsx": LAYOUT,
    "app/page.tsx": `import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>社内ポータル</h1>
      <Link href="/report">今月のレポート</Link>
    </main>
  );
}
`,
    "app/report/page.tsx": `import { after } from "next/server";
import { sendView } from "@/lib/views";

export default async function ReportPage() {
  // ここで2秒、読む人を待たせている
  await sendView("/report");

  return (
    <main>
      <h1>今月のレポート</h1>
      <p>問い合わせは、先月より12件増えました。</p>
    </main>
  );
}
`,
    "lib/views.ts": VIEWS_LIB,
  },
  open: "app/report/page.tsx",
  apis: [{ url: VIEWS, label: "集計のサービス", delay: 2000, reply: () => ({ json: { ok: true } }) }],
  missions: [
    {
      id: "wait",
      text: "書き換える前に、リンクから`/report`へ移って、画面が出るまでの長さを見る",
      note: "集計の返事を受け取ってから、画面を作り始めています。読む人には関係のない待ち時間です。",
      done: (state) => opened(state, "/report") && said(state, "12件") && !loggedAfter(state),
      steps: [
        { edit: { "app/report/page.tsx": `import { sendView } from "@/lib/views";

export default async function ReportPage() {
  await sendView("/report");
  return <p>問い合わせは、先月より12件増えました。</p>;
}
` } },
        { go: "/report" },
      ],
    },
    {
      id: "after",
      text: "`await sendView(…)`を`after(() => sendView(\"/report\"));`に変え、もう一度`/report`を開く",
      note: "画面が先に届き、サーバーの記録では「返事をしたあとに動いた」の下に、集計の送信が並びました。",
      done: loggedAfter,
      steps: [
        { edit: { "app/report/page.tsx": `import { after } from "next/server";
import { sendView } from "@/lib/views";

export default function ReportPage() {
  after(() => sendView("/report"));
  return <p>問い合わせは、先月より12件増えました。</p>;
}
` } },
        { go: "/report" },
      ],
    },
    {
      id: "fail",
      text: "`after()`のまま、「集計のサービス」を失敗（500）にして`/report`を開く",
      note: "集計が失敗しても、画面はもう届いています。失敗は、サーバーの記録にだけ残ります。`after()`の中の失敗は、自動ではやり直されません。",
      done: (state) => loggedAfter(state) && said(state, "12件") && lastRequest(state).some(({ kind, url, status }) => kind === "fetch" && url === VIEWS && status === 500),
      steps: [{ api: VIEWS, fail: true }, { go: "/report" }],
    },
  ],
  answer: {
    "app/report/page.tsx": `import { after } from "next/server";
import { sendView } from "@/lib/views";

export default function ReportPage() {
  // 画面を返したあとに動く
  after(() => sendView("/report"));

  return (
    <main>
      <h1>今月のレポート</h1>
      <p>問い合わせは、先月より12件増えました。</p>
    </main>
  );
}
`,
  },
  note: "集計のサービスと2秒の待ち時間は、この枠のために用意した物です。この枠は`npm run dev`のまねです。公開したサイトでは、このページのように毎回同じ画面はビルドのときに作り置きされ、`after()`もそのとき1回だけ動きます。開かれるたびに数えるには、部品に`async`を付け、`after()`の前で`await connection();`を呼びます（`connection`は`next/server`からimportします）。",
};

/** forbidden()とunauthorized()で、入れない理由ごとの画面を出す */
export const NEXT15_AUTH: NextSample = {
  id: "next15-auth",
  title: "入れない理由ごとに、画面を分ける",
  lead: "`/admin`は、だれが開いても同じ文だけを出します。ログインしていない人には401、管理者でない人には403の画面を返します。",
  files: {
    "next.config.ts": `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    authInterrupts: true,
  },
};

export default nextConfig;
`,
    "app/layout.tsx": LAYOUT,
    "app/page.tsx": `import Link from "next/link";
import { login } from "./actions";

export default function Home() {
  return (
    <main>
      <h1>だれとして開きますか</h1>
      <form action={login}>
        <button name="role" value="">ログアウトする</button>
        <button name="role" value="staff">スタッフになる</button>
        <button name="role" value="admin">管理者になる</button>
      </form>
      <Link href="/admin">管理画面を開く</Link>
    </main>
  );
}
`,
    "app/actions.ts": `"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function login(formData: FormData) {
  const store = await cookies();
  store.set("role", String(formData.get("role")));
  redirect("/admin");
}
`,
    "app/admin/page.tsx": `import { cookies } from "next/headers";
import { forbidden, unauthorized } from "next/navigation";

export default async function AdminPage() {
  const role = (await cookies()).get("role")?.value;

  if (!role) return <p>表示できません</p>;
  if (role !== "admin") return <p>表示できません</p>;

  return <h1>売上の管理画面</h1>;
}
`,
    "app/unauthorized.tsx": `import Link from "next/link";

export default function Unauthorized() {
  return (
    <main>
      <h1>ログインが必要です</h1>
      <Link href="/">入り口へ戻る</Link>
    </main>
  );
}
`,
    "app/forbidden.tsx": `import Link from "next/link";

export default function Forbidden() {
  return (
    <main>
      <h1>管理者だけが開けます</h1>
      <Link href="/">入り口へ戻る</Link>
    </main>
  );
}
`,
  },
  open: "app/admin/page.tsx",
  missions: [
    {
      id: "unauthorized",
      text: "1つ目の`return`を`unauthorized();`に変える。ログインしないで`/admin`を開き、再読み込みして状態コードを見る",
      note: "状態コードが401になり、`app/unauthorized.tsx`の画面が出ました。「だれか分からない」という返事です。リンクやボタンで移ったときは、同じ画面が出ても状態コードは200のままです。URLを直接開いたときに401になります。",
      done: (state) => state.url === "/admin" && state.status === 401 && said(state, "ログインが必要です"),
      steps: [{ go: "/" }, { click: "管理画面を開く" }, { reload: true }],
    },
    {
      id: "forbidden",
      text: "2つ目の`return`を`forbidden();`に変える。`/`で「スタッフになる」を押してから、再読み込みする",
      note: "403は「だれかは分かったが、開く権利が無い」という返事です。",
      done: (state) => state.url === "/admin" && state.status === 403 && said(state, "管理者だけが開けます"),
      steps: [{ go: "/" }, { click: "スタッフになる" }, { reload: true }],
    },
    {
      id: "admin",
      text: "`/`へ戻り、「管理者になる」を押して、管理画面まで進む",
      done: (state) => state.url === "/admin" && said(state, "売上の管理画面"),
      steps: [{ go: "/" }, { click: "管理者になる" }],
    },
  ],
  answer: {
    "app/admin/page.tsx": `import { cookies } from "next/headers";
import { forbidden, unauthorized } from "next/navigation";

export default async function AdminPage() {
  const role = (await cookies()).get("role")?.value;

  if (!role) unauthorized();
  if (role !== "admin") forbidden();

  return <h1>売上の管理画面</h1>;
}
`,
  },
  note: "Cookieに役割の名前をそのまま入れるのは、この枠を短くするためです。本物では、書き換えられない形のログイン情報を使います。",
};
