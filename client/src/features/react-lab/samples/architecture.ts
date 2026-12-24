import type { ReactSample } from "../types";
import { MAIN } from "./shared-files";

const APP = "src/App.tsx";
const SEARCH = "src/components/SearchBox.tsx";
const LIST = "src/components/ProductList.tsx";

const listFile = (props: string, args: string, empty: string) => `const products = ['木のスプーン', '白いコップ', '青いコップ', '麻のふきん'];

interface ProductListProps {
  query?: string;${props}
}

export default function ProductList({ query = ''${args} }: ProductListProps) {
  const shown = products.filter((name) => name.includes(query));

  return (
    <section>
      <h2>商品（{shown.length}件）</h2>
      <ul>
        {shown.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>${empty}
    </section>
  );
}
`;

export const LIFT_STATE: ReactSample = {
  id: "lift-state",
  title: "状態を、使う部品の1つ上に置く",
  lead: "検索の言葉は`SearchBox`の中にあり、隣の`ProductList`には届きません。2つの部品を並べている`src/App.tsx`へ移して、両方に渡します。",
  open: SEARCH,
  singlePage: true,
  files: {
    "src/main.tsx": MAIN,
    [APP]: `import ProductList from './components/ProductList';
import SearchBox from './components/SearchBox';

export default function App() {
  return (
    <main>
      <SearchBox />
      <ProductList />
    </main>
  );
}
`,
    [SEARCH]: `import { useState } from 'react';

export default function SearchBox() {
  const [query, setQuery] = useState('');

  return (
    <label>
      商品をさがす
      <input value={query} onChange={(event) => setQuery(event.target.value)} />
    </label>
  );
}
`,
    [LIST]: listFile("", "", ""),
  },
  missions: [
    {
      id: "lift",
      text: "`useState`の行を`src/App.tsx`へ移し、`<SearchBox query={query} onChange={setQuery} />`と`<ProductList query={query} />`に渡す（`SearchBox`は`{ query, onChange }`を受け取る）。「コップ」と打つと2件になる",
      note: "同じ値を2つの部品が使うので、両方の親に1つだけ置きます。部品ごとに持つと、片方だけが古いまま残ります。",
      done: ({ html, text }) => html.includes('value="コップ"') && text.includes("商品（2件）"),
      steps: [{ fill: "商品をさがす", value: "コップ" }],
    },
    {
      id: "clear",
      text: "`ProductList`に`onClear={() => setQuery('')}`を渡し、0件のときだけ「条件を消す」ボタンを出す。「はし」と打ってから押すと、欄も一覧も元に戻る",
      note: "値は親から子へ、出来事は子から親へ伝わります。どの部品から変えても、直すのは親の1か所です。",
      done: ({ html, text, clicks }) => clicks.at(-1) === "条件を消す" && html.includes('value=""') && text.includes("商品（4件）"),
      steps: [{ fill: "商品をさがす", value: "はし" }, { click: "条件を消す" }],
    },
  ],
  answer: {
    [APP]: `import { useState } from 'react';
import ProductList from './components/ProductList';
import SearchBox from './components/SearchBox';

export default function App() {
  const [query, setQuery] = useState('');

  return (
    <main>
      <SearchBox query={query} onChange={setQuery} />
      <ProductList query={query} onClear={() => setQuery('')} />
    </main>
  );
}
`,
    [SEARCH]: `interface SearchBoxProps {
  query: string;
  onChange: (query: string) => void;
}

export default function SearchBox({ query, onChange }: SearchBoxProps) {
  return (
    <label>
      商品をさがす
      <input value={query} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
`,
    [LIST]: listFile(
      "\n  onClear: () => void;",
      ", onClear",
      "\n      {shown.length === 0 && <button onClick={onClear}>条件を消す</button>}",
    ),
  },
};

const BUTTON = "src/components/Button.tsx";
const buttonFile = (look: string, props: string) => `import type { ComponentProps } from 'react';

interface ButtonProps extends ComponentProps<'button'> {
  ${props}
}

export default function Button({ variant = 'filled', ...props }: ButtonProps) {
  const look = ${look};
  return <button {...props} className={'button button-' + look} />;
}
`;
const usingFile = (variant: string) => `import { useState } from 'react';
import Button from './components/Button';

export default function App() {
  const [isSaved, setIsSaved] = useState(false);

  return (
    <main>
      <h1>プロフィール</h1>
      <p role="status">{isSaved ? '保存しました' : 'まだ保存していません'}</p>
      <Button variant="${variant}" onClick={() => setIsSaved(true)}>保存する</Button>
      <Button variant="outline" onClick={() => setIsSaved(false)}>取り消す</Button>
    </main>
  );
}
`;
const looksFilled = (html: string) => /<button[^>]*button-filled[^>]*>保存する/.test(html);

export const KEEP_OLD_NAME: ReactSample = {
  id: "keep-old-name",
  title: "古い名前を残したまま、新しい名前へ移す",
  lead: "`Button`の`variant`は、`primary`から`filled`へ名前が変わりました。使う側の`src/App.tsx`は古い名前のままなので、「保存する」の色が消えています。",
  open: BUTTON,
  singlePage: true,
  files: {
    "src/main.tsx": MAIN.replace("import App from './App';\n", "import App from './App';\nimport './components/button.css';\n"),
    [APP]: usingFile("primary"),
    [BUTTON]: buttonFile("variant", "variant?: 'filled' | 'outline';"),
    "src/components/button.css": `.button {
  border: 1px solid;
  border-radius: 8px;
}

.button-filled {
  color: #ffffff;
  background: #1d4ed8;
}
`,
  },
  missions: [
    {
      id: "alias",
      text: "`src/components/Button.tsx`の`look`を`variant === 'primary' ? 'filled' : variant`に変える。使う側を直さなくても、「保存する」の色が戻る",
      note: "使う側のコードがそのまま動くので、破壊的変更になりません。手元では、`variant`の型にも`'primary'`を残します。",
      done: ({ files, html }) => looksFilled(html) && /['"`]primary['"`]/.test(files[BUTTON] ?? ""),
      steps: [],
    },
    {
      id: "move",
      text: "`src/App.tsx`の`primary`を`filled`に書き換える。画面は変わらない",
      note: "使う側をすべて直し終えると、`Button`から古い名前を消せます。消すのは、次のメジャーバージョンのときです。",
      done: ({ files, html }) => looksFilled(html) && !(files[APP] ?? "").includes("primary"),
      steps: [],
    },
  ],
  answer: {
    [APP]: usingFile("filled"),
    [BUTTON]: buttonFile(
      "variant === 'primary' ? 'filled' : variant",
      "/** 'primary'は非推奨。'filled'を使う */\n  variant?: 'filled' | 'outline' | 'primary';",
    ),
  },
  note: "枠の中では型を調べないので、知らない名前を渡してもエラーになりません。手元のTypeScriptでは、使う側の`variant=\"primary\"`に型のエラーが出ます。",
};
