import type { LabState, NextSample } from "../core/types";
import { navLayout, swap } from "./bookshop";
import { said } from "./judge";

const PROXY = "proxy.ts";
const GUARD = `import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const session = request.cookies.get("session");

  if (___) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/dashboard",
};
`;
const GUARD_FILLED = swap(GUARD, ["___", "!session"]);
const GUARD_DONE = swap(GUARD_FILLED, ['"/dashboard"', '"/dashboard/:path*"']);

/** そのURLへのリクエストを、proxyがほかのURLへ回したか */
const turnedAway = (state: LabState, from: string, to = "/login") =>
  state.log.some(
    (entry) =>
      entry.kind === "proxy" &&
      entry.text === "redirect" &&
      entry.url === to &&
      state.log.some((request) => request.id === entry.request && request.url === from),
  );

/** Cookieが無ければ、ログインの画面へ回す */
export const PROXY_GUARD: NextSample = {
  id: "proxy-guard",
  title: "Cookieの有無で、/dashboardへの通り道を変える",
  lead: "`proxy.ts`は、ページより先に動きます。空欄（`___`）に「ログインしていないとき」の条件を書くと、`/dashboard`に来た人をログインの画面へ回せます。",
  files: {
    "app/layout.tsx": navLayout([
      ["/", "トップ"],
      ["/dashboard", "管理"],
      ["/dashboard/sales", "売上"],
    ]),
    "app/page.tsx": `import { logout } from "./actions";

export default function Home() {
  return (
    <main>
      <h1>まちの本屋</h1>
      <form action={logout}>
        <button>ログアウト</button>
      </form>
    </main>
  );
}
`,
    "app/dashboard/page.tsx": `export default function DashboardPage() {
  return <h1>お店の管理</h1>;
}
`,
    "app/dashboard/sales/page.tsx": `export default function SalesPage() {
  return <h1>今月の売上: 482,000円</h1>;
}
`,
    "app/login/page.tsx": `import { login } from "../actions";

export default function LoginPage() {
  return (
    <main>
      <h1>ログインしてください</h1>
      <form action={login}>
        <button>青木としてログイン</button>
      </form>
    </main>
  );
}
`,
    "app/actions.ts": `"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function login() {
  (await cookies()).set("session", "aoki", { httpOnly: true });
  redirect("/dashboard");
}

export async function logout() {
  (await cookies()).delete("session");
  redirect("/");
}
`,
    [PROXY]: GUARD,
  },
  open: PROXY,
  missions: [
    {
      id: "turn-away",
      text: "空欄を埋めて「管理」を押し、ログインの画面へ回されることを見る",
      note: "「サーバーの記録」では、`proxy.ts`のところで行き先が変わり、`app/dashboard/page.tsx`は動いていません。",
      done: (state) => turnedAway(state, "/dashboard") && state.url === "/login",
      steps: [{ click: "管理" }],
    },
    {
      id: "login",
      text: "「青木としてログイン」を押し、管理の画面が開くことを見る",
      note: "Server Actionが`session`というCookieを付けました。次からのリクエストにはCookieが付くので、`proxy.ts`を通り抜けます。",
      done: (state) => "session" in state.cookies && state.url === "/dashboard" && said(state, "お店の管理"),
      steps: [{ click: "青木としてログイン" }],
    },
    {
      id: "subpath",
      text: "ログアウトして「売上」を押すと、開けてしまう。`matcher`を`\"/dashboard/:path*\"`に変えて、もう一度開く",
      note: "`\"/dashboard\"`だけでは、その下のURLで`proxy`が動きません。`:path*`を付けると、下のURLすべてが対象になります。",
      done: (state) => turnedAway(state, "/dashboard/sales") && !("session" in state.cookies) && state.url === "/login",
      steps: [{ go: "/" }, { click: "ログアウト" }, { click: "売上" }],
    },
  ],
  answer: { [PROXY]: GUARD_DONE },
  note: "この見本は、Cookieがあるかどうかだけを見ています。本物では、推測できない値を使い、データを返すところでも、もう一度確かめます。",
};

const MOVE = `import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  return NextResponse.redirect(new URL("/news", request.url));
}

export const config = {
  matcher: "/old-news",
};
`;

/** redirectとrewriteの違い */
export const PROXY_REWRITE: NextSample = {
  id: "proxy-rewrite",
  title: "redirectとrewriteで、URLの欄を見比べる",
  lead: "`/old-news`というページはありません。`proxy.ts`が、`/news`の画面を出しています。URLの欄がどう変わるかを見ます。",
  files: {
    "app/layout.tsx": navLayout([
      ["/", "トップ"],
      ["/old-news", "古いURL"],
    ]),
    "app/page.tsx": `export default function Home() {
  return <h1>まちの本屋</h1>;
}
`,
    "app/news/page.tsx": `export default function NewsPage() {
  return <h1>今月のお知らせ</h1>;
}
`,
    [PROXY]: MOVE,
  },
  open: PROXY,
  missions: [
    {
      id: "redirect",
      text: "「古いURL」を押し、URLの欄が`/news`に変わることを見る",
      note: "ブラウザに「`/news`へ行ってください」と返し、ブラウザが改めて`/news`を開きました。リクエストは2回です。",
      done: (state) => turnedAway(state, "/old-news", "/news") && state.url === "/news" && said(state, "今月のお知らせ"),
      steps: [{ edit: { [PROXY]: MOVE } }, { click: "古いURL" }],
    },
    {
      id: "rewrite",
      text: "`redirect`を`rewrite`に変えて、もう一度「古いURL」を押す",
      note: "同じ画面が、`/old-news`のまま出ました。別のページを使ったことは、ブラウザには伝わりません。",
      done: (state) => state.url === "/old-news" && said(state, "今月のお知らせ"),
      steps: [{ edit: { [PROXY]: swap(MOVE, [".redirect(", ".rewrite("]) } }, { go: "/" }, { click: "古いURL" }],
    },
  ],
  answer: { [PROXY]: swap(MOVE, [".redirect(", ".rewrite("]) },
};

const PASS = `import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);

  const response = NextResponse.next({ request: { headers } });

  return response;
}

export const config = {
  // Next.jsが配るファイル（JavaScriptなど）のリクエストでは動かさない
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)",
};
`;
const WITH_PATH = swap(PASS, ["request.headers);\n", 'request.headers);\n  headers.set("x-pathname", request.nextUrl.pathname);\n']);
const VISITS = `
  const visits = Number(request.cookies.get("visits")?.value ?? 0) + 1;
  response.cookies.set("visits", String(visits));
`;

/** ヘッダーとCookieで、ページに値を渡す */
export const PROXY_HEADER: NextSample = {
  id: "proxy-header",
  title: "ヘッダーとCookieで、ページに値を渡す",
  lead: "ページは、`x-pathname`というヘッダーと、`visits`というCookieを読んで表示します。どちらも、まだ届いていません。`proxy.ts`から渡します。",
  files: {
    "app/layout.tsx": navLayout([
      ["/", "トップ"],
      ["/map", "地図"],
    ]),
    "components/from-proxy.tsx": `import { cookies, headers } from "next/headers";

export async function FromProxy() {
  const path = (await headers()).get("x-pathname");
  const visits = (await cookies()).get("visits")?.value;
  return (
    <ul>
      <li>届いたパス: {path ?? "なし"}</li>
      <li>開いた回数: {visits ?? "なし"}</li>
    </ul>
  );
}
`,
    "app/page.tsx": `import { FromProxy } from "@/components/from-proxy";

export default function Home() {
  return (
    <main>
      <h1>まちの本屋</h1>
      <FromProxy />
    </main>
  );
}
`,
    "app/map/page.tsx": `import { FromProxy } from "@/components/from-proxy";

export default function MapPage() {
  return (
    <main>
      <h1>お店の地図</h1>
      <FromProxy />
    </main>
  );
}
`,
    [PROXY]: PASS,
  },
  open: PROXY,
  missions: [
    {
      id: "header",
      text: "`new Headers(…)`の次の行に`headers.set(\"x-pathname\", request.nextUrl.pathname);`を足し、「地図」を押す",
      note: "サーバーの部品には、いまのURLを読む関数がありません。`proxy.ts`がヘッダーに書くと、`headers()`で受け取れます。",
      done: (state) => state.url === "/map" && said(state, "届いたパス: /map"),
      steps: [{ click: "地図" }],
    },
    {
      id: "cookie",
      text: "`return`の前で、Cookieの`visits`を読み、1を足して`response.cookies.set(\"visits\", …)`で書き戻す。何度か読み込み直す",
      note: "Cookieは、ブラウザが覚えています。読み込み直しても数が続きます。",
      done: (state) => Number(/開いた回数: (\d+)/.exec(state.text)?.[1] ?? 0) >= 2,
      steps: [{ reload: true }, { reload: true }],
    },
  ],
  answer: { [PROXY]: swap(WITH_PATH, ["{ headers } });\n", `{ headers } });\n${VISITS}`]) },
  note: "`matcher`を書かないと、JavaScriptや画像のリクエストでも`proxy`が動き、そのたびに数が増えます。公開したサイトでは、リンクの先読みでも動くので、数は開いた回数より多くなります。",
};
