import type { Files, ReactSample } from "../types";
import { MAIN } from "./shared-files";

const TOKENS_FILE = "src/tokens.css";
const BADGE_FILE = "src/components/badge.css";
const CARD_FILE = "src/components/card.css";
const MAIN_WITH_TOKENS = MAIN.replace("import App from './App';\n", "import App from './App';\nimport './tokens.css';\nimport './components/button.css';\nimport './components/badge.css';\nimport './components/card.css';\n");

const plain = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** トークンの値を、var()をたどって最後まで求める。見つからないときと、「;」を忘れて次の行までつながったときはnull */
export function tokenValue(css: string, name: string, depth = 0): string | null {
  const root = /:root\s*{([^}]*)}/.exec(plain(css))?.[1] ?? "";
  const value = new RegExp(`${name}\\s*:\\s*([^;]+)`).exec(root)?.[1].trim();
  if (value === undefined || value.includes(":") || depth > 5) return null;
  const next = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  return next ? tokenValue(css, next, depth + 1) : value;
}

/** #166534やrgb()の形の色 */
const isColor = (value: string | null) => value !== null && /^(#[0-9a-f]{3,8}|[a-z]+\([^()]+\))$/i.test(value);
const isLength = (value: string | null) => value !== null && /^\d+(\.\d+)?(px|rem|em|%)$/.test(value);

/** その部品のCSSに、16進数の色が直接書かれているか */
const hasRawColor = (files: Files, path: string) => /#[0-9a-f]{3,8}\b/i.test(plain(files[path] ?? ""));

export const TOKENS_SPREAD: ReactSample = {
  id: "tokens-spread",
  title: "トークンを1行変えて、部品に波及させる",
  lead: "`src/tokens.css`の値を変えると、その名前を使っている部品だけが変わります。変わらない部品があれば、色が直接書かれています。",
  open: TOKENS_FILE,
  singlePage: true,
  isTall: true,
  files: {
    "src/main.tsx": MAIN_WITH_TOKENS,
    "src/App.tsx": `import { useState } from 'react';

export default function App() {
  const [isDark, setIsDark] = useState(false);

  return (
    <div className="page" data-theme={isDark ? 'dark' : 'light'}>
      <article className="card">
        <span className="badge">新着</span>
        <h1>春のワークショップ</h1>
        <p>配色の決め方を、手を動かしながら学びます。</p>
        <button className="button">申し込む</button>
      </article>
      <button className="button" onClick={() => setIsDark(!isDark)}>
        {isDark ? '明るい画面にする' : '暗い画面にする'}
      </button>
    </div>
  );
}
`,
    [TOKENS_FILE]: `/* 1. 値の一覧 */
:root {
  --blue-700: #1d4ed8;
  --green-800: #166534;
  --rose-700: #be123c;

  /* 2. 用途の名前 */
  --color-primary: var(--blue-700);
  --color-on-primary: #ffffff;
  --color-background: #ffffff;
  --color-foreground: #0f172a;

  /* 3. 部品ごとの値 */
  --button-radius: 8px;
}

[data-theme='dark'] {
  --color-background: #0f172a;
  --color-foreground: #f8fafc;
}

.page {
  padding: 16px;
  color: var(--color-foreground);
  background: var(--color-background);
}
`,
    "src/components/button.css": `.button {
  border: 0;
  border-radius: var(--button-radius);
  color: var(--color-on-primary);
  background: var(--color-primary);
}
`,
    [BADGE_FILE]: `.badge {
  padding: 4px 8px;
  border-radius: 4px;
  color: #ffffff;
  background: #1d4ed8;
}
`,
    [CARD_FILE]: `.card {
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid;
  border-radius: 12px;
  background: #ffffff;
}
`,
  },
  missions: [
    {
      id: "primary",
      text: "`--color-primary`を`var(--green-800)`に変える。ボタン2つの色が変わり、「新着」だけが青いまま残る",
      note: "部品は用途の名前を読むだけなので、指す先を変えると、使っている所がまとめて変わります。",
      done: ({ files, html }) => {
        const value = tokenValue(files[TOKENS_FILE] ?? "", "--color-primary");
        return html !== "" && isColor(value) && value !== "#1d4ed8";
      },
      steps: [],
    },
    {
      id: "badge",
      text: "`src/components/badge.css`の2つの色を、`var(--color-on-primary)`と`var(--color-primary)`に直す。「新着」もそろう",
      done: ({ files, html }) => html !== "" && !hasRawColor(files, BADGE_FILE) && files[BADGE_FILE].includes("var(--color-primary)"),
      steps: [],
    },
    {
      id: "dark",
      text: "「暗い画面にする」を押すと、カードの文字が読めなくなる。`src/components/card.css`の背景を`var(--color-background)`に直す",
      note: "暗い画面では、用途の名前が指す値だけを入れ替えます。直接書いた色は入れ替わりません。",
      done: ({ files, html }) => html.includes('data-theme="dark"') && !hasRawColor(files, CARD_FILE) && files[CARD_FILE].includes("var(--color-background)"),
      steps: [{ click: "暗い画面にする" }],
    },
    {
      id: "radius",
      text: "`--button-radius`を`9999px`に変える。ボタンだけが丸くなり、カードの角は変わらない",
      done: ({ files, html }) => {
        const value = tokenValue(files[TOKENS_FILE] ?? "", "--button-radius");
        return html !== "" && isLength(value) && value !== "8px";
      },
      steps: [],
    },
  ],
  answer: {
    [TOKENS_FILE]: `/* 1. 値の一覧 */
:root {
  --blue-700: #1d4ed8;
  --green-800: #166534;
  --rose-700: #be123c;

  /* 2. 用途の名前 */
  --color-primary: var(--green-800);
  --color-on-primary: #ffffff;
  --color-background: #ffffff;
  --color-foreground: #0f172a;

  /* 3. 部品ごとの値 */
  --button-radius: 9999px;
}

[data-theme='dark'] {
  --color-background: #0f172a;
  --color-foreground: #f8fafc;
}

.page {
  padding: 16px;
  color: var(--color-foreground);
  background: var(--color-background);
}
`,
    [BADGE_FILE]: `.badge {
  padding: 4px 8px;
  border-radius: 4px;
  color: var(--color-on-primary);
  background: var(--color-primary);
}
`,
    [CARD_FILE]: `.card {
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid;
  border-radius: 12px;
  background: var(--color-background);
}
`,
  },
  note: "本物のCSSの変数です。ミッションの達成は、書いたCSSの中身を読んで判定しています。",
};

const BUTTON_FILE = "src/components/Button.tsx";

export const BUTTON_API: ReactSample = {
  id: "button-api",
  title: "使う人が迷わないButtonにする",
  lead: "画面では`Button`を3か所で使っています。`src/components/Button.tsx`を直して、書いたpropsがどれも効くようにします。",
  open: BUTTON_FILE,
  singlePage: true,
  files: {
    "src/main.tsx": MAIN.replace("import App from './App';\n", "import App from './App';\nimport './components/button.css';\n"),
    "src/App.tsx": `import { useState } from 'react';
import Button from './components/Button';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <main>
      <p>カートに{count}点</p>
      <Button onClick={() => setCount(count + 1)}>カートに入れる</Button>
      <Button disabled>売り切れ</Button>
      <Button variant="danger" onClick={() => setCount(0)}>空にする</Button>
    </main>
  );
}
`,
    [BUTTON_FILE]: `import type { ReactNode } from 'react';

interface ButtonProps {
  children: ReactNode;
}

export default function Button({ children }: ButtonProps) {
  return <button className="button button-filled">{children}</button>;
}
`,
    "src/components/button.css": `.button {
  border: 0;
  border-radius: 8px;
  color: #ffffff;
}

.button-filled {
  background: #1d4ed8;
}

.button-danger {
  background: #b91c1c;
}

.button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
`,
  },
  missions: [
    {
      id: "click",
      text: "「カートに入れる」を押しても数が増えない。残りのpropsを`...props`で受け取り、`<button {...props}>`に渡す",
      note: "型にはComponentProps<'button'>を使うと、本物のbuttonに書ける物が、そのまま全部書けます。",
      done: ({ text, clicks }) => clicks.includes("カートに入れる") && /カートに[1-9]\d*点/.test(text),
      steps: [{ click: "カートに入れる" }],
    },
    {
      id: "disabled",
      text: "「売り切れ」を、押せないボタンにする。`disabled`も`...props`の中に入っていて、渡すと色が薄くなる",
      note: "薄くしているのは、`src/components/button.css`の`.button:disabled`です。",
      done: ({ html }) => /<button[^>]* disabled[^>]*>売り切れ/.test(html),
      steps: [],
    },
    {
      id: "variant",
      text: "`variant`を受け取り（はじめの値は`'filled'`）、クラス名を`button-`＋`variant`にする。「空にする」だけが赤くなる",
      note: "見た目の種類を名前で選べるようにすると、使う側は色を知らずに済みます。",
      done: ({ html }) => /<button[^>]*button-danger[^>]*>空にする/.test(html) && /<button[^>]*button-filled[^>]*>カートに入れる/.test(html),
      steps: [],
    },
  ],
  answer: {
    [BUTTON_FILE]: `import type { ComponentProps } from 'react';

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'filled' | 'danger';
}

export default function Button({ variant = 'filled', ...props }: ButtonProps) {
  return <button {...props} className={'button button-' + variant} />;
}
`,
  },
};
