import type { LabState, NextSample } from "../core/types";
import { clicked, currentLinks, opened, said, wordsIn } from "./judge";

/** 「レイアウトとナビゲーション」に置く見本 */

/** 編集の対象でないページは、短く書く */
const page = (name: string, heading: string, text = ""): string => `export default function ${name}() {
  return (
    <main>
      <h1>${heading}</h1>${text && `\n      <p>${text}</p>`}
    </main>
  );
}
`;

const SHARED_LAYOUT = `import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: {
    default: "まちの本屋",
    template: "%s | まちの本屋",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <header>
          <p>まちの本屋</p>
          <nav>
            <Link href="/">トップ</Link>
            <Link href="/about">お店について</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
`;

const ABOUT = page("AboutPage", "お店について", "1987年から、駅前で本を売っています。");

const onAbout = (state: LabState): boolean => state.url === "/about" && said(state, "1987年から");

/** 1つのlayoutを直すと、全部のページが変わる */
export const LAYOUT_SHARED: NextSample = {
  id: "layout-shared",
  title: "ヘッダーを1か所直して、全部のページを変える",
  lead: "2つのページは、どちらも`app/layout.tsx`に包まれています。書き換えてから、リンクで移って見比べます。",
  files: {
    "app/layout.tsx": SHARED_LAYOUT,
    "app/page.tsx": page("Home", "いらっしゃいませ", "今月のおすすめは、海の図鑑です。"),
    "app/about/page.tsx": ABOUT,
  },
  open: "app/layout.tsx",
  missions: [
    {
      id: "header",
      text: "`<header>`の中の「まちの本屋」を別の名前に変え、`/about`でも変わったことを見る",
      note: "`app/about/page.tsx`は書き換えていません。共通の部分は、`layout.tsx`の1か所にあります。",
      done: (state) => {
        const [header] = /<header[\s>][\s\S]*?<\/header>/.exec(state.html) ?? [];
        return onAbout(state) && header !== undefined && !wordsIn(header).includes("まちの本屋");
      },
      steps: [{ click: "お店について" }],
    },
    {
      id: "footer",
      text: "`{children}`の下に`<footer>`を足し、`/about`のいちばん下に出す",
      note: "`{children}`の場所に、開いたページが入ります。上に書いた物は上に、下に書いた物は下に出ます。",
      done: (state) => onAbout(state) && /<\/main>[\s\S]*<footer[\s>]/.test(state.html),
      steps: [{ go: "/about" }],
    },
    {
      id: "title",
      text: "`app/about/page.tsx`に`metadata`を足し、`/about`のタブの題に「お店について」を出す",
      note: "`layout.tsx`の`template`の`%s`に、ページの`title`が入りました。",
      done: (state) => onAbout(state) && /^お店について \| ./.test(state.title),
      steps: [{ go: "/about" }],
    },
  ],
  answer: {
    "app/layout.tsx": SHARED_LAYOUT.replace("<p>まちの本屋</p>", "<p>みなと書店</p>").replace(
      "        {children}\n",
      "        {children}\n        <footer>水曜日はお休みです</footer>\n",
    ),
    "app/about/page.tsx": `export const metadata = { title: "お店について" };

${ABOUT}`,
  },
};

const COUNTER = `"use client";

import { useState } from "react";

export function Counter({ label }: { label: string }) {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      {label}: {count}
    </button>
  );
}
`;

const wrapWithCounter = (name: string, label: string): string => `import { Counter } from "@/components/counter";

export default function ${name}({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div>
      <Counter label="${label}" />
      {children}
    </div>
  );
}
`;

/** 2回目に押したことが分かれば、その数はもう1以上になっている。押した瞬間の古い画面で、達成とみなさない */
const pressedTwice = (state: LabState, label: string): boolean => clicked(state, `${label}: 1`);

const lastMove = ({ visits }: LabState) => visits.at(-1);

/** layoutとtemplateで、移動したあとに状態が残るかを比べる */
export const LAYOUT_TEMPLATE: NextSample = {
  id: "layout-template",
  title: "移動しても残る数と、0に戻る数",
  lead: "同じボタンを、`layout.tsx`と`template.tsx`に1つずつ置きました。どちらも、2回押してからリンクで移ります。",
  files: {
    "app/layout.tsx": `import Link from "next/link";
import { Counter } from "@/components/counter";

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
          <Link href="/blog/spring">春の記事</Link>
          <Link href="/blog/summer">夏の記事</Link>
        </nav>
        <Counter label="layoutの数" />
        {children}
      </body>
    </html>
  );
}
`,
    "app/template.tsx": wrapWithCounter("RootTemplate", "templateの数"),
    "app/page.tsx": page("Home", "まちの本屋"),
    "app/blog/[slug]/page.tsx": `export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <h1>{slug === "spring" ? "春の記事" : "夏の記事"}</h1>;
}
`,
    "components/counter.tsx": COUNTER,
  },
  open: "app/template.tsx",
  manageFiles: true,
  templates: [{ path: "app/blog/template.tsx", code: wrapWithCounter("BlogTemplate", "blogの数") }],
  missions: [
    {
      id: "reset",
      text: "2つのボタンを2回ずつ押し、「春の記事」へ移る。残った数と、0に戻った数を見る",
      note: "layoutはそのまま使われ、templateは作り直されました。入力欄や開いた状態も、同じように残るか、消えるかが分かれます。",
      done: (state) =>
        pressedTwice(state, "layoutの数") &&
        pressedTwice(state, "templateの数") &&
        lastMove(state)?.via === "navigation" &&
        /layoutの数: [1-9]/.test(state.text) &&
        said(state, "templateの数: 0"),
      steps: [
        { click: "layoutの数: 0" },
        { click: "layoutの数: 1" },
        { click: "templateの数: 0" },
        { click: "templateの数: 1" },
        { click: "春の記事" },
      ],
    },
    {
      id: "deep",
      text: "「春の記事」でtemplateの数を2回押し、「夏の記事」へ移る。こんどは数が残ることを見る",
      note: "`app/template.tsx`が作り直されるのは、すぐ下の区切り（`/`から`/blog`など）が変わったときです。`/blog`の中の移動では、残ります。",
      done: (state) =>
        state.url === "/blog/summer" &&
        lastMove(state)?.via === "navigation" &&
        pressedTwice(state, "templateの数") &&
        /templateの数: [1-9]/.test(state.text) &&
        state.visits.at(-2)?.url === "/blog/spring",
      steps: [{ go: "/blog/spring" }, { click: "templateの数: 0" }, { click: "templateの数: 1" }, { click: "夏の記事" }],
    },
    {
      id: "blog",
      text: "`app/blog/template.tsx`を足し、記事を移るたびに0に戻る数を作る",
      note: "`app/blog/`のすぐ下の`[slug]`が変わるので、記事ごとに作り直されます。記事ごとに入力欄を空にしたいときの置き場所です。",
      done: (state) =>
        "app/blog/template.tsx" in state.files &&
        pressedTwice(state, "blogの数") &&
        lastMove(state)?.via === "navigation" &&
        /^\/blog\//.test(state.visits.at(-2)?.url ?? "") &&
        state.url.startsWith("/blog/") &&
        said(state, "blogの数: 0"),
      steps: [{ go: "/blog/spring" }, { click: "blogの数: 0" }, { click: "blogの数: 1" }, { click: "夏の記事" }],
    },
  ],
  answer: {
    "app/blog/template.tsx": wrapWithCounter("BlogTemplate", "blogの数"),
  },
};

const NAV = `"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "ホーム" },
  { href: "/blog", label: "ブログ" },
  { href: "/about", label: "このサイトについて" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav>
      {links.map(({ href, label }) => {
        const isActive = pathname === href;
        return (
          <Link key={href} href={href} aria-current={isActive ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
`;

/** 印の決め方に関わらない所。コメント、`console.log(…)`、画面に出すだけの`{pathname}`、`useEffect`などの`[pathname]` */
const UNRELATED =
  /\/\*[\s\S]*?\*\/|\/\/.*|\bconsole\.\w+\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|[^=$]\{\s*pathname\s*\}|,\s*\[\s*pathname\s*\]/g;

/** はじめのコードと同じく、URLが同じかどうかだけで印を決めているか。空白や`;`、左右の違いは見ない。pathnameをほかでも使えば、比べ方を足している */
function comparesOnly(code = ""): boolean {
  const written = code.replace(UNRELATED, "");
  const uses = written.match(/\bpathname\b/g)?.length ?? 0;
  const equal = /(?<!\|\|)(?:pathname===?href|href===?pathname)(?!\|\||&&)/.test(written.replace(/[\s();]/g, ""));
  return equal && uses <= 2 && !written.includes("useSelectedLayoutSegment");
}

/** 記事を開いたときも、親のリンクに印を付ける */
export const LAYOUT_ACTIVE: NextSample = {
  id: "layout-active",
  title: "記事を開いても、「ブログ」に印を付ける",
  lead: "印が付くと、リンクが太字になります。いまは、URLが`href`とまったく同じときだけ付きます。`components/nav.tsx`の`isActive`を直します。",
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
    "app/page.tsx": page("Home", "ホーム"),
    "app/about/page.tsx": page("AboutPage", "このサイトについて"),
    "app/blog/page.tsx": `import Link from "next/link";

export default function BlogPage() {
  return (
    <main>
      <h1>ブログ</h1>
      <Link href="/blog/spring">春の記事を読む</Link>
    </main>
  );
}
`,
    "app/blog/[slug]/page.tsx": page("PostPage", "春の記事"),
    "components/nav.tsx": NAV,
  },
  url: "/blog/spring",
  open: "components/nav.tsx",
  missions: [
    {
      id: "child",
      text: "`/blog/spring`を開いたときに、「ブログ」のリンクにも印を付ける（`startsWith`が使えます）",
      note: "`pathname.startsWith(\"/blog\")`は、`/blog`でも`/blog/spring`でも`true`です。`aria-current`の`\"page\"`は、読み上げで「現在のページ」と伝わる値なので、答えのコードでは、記事を開いているときの「ブログ」を`\"true\"`にして区別しています。",
      done: (state) => state.url === "/blog/spring" && currentLinks(state).includes("ブログ"),
      steps: [{ go: "/blog/spring" }],
    },
    {
      id: "home",
      text: "そのうえで`/about`を開き、印が「このサイトについて」だけに付くようにする",
      note: "どのURLも`/`で始まるので、`startsWith(\"/\")`はいつも`true`です。ホームだけは、`===`で比べます。",
      done: (state) =>
        opened(state, "/about") &&
        state.url === "/about" &&
        // はじめのコードでも/aboutの印は合うので、比べ方を変えたことも見る
        !comparesOnly(state.files["components/nav.tsx"]) &&
        currentLinks(state).join() === "このサイトについて",
      steps: [{ go: "/about" }],
    },
  ],
  answer: {
    "components/nav.tsx": NAV.replace(
      "const isActive = pathname === href;",
      `const isActive =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        const current = pathname === href ? "page" : "true";`,
    ).replace('isActive ? "page" : undefined', "isActive ? current : undefined"),
  },
};
