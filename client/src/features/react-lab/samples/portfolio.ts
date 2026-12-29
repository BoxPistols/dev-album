import type { ReactLabState, ReactSample } from "../types";
import { CARD, CSS, HERO, LINKED_CARD, MAIN_WITH_CSS, PROFILE, PROJECTS, TYPES } from "./portfolio-files";
import { OFFLINE } from "./shared-files";

const PROFILE_FILE = "src/data/profile.ts";
const PROJECTS_FILE = "src/data/projects.ts";
const SHARED = [PROFILE_FILE, PROJECTS_FILE];

const KEPT = "Tailwind CSSとReact Routerは本物です。書いた名前と作品は、この端末のブラウザにだけ残り、ポートフォリオ①〜③の枠で引き継ぎます。";
const NOTE = `${KEPT}「はじめから」を押しても残り、消すときはポートフォリオ①の1つ目の枠で「はじめから」を押します。`;

const BASE = {
  "src/main.tsx": MAIN_WITH_CSS,
  "src/index.css": CSS,
  "src/types.ts": TYPES,
  [PROFILE_FILE]: PROFILE,
  [PROJECTS_FILE]: PROJECTS,
};

const heading = (html: string) => /<h1[^>]*>([^<]*)</.exec(html)?.[1].trim();
const countOf = (html: string, tag: string) => html.split(`<${tag}`).length - 1;
/** 丸の色。rgb()の形でも、色の名前でも読む */
const colorOf = (html: string) => /rounded-full[^>]*background-color: ([^;"]+)/.exec(html)?.[1];

/** はじめの色（#4f46e5） */
const FIRST_COLOR = "rgb(79, 70, 229)";
const FIRST_COUNT = 3;

const ONE_PAGE_APP = `import Hero from './components/Hero';
import ProjectCard from './components/ProjectCard';
import { projects } from './data/projects';

export default function App() {
  return (
    <main className="bg-white">
      <Hero />
      <section className="space-y-3 p-6">
        <h2 className="text-lg font-bold text-gray-900">作品</h2>
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </section>
    </main>
  );
}
`;

export const PORTFOLIO_PROFILE: ReactSample = {
  id: "portfolio-profile",
  title: "自分のポートフォリオに書き換える",
  lead: "画面の部品はできています。データのファイルだけを書き換えて、自分のページにします。",
  open: PROFILE_FILE,
  singlePage: true,
  isTall: true,
  shared: SHARED,
  files: {
    ...BASE,
    "src/App.tsx": ONE_PAGE_APP,
    "src/components/Hero.tsx": HERO,
    "src/components/ProjectCard.tsx": CARD,
  },
  missions: [
    {
      id: "name",
      text: "`name`を自分の名前に変える。大きな見出しと、丸の中の1文字が変わる",
      note: "丸の中の文字は、nameの先頭の1文字を取り出して表示しています。",
      done: ({ html }) => Boolean(heading(html)) && heading(html) !== "山田 太郎",
      steps: [],
    },
    {
      id: "color",
      text: "`color`を`#be123c`のような、`#`と6桁の色に変える。丸・肩書き・背景の色がそろって変わる",
      note: "色を1か所にまとめてあるので、1行で全体が変わります。",
      done: ({ html }) => colorOf(html) !== undefined && colorOf(html) !== FIRST_COLOR,
      steps: [],
    },
    {
      id: "project",
      text: "`src/data/projects.ts`で、作品を1つ書き足す（波括弧のまとまりを写して、中身を変える）。カードが増える",
      note: "カードの部品は1つだけです。データの数だけ、mapが並べます。",
      done: ({ html }) => countOf(html, "article") > FIRST_COUNT,
      steps: [],
    },
  ],
  answer: {
    [PROFILE_FILE]: `export const profile = {
  name: '鈴木 花',
  role: 'Webデザイナー',
  message: 'お店の雰囲気が伝わるサイトをつくります。',
  color: '#be123c',
};
`,
    [PROJECTS_FILE]: PROJECTS.replace(
      /\n\];\n$/,
      `
  {
    id: 'flower-shop',
    title: '花屋のサイト',
    description: '季節の花を紹介し、来店の予約を受け付けるサイト。',
    category: 'web',
    tags: ['Figma', 'React'],
    year: 2026,
  },
];
`,
    ),
  },
  note: `${KEPT}この枠の「はじめから」で消えます。`,
};

const HOME = `import Hero from '../components/Hero';

export default function Home() {
  return <Hero />;
}
`;

const PROJECT_LIST = `import ProjectCard from '../components/ProjectCard';
import { projects } from '../data/projects';

export default function ProjectList() {
  return (
    <section className="space-y-3 p-6">
      <h1 className="text-lg font-bold text-gray-900">プロジェクト</h1>
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </section>
  );
}
`;

const header = (item: string, onClick: string) => `import { useState } from 'react';
import { NavLink } from 'react-router';
import { profile } from '../data/profile';

const navItems = [
  { to: '/', label: 'ホーム' },
  { to: '/projects', label: 'プロジェクト' },${item}
];

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="border-b border-gray-200 px-6 py-3">
      <div className="flex items-center justify-between">
        <p className="font-bold text-gray-900">{profile.name}</p>
        <button
          className="rounded-lg border border-gray-400 px-3 py-2 text-sm text-gray-900"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          メニュー
        </button>
      </div>
      {isOpen && (
        <nav className="mt-3 flex flex-col">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}${onClick}
              className={({ isActive }) => (isActive ? 'py-2 font-bold text-indigo-700 underline' : 'py-2 text-gray-800')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
`;

export const PORTFOLIO_LAYOUT: ReactSample = {
  id: "portfolio-layout",
  title: "ヘッダーとフッターを、全部のページに付ける",
  lead: "`Header`・`Layout`・`App`の3つが組み合わさって、ページの枠になります。メニューを開きながら、足りない所を直します。",
  open: "src/components/Header.tsx",
  isTall: true,
  shared: SHARED,
  files: {
    ...BASE,
    "src/App.tsx": `import { Routes, Route } from 'react-router';
import Layout from './components/Layout';
import Home from './pages/Home';
import ProjectList from './pages/ProjectList';
import Contact from './pages/Contact';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/contact" element={<Contact />} />
      </Route>
    </Routes>
  );
}
`,
    "src/components/Header.tsx": header("", ""),
    "src/components/Footer.tsx": `import { profile } from '../data/profile';

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 px-6 py-4 text-sm text-gray-700">
      &copy; {new Date().getFullYear()} {profile.name}
    </footer>
  );
}
`,
    "src/components/Hero.tsx": HERO,
    "src/components/Layout.tsx": `import { Outlet } from 'react-router';
import Footer from './Footer';
import Header from './Header';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
`,
    "src/components/ProjectCard.tsx": CARD,
    "src/pages/Contact.tsx": `export default function Contact() {
  return (
    <section className="p-6">
      <h1 className="text-lg font-bold text-gray-900">お問い合わせ</h1>
      <p className="mt-2 text-gray-700">お仕事の相談をお待ちしています。</p>
    </section>
  );
}
`,
    "src/pages/Home.tsx": HOME,
    "src/pages/ProjectList.tsx": PROJECT_LIST,
  },
  missions: [
    {
      id: "nav",
      text: "`navItems`に`{ to: '/contact', label: 'お問い合わせ' }`を足し、メニューから開く",
      note: "リンクの見た目はmapの中の1か所にあるので、足すのはデータだけです。",
      done: ({ url, clicks, visits }) => url === "/contact" && clicks.at(-1) === "お問い合わせ" && visits.at(-1)?.via === "link",
      steps: [{ click: "メニュー" }, { click: "お問い合わせ" }],
    },
    {
      id: "close",
      text: "メニューから移動したら、メニューを閉じる（`NavLink`に`onClick={() => setIsOpen(false)}`を付ける）",
      note: "ヘッダーは移動しても作り直されないので、開いた状態も残ります。移動するときに自分で閉じます。",
      done: ({ html, visits, clicks }) =>
        visits.at(-1)?.via === "link" && clicks.includes("メニュー") && clicks.at(-1) !== "メニュー" && html.includes('aria-expanded="false"'),
      steps: [{ click: "メニュー" }, { click: "プロジェクト" }],
    },
    {
      id: "footer",
      text: "`src/components/Layout.tsx`に`<Footer />`を足す。どのページにも、いちばん下に名前が出る",
      done: ({ html }) => html.includes("<footer"),
      steps: [],
    },
  ],
  answer: {
    "src/components/Header.tsx": header(
      "\n  { to: '/contact', label: 'お問い合わせ' },",
      "\n              onClick={() => setIsOpen(false)}",
    ),
    "src/components/Layout.tsx": `import { Outlet } from 'react-router';
import Footer from './Footer';
import Header from './Header';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
`,
  },
  note: NOTE,
};

const SKILLS = `import { skills } from '../data/skills';

const levels = { beginner: '学習中', intermediate: '実務で使用', advanced: '得意' };

export default function Skills() {
  return (
    <section className="p-6">
      <h2 className="text-lg font-bold text-gray-900">スキル</h2>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {skills.map((skill) => (
          <li key={skill.name} className="rounded-lg border border-gray-200 p-3 text-sm text-gray-900">
            {skill.name}
            <span className="block text-xs text-gray-600">{levels[skill.level]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
`;

const orderOf = (html: string) => ({ skills: html.indexOf(">スキル<"), works: html.indexOf(">作品<") });

export const PORTFOLIO_HOME: ReactSample = {
  id: "portfolio-home",
  title: "部品を並べて、トップページを組み立てる",
  lead: "`Hero`・`Skills`・`Works`の3つの部品があります。いまは`Hero`だけなので、残りを`src/App.tsx`に置きます。",
  open: "src/App.tsx",
  singlePage: true,
  isTall: true,
  shared: SHARED,
  files: {
    ...BASE,
    "src/data/skills.ts": `export interface Skill {
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced';
}

export const skills: Skill[] = [
  { name: 'Figma', level: 'advanced' },
  { name: 'React', level: 'intermediate' },
];
`,
    "src/App.tsx": `import Hero from './components/Hero';
import Skills from './components/Skills';
import Works from './components/Works';

export default function App() {
  return (
    <main className="bg-white">
      <Hero />
    </main>
  );
}
`,
    "src/components/Hero.tsx": HERO,
    "src/components/ProjectCard.tsx": CARD,
    "src/components/Skills.tsx": SKILLS,
    "src/components/Works.tsx": `import { projects } from '../data/projects';
import ProjectCard from './ProjectCard';

export default function Works() {
  return (
    <section className="space-y-3 p-6">
      <h2 className="text-lg font-bold text-gray-900">作品</h2>
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </section>
  );
}
`,
  },
  missions: [
    {
      id: "place",
      text: "`<Hero />`の下に、`<Skills />`と`<Works />`を並べる",
      done: ({ html }) => orderOf(html).skills > -1 && orderOf(html).works > -1,
      steps: [],
    },
    {
      id: "order",
      text: "2行を入れ替えて、作品をスキルより上に出す",
      note: "画面の順番は、書いた順番です。見せたい物を先に置く試し直しが、1行の移動で済みます。",
      done: ({ html }) => orderOf(html).works > -1 && orderOf(html).works < orderOf(html).skills,
      steps: [],
    },
    {
      id: "slice",
      text: "`src/components/Works.tsx`の`projects.map`を`projects.slice(0, 2).map`に変え、トップの作品を2つにしぼる",
      done: ({ html }) => orderOf(html).works > -1 && countOf(html, "article") === 2,
      steps: [],
    },
  ],
  answer: {
    "src/App.tsx": `import Hero from './components/Hero';
import Skills from './components/Skills';
import Works from './components/Works';

export default function App() {
  return (
    <main className="bg-white">
      <Hero />
      <Works />
      <Skills />
    </main>
  );
}
`,
    "src/components/Works.tsx": `import { projects } from '../data/projects';
import ProjectCard from './ProjectCard';

export default function Works() {
  return (
    <section className="space-y-3 p-6">
      <h2 className="text-lg font-bold text-gray-900">作品</h2>
      {projects.slice(0, 2).map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </section>
  );
}
`,
  },
  note: NOTE,
};

const filterApp = (filtered: string, pressed: string, empty: string) => `import { useState } from 'react';
import ProjectCard from './components/ProjectCard';
import { projects } from './data/projects';

const categories = [
  { value: 'all', label: 'すべて' },
  { value: 'web', label: 'Webアプリ' },
  { value: 'mobile', label: 'モバイル' },
  { value: 'branding', label: 'ブランディング' },
  { value: 'ui-ux', label: 'UI/UX' },
];

export default function App() {
  const [active, setActive] = useState('all');
  const filtered = ${filtered};

  return (
    <main className="space-y-4 bg-white p-6">
      <h1 className="text-lg font-bold text-gray-900">プロジェクト（{filtered.length}件）</h1>
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category.value}
            onClick={() => setActive(category.value)}${pressed}
            className={
              'rounded-full border px-3 py-2 text-sm ' +
              (active === category.value ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-gray-400 text-gray-800')
            }
          >
            {category.label}
          </button>
        ))}
      </div>
      {filtered.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}${empty}
    </main>
  );
}
`;

/** カードに出ている種類（「2025年・web」のwebの所） */
const shownCategories = (html: string) => [...html.matchAll(/年・(?:<!-- -->)?([\w-]+)</g)].map(([, category]) => category);

export const PORTFOLIO_FILTER: ReactSample = {
  id: "portfolio-filter",
  title: "カテゴリで作品を絞り込む",
  lead: "ボタンを押すと色は変わりますが、カードは減りません。`filtered`の行を直して、選んだカテゴリだけを残します。",
  open: "src/App.tsx",
  singlePage: true,
  isTall: true,
  shared: SHARED,
  files: { ...BASE, "src/App.tsx": filterApp("projects", "", ""), "src/components/ProjectCard.tsx": CARD.replace(/h3/g, "h2") },
  missions: [
    {
      id: "filter",
      text: "`projects`を`projects.filter((project) => active === 'all' || project.category === active)`に変え、「ブランディング」を押す",
      note: "元の配列は変わりません。activeが変わるたびに、表示する分を計算し直します。",
      done: ({ html, clicks }) => {
        const shown = new Set(shownCategories(html));
        return clicks.length > 0 && shown.size === 1 && !["すべて", ""].includes(clicks.at(-1) ?? "");
      },
      steps: [{ click: "ブランディング" }],
    },
    {
      id: "empty",
      text: "作品の無いカテゴリ（はじめの作品なら「モバイル」）を押すと、何も出ない。`filtered.length === 0`のときに「まだ作品がありません」と出す",
      done: ({ html, text, clicks }) => clicks.length > 0 && countOf(html, "article") === 0 && /ありません|いません/.test(text),
      steps: [{ click: "モバイル" }],
    },
    {
      id: "pressed",
      text: "ボタンに`aria-pressed={active === category.value}`を付ける。どれを選んでいるかが、読み上げソフトにも伝わる",
      note: "色の違いだけだと、色が見分けにくい人や読み上げで使う人には伝わりません。",
      done: ({ html }) => html.includes('aria-pressed="true"') && html.includes('aria-pressed="false"'),
      steps: [{ click: "すべて" }],
    },
  ],
  answer: {
    "src/App.tsx": filterApp(
      "projects.filter((project) => active === 'all' || project.category === active)",
      "\n            aria-pressed={active === category.value}",
      "\n      {filtered.length === 0 && <p className=\"text-gray-700\">まだ作品がありません</p>}",
    ),
  },
  note: NOTE,
};

const isDetail = (url: string) => /^\/projects\/./.test(url);

export const PORTFOLIO_DETAIL: ReactSample = {
  id: "portfolio-detail",
  title: "作品の詳細ページを仕上げる",
  lead: "一覧で題名を押すと、詳細ページへ移ります。`src/pages/ProjectDetail.tsx`に、足りない内容と、見つからないときの画面を足します。",
  open: "src/pages/ProjectDetail.tsx",
  url: "/projects",
  isTall: true,
  shared: SHARED,
  files: {
    ...BASE,
    "src/App.tsx": `import { Routes, Route, Navigate } from 'react-router';
import ProjectDetail from './pages/ProjectDetail';
import ProjectList from './pages/ProjectList';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route path="/projects" element={<ProjectList />} />
      <Route path="/projects/:id" element={<ProjectDetail />} />
    </Routes>
  );
}
`,
    "src/components/ProjectCard.tsx": LINKED_CARD,
    "src/pages/ProjectList.tsx": PROJECT_LIST,
    "src/pages/ProjectDetail.tsx": `import { Link, useParams } from 'react-router';
import { projects } from '../data/projects';

export default function ProjectDetail() {
  const { id } = useParams();
  const index = projects.findIndex((item) => item.id === id);
  const project = projects[index];

  return (
    <main className="space-y-4 bg-white p-6 text-gray-900">
      <Link to="/projects" className="text-indigo-700 underline">一覧に戻る</Link>
      <h1 className="text-2xl font-bold">{project.title}</h1>
      <p>{project.description}</p>
      <h2 className="font-bold">使った道具</h2>
      {/* ここに、project.tagsを並べる */}
    </main>
  );
}
`,
  },
  missions: [
    {
      id: "tags",
      text: "作品を1つ開き、「使った道具」の下に`project.tags`を`map`で並べる",
      done: ({ url, html }) => isDetail(url) && countOf(html, "li") > 0,
      steps: [{ click: "レシピ検索アプリ" }],
    },
    {
      id: "next",
      text: "`projects[index + 1]`があるときに「次の作品」へのリンクを出し、押して移る",
      note: "最後の作品では次が無いので、リンクを出しません。",
      done: ({ url, clicks, visits }) =>
        isDetail(url) && /次/.test(clicks.at(-1) ?? "") && visits.at(-1)?.via === "link",
      steps: [{ click: "次の作品: デザインシステム" }],
    },
    {
      id: "missing",
      text: "URL欄で`/projects/none`を開くと、エラーで止まる。`project`が無いときは「作品が見つかりません」と、一覧へのリンクを出す",
      done: ({ url, text, html }) => isDetail(url) && text.includes("見つかりません") && html.includes('href="/projects"'),
      steps: [{ go: "/projects/none" }],
    },
  ],
  answer: {
    "src/pages/ProjectDetail.tsx": `import { Link, useParams } from 'react-router';
import { projects } from '../data/projects';

export default function ProjectDetail() {
  const { id } = useParams();
  const index = projects.findIndex((item) => item.id === id);
  const project = projects[index];
  const next = projects[index + 1];

  if (!project) {
    return (
      <main className="space-y-4 bg-white p-6 text-gray-900">
        <h1 className="text-2xl font-bold">作品が見つかりません</h1>
        <Link to="/projects" className="text-indigo-700 underline">一覧に戻る</Link>
      </main>
    );
  }

  return (
    <main className="space-y-4 bg-white p-6 text-gray-900">
      <Link to="/projects" className="text-indigo-700 underline">一覧に戻る</Link>
      <h1 className="text-2xl font-bold">{project.title}</h1>
      <p>{project.description}</p>
      <h2 className="font-bold">使った道具</h2>
      <ul className="list-disc pl-5">
        {project.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      {next && (
        <Link to={\`/projects/\${next.id}\`} className="text-indigo-700 underline">次の作品: {next.title}</Link>
      )}
    </main>
  );
}
`,
  },
  note: NOTE,
};

const posted = ({ requests }: ReactLabState) => requests.filter(({ method }) => method === "POST");
const invalidCount = (html: string) => html.split('aria-invalid="true"').length - 1;

/** sendは、「送信中」にしたあとの、送って結果を画面に出す部分 */
const contactForm = (send: string) => `import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { validate, type ContactForm } from './lib/validate';

const empty: ContactForm = { name: '', email: '', message: '' };
const labels = { name: 'お名前', email: 'メールアドレス', message: '内容' };
const fields = ['name', 'email', 'message'] as const;

export default function App() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Partial<ContactForm>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle');

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setStatus('sending');
${send}
  };

  if (status === 'done') return <p role="status" className="bg-white p-6 text-gray-900">送信しました。ありがとうございます。</p>;

  return (
    <form noValidate onSubmit={submit} className="space-y-4 bg-white p-6 text-gray-900">
      <h1 className="text-lg font-bold">お問い合わせ</h1>
      {fields.map((field) => (
        <div key={field}>
          <label htmlFor={field} className="block text-sm font-bold">{labels[field]}</label>
          <input
            id={field}
            value={form[field]}
            onChange={(event) => {
              setForm({ ...form, [field]: event.target.value });
              setErrors({ ...errors, [field]: undefined });
            }}
            aria-invalid={Boolean(errors[field])}
            aria-describedby={field + '-error'}
            className="mt-1 w-full rounded-lg border border-gray-500 px-3 py-2"
          />
          <p id={field + '-error'} className="min-h-5 text-sm text-red-700">{errors[field]}</p>
        </div>
      ))}
      <p role="alert" className="text-sm text-red-700">
        {status === 'failed' && '送信できませんでした。もう一度押してください'}
      </p>
      <button disabled={status === 'sending'} className="rounded-lg bg-indigo-700 px-4 py-2 font-bold text-white">
        {status === 'sending' ? '送信中' : '送信する'}
      </button>
    </form>
  );
}
`;

const validateFile = (body: string) => `export interface ContactForm {
  name: string;
  email: string;
  message: string;
}

/** 間違いのある欄だけに、直し方の文を入れて返す */
export function validate(form: ContactForm): Partial<ContactForm> {
  const errors: Partial<ContactForm> = {};
${body}
  return errors;
}
`;

export const PORTFOLIO_CONTACT: ReactSample = {
  id: "portfolio-contact",
  title: "お問い合わせフォームの入力を確かめる",
  lead: "いまは、空のままでも送信できます。`src/lib/validate.ts`に、送る前の確認を書きます。",
  open: "src/lib/validate.ts",
  singlePage: true,
  isTall: true,
  files: {
    "src/main.tsx": MAIN_WITH_CSS,
    "src/index.css": CSS,
    "src/App.tsx": contactForm(`    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setStatus('done');`),
    "src/lib/validate.ts": validateFile("  // ここに、欄ごとの確認を書く"),
  },
  apis: [
    {
      url: "/api/contact",
      label: "送信先",
      delay: 900,
      modes: [
        { id: "ok", label: "受け付ける", reply: () => ({ status: 201, json: { ok: true } }) },
        { id: "fail", label: "失敗（500）", reply: () => ({ status: 500, json: { message: "Internal Server Error" } }) },
        OFFLINE,
      ],
    },
  ],
  missions: [
    {
      id: "required",
      text: "空のまま「送信する」を押すと、3つの欄に直し方が出て、送信されない（`if (!form.name.trim()) errors.name = 'お名前を書いてください';`を欄ごとに書く）",
      done: (state) => state.clicks.includes("送信する") && posted(state).length === 0 && invalidCount(state.html) === 3,
      steps: [{ click: "送信する" }],
    },
    {
      id: "email",
      text: "メールアドレスに`hana`とだけ書いて送ると、その欄に「@を含む形で」と出す（`!form.email.includes('@')`）",
      note: "メールアドレスの細かい決まりを画面だけで調べ切るのは難しいので、書き間違いに気付ける確認にとどめます。届くかどうかは、実際に送って確かめます。",
      done: ({ html, clicks }) => clicks.includes("送信する") && /value="[^"@]+"[^>]*aria-invalid="true"|aria-invalid="true"[^>]*value="[^"@]+"/.test(html),
      steps: [
        { fill: "お名前", value: "鈴木 花" },
        { fill: "メールアドレス", value: "hana" },
        { fill: "内容", value: "サイト制作の相談です" },
        { click: "送信する" },
      ],
    },
    {
      id: "send",
      text: "3つとも書いて送る。「送信中」のあとに「送信しました」に変わる",
      done: (state) => {
        const body = posted(state).at(-1)?.body;
        const values = typeof body === "object" && body !== null ? Object.values(body) : [];
        return values.length === 3 && values.every((value) => String(value).trim() !== "") && state.text.includes("送信しました");
      },
      steps: [{ fill: "メールアドレス", value: "hana@example.com" }, { click: "送信する" }],
    },
    {
      id: "failed",
      text: "下で「失敗（500）」を選んで送ると、送れていないのに「送信しました」と出る。`src/App.tsx`で、`fetch`から`setStatus('done')`までを`try`で囲む。`response.ok`が`false`なら`throw`し、`catch`で`setStatus('failed')`を呼ぶ",
      note: "書いた文字はそのまま残るので、もう一度押すだけで送り直せます。`catch`は返事が届かないときも受け取るので、「通信が切れている」でも同じ文が出ます。",
      done: (state) => posted(state).at(-1)?.status === 500 && state.text.includes("送信できませんでした") && !state.text.includes("送信しました"),
      steps: [
        { api: "/api/contact", mode: "fail" },
        { fill: "お名前", value: "鈴木 花" },
        { fill: "メールアドレス", value: "hana@example.com" },
        { fill: "内容", value: "サイト制作の相談です" },
        { click: "送信する" },
      ],
    },
  ],
  answer: {
    "src/lib/validate.ts": validateFile(`  if (!form.name.trim()) errors.name = 'お名前を書いてください';
  if (!form.email.trim()) errors.email = 'メールアドレスを書いてください';
  else if (!form.email.includes('@')) errors.email = 'name@example.comのように、@を含む形で書いてください';
  if (!form.message.trim()) errors.message = '内容を書いてください';`),
    "src/App.tsx": contactForm(`    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      setStatus('done');
    } catch {
      setStatus('failed');
    }`),
  },
  note: "Tailwind CSSは本物です。送信先はこの枠の中にあり、書いた内容は外へ送りません。",
};
