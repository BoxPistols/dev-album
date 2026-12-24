import type { NextSample } from "../core/types";
import { clicked, failed, lastRequest, opened, ran, said } from "./judge";

const ROOT_LAYOUT = `export default function RootLayout({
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

/** フォルダとファイルを足すと、URLが増える */
export const ROUTING_FOLDERS: NextSample = {
  id: "routing-folders",
  title: "ファイルを足して、URLを増やす",
  lead: "`app/`の中にフォルダと`page.tsx`を足すと、その道がそのままURLになります。右の小さなブラウザで開いて確かめます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": `import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>まちの本屋</h1>
      <p>ようこそ。</p>
      <Link href="/news">お知らせ</Link>
    </main>
  );
}
`,
    "app/news/page.tsx": `export default function NewsPage() {
  return (
    <main>
      <h1>お知らせ</h1>
      <p>土曜日は、読み聞かせの会があります。</p>
    </main>
  );
}
`,
  },
  manageFiles: true,
  templates: [
    {
      path: "app/about/page.tsx",
      code: `export default function AboutPage() {
  return (
    <main>
      <h1>お店について</h1>
      <p>1987年から、駅前で本を売っています。</p>
    </main>
  );
}
`,
    },
    { path: "app/about/access/page.tsx", code: `export default function AccessPage() {
  return <h1>お店への道順</h1>;
}
` },
  ],
  missions: [
    {
      id: "add-page",
      text: "「ファイルを足す」で`app/about/page.tsx`を作り、`/about`を開く",
      note: "URLを登録する設定ファイルはありません。フォルダの名前が、そのままURLになりました。",
      done: (state) => opened(state, "/about"),
      steps: [{ go: "/about" }],
    },
    {
      id: "missing",
      text: "まだ作っていないURL（例: `/contact`）を開いて、状態コードを見る",
      note: "`page.tsx`の無いURLには、Next.jsが404の画面を返します。",
      done: (state) => state.visits.some(({ status }) => status === 404),
      steps: [{ go: "/contact" }],
    },
    {
      id: "link",
      text: "`app/page.tsx`に`<Link href=\"/about\">`を足し、画面のリンクから`/about`へ移る",
      note: "`Link`で移ると、ページを読み込み直さず、変わる部分だけがサーバーから届きます。",
      done: (state) => opened(state, "/about", "navigation"),
      steps: [{ go: "/" }, { click: "お店について" }],
    },
  ],
  note: "この枠は`npm run dev`のまねです。公開したサイトでは、`Link`の先が前もって読み込まれるので、移動がさらに速くなります。",
  answer: {
    "app/page.tsx": `import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>まちの本屋</h1>
      <p>ようこそ。</p>
      <nav>
        <Link href="/news">お知らせ</Link>
        <Link href="/about">お店について</Link>
      </nav>
    </main>
  );
}
`,
    "app/about/page.tsx": `export default function AboutPage() {
  return (
    <main>
      <h1>お店について</h1>
      <p>1987年から、駅前で本を売っています。</p>
    </main>
  );
}
`,
  },
};

const POSTS = `export type Post = { slug: string; title: string; body: string };

export const posts: Post[] = [
  { slug: "coffee", title: "店長のコーヒー", body: "豆は毎朝ひいています。" },
  { slug: "picnic", title: "公園で本を読む", body: "軽い文庫本が向いています。" },
];
`;

/** [slug]と、not-found */
export const ROUTING_SLUG: NextSample = {
  id: "routing-slug",
  title: "1つのファイルで、たくさんの記事を受け持つ",
  lead: "`[slug]`のフォルダは、そこに入る文字をなんでも受け持ちます。届いた文字で記事を探し、見つからないときの画面も作ります。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": `import Link from "next/link";
import { posts } from "@/lib/posts";

export default function Home() {
  return (
    <main>
      <h1>記事の一覧</h1>
      <ul>
        {posts.map((post) => (
          <li key={post.slug}>
            <Link href={"/blog/" + post.slug}>{post.title}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
`,
    "app/blog/[slug]/page.tsx": `import { notFound } from "next/navigation";
import { posts } from "@/lib/posts";

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <article>
      <h1>{slug}</h1>
    </article>
  );
}
`,
    "lib/posts.ts": POSTS,
  },
  open: "app/blog/[slug]/page.tsx",
  manageFiles: true,
  templates: [
    {
      path: "app/not-found.tsx",
      code: `import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>記事が見つかりません</h1>
      <Link href="/">一覧に戻る</Link>
    </main>
  );
}
`,
    },
  ],
  missions: [
    {
      id: "two-urls",
      text: "`/blog/coffee`と`/blog/picnic`を開く",
      note: "2つのURLで動いたのは、同じ`app/blog/[slug]/page.tsx`です。サーバーの記録でも確かめられます。",
      done: (state) => opened(state, "/blog/coffee") && opened(state, "/blog/picnic"),
      steps: [{ go: "/blog/coffee" }, { go: "/blog/picnic" }],
    },
    {
      id: "title",
      text: "`posts.find((p) => p.slug === slug)`で記事を探し、題と本文を表示する",
      note: "`slug`はURLから届いた文字です。それを使って、出す中身を選びました。",
      done: (state) => said(state, "店長のコーヒー", "豆は毎朝ひいています。") || said(state, "公園で本を読む", "軽い文庫本が向いています。"),
      steps: [{ go: "/blog/coffee" }],
    },
    {
      id: "not-found",
      text: "記事が無いときに`notFound()`を呼び、`/blog/nothing`で状態コードが404になることを見る",
      note: "`notFound()`を呼ぶと、そこで表示をやめて404の画面に替わります。",
      done: (state) => state.visits.some(({ url, status }) => url.startsWith("/blog/") && status === 404),
      steps: [{ go: "/blog/nothing" }],
    },
    {
      id: "own-page",
      text: "`app/not-found.tsx`を足して、404の画面を自分の文に替える",
      note: "`app/`の直下に置いた`not-found.tsx`は、どのページにも合わないURLでも使われます。",
      done: (state) => state.status === 404 && ran(state, "app/not-found.tsx") && !said(state, "This page could not be found"),
      steps: [{ go: "/blog/nothing" }],
    },
  ],
  answer: {
    "app/blog/[slug]/page.tsx": `import { notFound } from "next/navigation";
import { posts } from "@/lib/posts";

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <article>
      <h1>{post.title}</h1>
      <p>{post.body}</p>
    </article>
  );
}
`,
    "app/not-found.tsx": `import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>記事が見つかりません</h1>
      <Link href="/">一覧に戻る</Link>
    </main>
  );
}
`,
  },
};

/** layoutの入れ子 */
export const ROUTING_LAYOUT: NextSample = {
  id: "routing-layout",
  title: "layoutを入れ子にする",
  lead: "`layout.tsx`は、同じフォルダとその下のページを包みます。ページを移っても、外側の枠は作り直されません。",
  files: {
    "app/layout.tsx": `import Link from "next/link";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <nav>
          <Link href="/">トップ</Link>
          <Link href="/mypage">マイページ</Link>
          <Link href="/mypage/orders">注文の履歴</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
`,
    "app/page.tsx": `export default function Home() {
  return <h1>まちの本屋</h1>;
}
`,
    "app/mypage/page.tsx": `export default function MyPage() {
  return <h1>マイページ</h1>;
}
`,
    "app/mypage/orders/page.tsx": `export default function OrdersPage() {
  return <h1>注文の履歴</h1>;
}
`,
    "components/memo.tsx": `"use client";

import { useState } from "react";

export function Memo() {
  const [text, setText] = useState("");
  return (
    <label>
      買い物メモ
      <input value={text} onChange={(e) => setText(e.target.value)} />
    </label>
  );
}
`,
  },
  url: "/mypage",
  open: "app/mypage/page.tsx",
  manageFiles: true,
  templates: [
    {
      path: "app/mypage/layout.tsx",
      code: `import { Memo } from "@/components/memo";

export default function MyPageLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section>
      <Memo />
      {children}
    </section>
  );
}
`,
    },
  ],
  missions: [
    {
      id: "nest",
      text: "`app/mypage/layout.tsx`を足し、`/mypage`に買い物メモを出す",
      note: "外側から`app/layout.tsx`、`app/mypage/layout.tsx`、`page.tsx`の順に入れ子になりました。トップには出ません。",
      done: (state) => state.url.startsWith("/mypage") && said(state, "買い物メモ") && ran(state, "app/mypage/layout.tsx"),
      steps: [{ go: "/mypage" }],
    },
    {
      id: "keep",
      text: "メモに何か書き、リンクで「注文の履歴」へ移る。書いた文字が残ることを見る",
      note: "サーバーで動いたのは`app/mypage/orders/page.tsx`だけです。包んでいるlayoutはそのまま使われるので、入力も残ります。",
      done: (state) =>
        state.url === "/mypage/orders" &&
        opened(state, "/mypage/orders", "navigation") &&
        // 入力した文字は、描かれたHTMLの値として残る
        /value="[^"]+"/.test(state.html) &&
        !lastRequest(state).some(({ file }) => file?.endsWith("layout.tsx")),
      steps: [{ go: "/mypage" }, { fill: "買い物メモ", value: "しおり" }, { click: "注文の履歴" }],
    },
  ],
  answer: {
    "app/mypage/layout.tsx": `import { Memo } from "@/components/memo";

export default function MyPageLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section>
      <Memo />
      {children}
    </section>
  );
}
`,
  },
};

/** usePathnameとuseRouter。空欄を埋めてから動かす */
export const ROUTING_HOOKS: NextSample = {
  id: "routing-hooks",
  title: "いまのページを示し、ボタンで移動する",
  lead: "2つの空欄（`___`）を埋めると動きます。いまのURLと同じリンクが太字になり、ボタンで`/contact`へ移るナビゲーションを作ります。",
  files: {
    "app/layout.tsx": `import { Nav } from "@/components/nav";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <Nav />
        {children}
      </body>
    </html>
  );
}
`,
    "app/page.tsx": `export default function Home() {
  return <h1>まちの本屋</h1>;
}
`,
    "app/news/page.tsx": `export default function NewsPage() {
  return <h1>お知らせ</h1>;
}
`,
    "app/contact/page.tsx": `export default function ContactPage() {
  return <h1>お問い合わせ</h1>;
}
`,
    "components/nav.tsx": `"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/", label: "トップ" },
  { href: "/news", label: "お知らせ" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav>
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === ___ ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
      <button onClick={() => router.push(___)}>
        お問い合わせ
      </button>
    </nav>
  );
}
`,
  },
  open: "components/nav.tsx",
  missions: [
    {
      id: "current",
      text: "1つ目の空欄を埋めて、「お知らせ」を開いたとき、そのリンクだけを太字にする",
      note: "`usePathname()`は、いまのURLの道（`/news`）を返します。それぞれのリンクの`href`と比べました。",
      done: (state) =>
        state.url === "/news" &&
        /<a[^>]*aria-current="page"[^>]*>お知らせ/.test(state.html) &&
        !/<a[^>]*aria-current="page"[^>]*>トップ/.test(state.html),
      steps: [{ click: "お知らせ" }],
    },
    {
      id: "push",
      text: "2つ目の空欄を埋めて、「お問い合わせ」のボタンで`/contact`へ移る",
      note: "`router.push()`は、送信が終わったあとの移動など、リンクを押す以外のきっかけで移るときに使います。",
      done: (state) => opened(state, "/contact", "navigation") && clicked(state, "お問い合わせ"),
      steps: [{ click: "お問い合わせ" }],
    },
    {
      id: "directive",
      text: "`components/nav.tsx`の1行目の`\"use client\"`を消して、出てくる文を読む。読んだら戻す",
      note: "`usePathname`と`useRouter`は、ブラウザで動く部品だけが使えます。",
      done: (state) => failed(state, "client-hook"),
      steps: [{ edit: { "components/nav.tsx": `import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/", label: "トップ" },
  { href: "/news", label: "お知らせ" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav>
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
      <button onClick={() => router.push("/contact")}>
        お問い合わせ
      </button>
    </nav>
  );
}
` } }],
    },
  ],
  answer: {
    "components/nav.tsx": `"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/", label: "トップ" },
  { href: "/news", label: "お知らせ" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav>
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
      <button onClick={() => router.push("/contact")}>
        お問い合わせ
      </button>
    </nav>
  );
}
`,
  },
};
