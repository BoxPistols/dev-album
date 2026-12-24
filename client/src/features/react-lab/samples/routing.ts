import type { ReactLabState, ReactSample } from "../types";
import { MAIN_WITH_ROUTER, ROUTER_NOTE } from "./shared-files";

const lastVia = ({ visits }: ReactLabState) => visits.at(-1)?.via;

const page = (name: string, title: string, text: string) => `export default function ${name}() {
  return (
    <main>
      <h1>${title}</h1>
      <p>${text}</p>
    </main>
  );
}
`;

const HOME = page("Home", "トップページ", "ようこそ。");
const ABOUT = page("About", "自己紹介", "神戸でデザインの仕事をしています。");
const WORKS = page("Works", "作品一覧", "レシピ検索アプリ、天気ダッシュボード。");

export const ROUTING_ROUTES: ReactSample = {
  id: "routing-routes",
  title: "URLと画面をつなぐ",
  lead: "`Route`の1行が、URL1つと画面1つを結びます。`src/App.tsx`に行を足して、開けるURLを増やします。",
  open: "src/App.tsx",
  files: {
    "src/main.tsx": MAIN_WITH_ROUTER,
    "src/App.tsx": `import { Routes, Route } from 'react-router';
import Home from './pages/Home';
import About from './pages/About';
import Works from './pages/Works';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      {/* ここに、/worksの行を足す */}
    </Routes>
  );
}
`,
    "src/pages/Home.tsx": HOME,
    "src/pages/About.tsx": ABOUT,
    "src/pages/Works.tsx": WORKS,
    "src/pages/NotFound.tsx": page("NotFound", "ページが見つかりません", "URLを確かめてください。"),
  },
  missions: [
    {
      id: "open",
      text: "画面の上のURL欄に`/about`と書いて「開く」を押す。自己紹介が出る",
      done: ({ url, text }) => url === "/about" && text.includes("自己紹介"),
      steps: [{ go: "/about" }],
    },
    {
      id: "route",
      text: "`/works`を開くと、はじめは何も出ない。`Route`を1行足して、作品一覧を出す",
      note: "Routesは、URLに合うRouteを1つ選んで表示します。合う行が無いと、何も表示しません。",
      done: ({ url, text }) => url === "/works" && text.includes("作品一覧"),
      steps: [{ go: "/works" }],
    },
    {
      id: "not-found",
      text: '`path="*"`の行を足し、`/nothing`のような無いURLで「ページが見つかりません」を出す',
      done: ({ url, text }) => !["/", "/about", "/works"].includes(url) && text.includes("ページが見つかりません"),
      steps: [{ go: "/nothing" }],
    },
  ],
  answer: {
    "src/App.tsx": `import { Routes, Route } from 'react-router';
import Home from './pages/Home';
import About from './pages/About';
import Works from './pages/Works';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/works" element={<Works />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
`,
  },
  note: ROUTER_NOTE,
};

const LIKES = /いいね（([1-9]\d*)）/;

export const ROUTING_LINK: ReactSample = {
  id: "routing-link",
  title: "aタグとLinkの違いを、数で確かめる",
  lead: "メニューの「いいね」は`useState`の数です。画面を移ったあとに数が残るかどうかで、読み込み直したかが分かります。",
  open: "src/components/Header.tsx",
  files: {
    "src/main.tsx": MAIN_WITH_ROUTER,
    "src/App.tsx": `import { Routes, Route } from 'react-router';
import Header from './components/Header';
import Home from './pages/Home';
import Works from './pages/Works';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/works" element={<Works />} />
      </Routes>
    </>
  );
}
`,
    "src/components/Header.tsx": `import { useState } from 'react';
import { Link, NavLink } from 'react-router';

export default function Header() {
  const [likes, setLikes] = useState(0);

  return (
    <header>
      <nav>
        <a href="/">トップ</a>
        <a href="/works">作品</a>
      </nav>
      <button onClick={() => setLikes(likes + 1)}>いいね（{likes}）</button>
    </header>
  );
}
`,
    "src/pages/Home.tsx": HOME,
    "src/pages/Works.tsx": WORKS,
  },
  missions: [
    {
      id: "reload",
      text: "「いいね」を何回か押してから「作品」を押す。数が0に戻る",
      note: "aタグは画面全体を読み込み直すので、Reactが覚えていた数も消えます。",
      done: (state) => lastVia(state) === "document" && LIKES.test(state.before) && state.text.includes("いいね（0）"),
      steps: [{ click: "いいね（0）" }, { click: "作品" }],
      onStart: true,
    },
    {
      id: "keep",
      text: '`<a href="/works">`を`<Link to="/works">`に書き換え、同じ操作をする。数が残る',
      note: "Linkは、URLと画面の一部だけを切り替えます。",
      done: (state) => {
        const before = LIKES.exec(state.before)?.[1];
        return lastVia(state) === "link" && before !== undefined && LIKES.exec(state.text)?.[1] === before;
      },
      steps: [{ click: "いいね（0）" }, { click: "作品" }],
    },
    {
      id: "current",
      text: '`Link`を`NavLink`に変えて移動する。いまいるページのリンクに`aria-current="page"`が付き、この枠では太字になる',
      note: '`aria-current`は、読み上げソフトにも現在地を伝えます。太字は、この枠が付けている見た目です。自分のプロジェクトでは、CSSに`a[aria-current="page"] { font-weight: 700; }`を書くか、`className`の`isActive`で付けます。',
      done: ({ html, visits }) => visits.length > 0 && html.includes('aria-current="page"'),
      steps: [{ click: "トップ" }],
    },
  ],
  answer: {
    "src/components/Header.tsx": `import { useState } from 'react';
import { NavLink } from 'react-router';

export default function Header() {
  const [likes, setLikes] = useState(0);

  return (
    <header>
      <nav>
        <NavLink to="/">トップ</NavLink>
        <NavLink to="/works">作品</NavLink>
      </nav>
      <button onClick={() => setLikes(likes + 1)}>いいね（{likes}）</button>
    </header>
  );
}
`,
  },
  note: ROUTER_NOTE,
};

export const ROUTING_PARAMS: ReactSample = {
  id: "routing-params",
  title: "URLの値で、画面の中身を変える",
  lead: "一覧のどれを押しても、いまは1つ目の作品が出ます。`src/pages/WorkDetail.tsx`で、URLの`:id`に入った値を受け取ります。",
  open: "src/pages/WorkDetail.tsx",
  url: "/works",
  files: {
    "src/main.tsx": MAIN_WITH_ROUTER,
    "src/App.tsx": `import { Routes, Route, Navigate } from 'react-router';
import WorkList from './pages/WorkList';
import WorkDetail from './pages/WorkDetail';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/works" replace />} />
      <Route path="/works" element={<WorkList />} />
      <Route path="/works/:id" element={<WorkDetail />} />
    </Routes>
  );
}
`,
    "src/data/works.ts": `export const works = [
  { id: '1', title: 'レシピ検索アプリ', year: 2025 },
  { id: '2', title: '天気ダッシュボード', year: 2024 },
  { id: '3', title: '喫茶店のロゴ', year: 2024 },
];
`,
    "src/pages/WorkList.tsx": `import { Link } from 'react-router';
import { works } from '../data/works';

export default function WorkList() {
  return (
    <main>
      <h1>作品一覧</h1>
      <ul>
        {works.map((work) => (
          <li key={work.id}>
            <Link to={\`/works/\${work.id}\`}>{work.title}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
`,
    "src/pages/WorkDetail.tsx": `import { useNavigate, useParams } from 'react-router';
import { works } from '../data/works';

export default function WorkDetail() {
  const id = '1';
  const work = works.find((item) => item.id === id);

  return (
    <main>
      <h1>{work!.title}</h1>
      <p>{work!.year}年に制作</p>
      <button>前の画面へ戻る</button>
    </main>
  );
}
`,
  },
  missions: [
    {
      id: "params",
      text: "`const id = '1';`を`const { id } = useParams();`に変え、2つ目の作品を開く。題名が変わる",
      note: "path=\"/works/:id\"の:idに入った文字が、useParams()のidに入ります。",
      done: ({ url, text }) =>
        (url === "/works/2" && text.includes("天気ダッシュボード")) || (url === "/works/3" && text.includes("喫茶店のロゴ")),
      steps: [{ click: "天気ダッシュボード" }],
    },
    {
      id: "missing",
      text: "URL欄で`/works/99`を開くと、エラーで止まる。`work`が無いときに「作品が見つかりません」と出す",
      note: "URLは誰でも書き換えられるので、無い値が届いたときの画面も用意します。",
      done: ({ url, text }) => /^\/works\/(?![123]$)./.test(url) && text.includes("見つかりません"),
      steps: [{ go: "/works/99" }],
    },
    {
      id: "back",
      text: "「前の画面へ戻る」を押したら`navigate(-1)`を呼ぶ。一覧から詳細を開いて押すと、一覧へ戻る",
      note: "useNavigate()が返す関数は、ボタンを押したときや保存が終わったときなど、処理の途中で画面を移すのに使います。",
      done: ({ url, clicks, visits }) =>
        url === "/works" && clicks.at(-1) === "前の画面へ戻る" && visits.at(-1)?.via === "back",
      steps: [{ go: "/works" }, { click: "喫茶店のロゴ" }, { click: "前の画面へ戻る" }],
    },
  ],
  answer: {
    "src/pages/WorkDetail.tsx": `import { useNavigate, useParams } from 'react-router';
import { works } from '../data/works';

export default function WorkDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const work = works.find((item) => item.id === id);

  if (!work) return <p>作品が見つかりません</p>;

  return (
    <main>
      <h1>{work.title}</h1>
      <p>{work.year}年に制作</p>
      <button onClick={() => navigate(-1)}>前の画面へ戻る</button>
    </main>
  );
}
`,
  },
  note: ROUTER_NOTE,
};

export const ROUTING_NESTED: ReactSample = {
  id: "routing-nested",
  title: "共通の枠と、中身の入る場所",
  lead: "`Layout`を子のRouteで囲むと、メニューが全部の画面に付きます。いまは中身の入る場所が無いので、メニューだけが出ています。",
  open: "src/Layout.tsx",
  files: {
    "src/main.tsx": MAIN_WITH_ROUTER,
    "src/App.tsx": `import { Routes, Route } from 'react-router';
import Layout from './Layout';
import Home from './pages/Home';
import Works from './pages/Works';
import Login from './pages/Login';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/works" element={<Works />} />
        <Route path="/login" element={<Login />} />
      </Route>
    </Routes>
  );
}
`,
    "src/Layout.tsx": `import { NavLink, Outlet } from 'react-router';

export default function Layout() {
  return (
    <>
      <header>
        <nav>
          <NavLink to="/">トップ</NavLink>
          <NavLink to="/works">作品</NavLink>
          <NavLink to="/login">ログイン</NavLink>
        </nav>
      </header>
      {/* ここに、子の画面が入る */}
      <footer>共通のフッター</footer>
    </>
  );
}
`,
    "src/pages/Home.tsx": HOME,
    "src/pages/Works.tsx": WORKS,
    "src/pages/Login.tsx": page("Login", "ログイン画面", "入力に集中してもらうため、メニューを出しません。"),
  },
  missions: [
    {
      id: "outlet",
      text: "`Layout`の、中身を入れたい場所に`<Outlet />`を書く。メニューとフッターの間に、画面が出る",
      note: "Outletは、URLに合った子のRouteの画面が入る場所です。",
      done: ({ text }) => /ログイン.*トップページ.*共通のフッター/.test(text),
      steps: [{ go: "/" }],
    },
    {
      id: "move",
      text: "メニューの「作品」を押す。中身だけが替わり、メニューとフッターは残る",
      done: ({ url, text, visits }) => url === "/works" && visits.at(-1)?.via === "link" && /作品一覧.*共通のフッター/.test(text),
      steps: [{ click: "作品" }],
    },
    {
      id: "outside",
      text: "`src/App.tsx`で、`/login`の行を`Layout`のRouteの外に出す。ログインだけ、メニューもフッターも無い画面になる",
      done: ({ url, text }) => url === "/login" && text.includes("ログイン画面") && !text.includes("共通のフッター"),
      steps: [{ go: "/login" }],
    },
  ],
  answer: {
    "src/Layout.tsx": `import { NavLink, Outlet } from 'react-router';

export default function Layout() {
  return (
    <>
      <header>
        <nav>
          <NavLink to="/">トップ</NavLink>
          <NavLink to="/works">作品</NavLink>
          <NavLink to="/login">ログイン</NavLink>
        </nav>
      </header>
      <Outlet />
      <footer>共通のフッター</footer>
    </>
  );
}
`,
    "src/App.tsx": `import { Routes, Route } from 'react-router';
import Layout from './Layout';
import Home from './pages/Home';
import Works from './pages/Works';
import Login from './pages/Login';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/works" element={<Works />} />
      </Route>
      <Route path="/login" element={<Login />} />
    </Routes>
  );
}
`,
  },
  note: ROUTER_NOTE,
};
